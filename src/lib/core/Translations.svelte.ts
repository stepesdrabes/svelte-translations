import { untrack } from 'svelte';
import { writeLocaleCookie } from '../kit/cookie';
import { DEV } from './env';
import { FormatPool } from './format';
import { interpolate as interpolateString } from './interpolate';
import { toNamedParams } from './params';
import { selectPlural } from './plural';
import { buildFallbackChain, resolveNamespaceString, resolvePath } from './resolve';
import type {
	LoaderEntry,
	Loader,
	MessageTree,
	MissingKeyHandler,
	MissingKeyInfo,
	ParamsFor,
	RenderTransformer,
	TParams,
	TranslationKey,
	TranslationsConfig,
	TranslationsSnapshot
} from './types';

/**
 * The runtime. One instance per request (server) / per app (client), held in Svelte context — it is
 * **never** instantiated at module scope, which is what makes SSR safe. Only `locale` and `messages`
 * are reactive (`$state`); config and the `Intl` caches are plain per-instance state.
 */
export class Translations {
	readonly #config: TranslationsConfig;
	readonly #defaultLocale: string;
	readonly #fallbacks: Record<string, string[]>;
	readonly #render: RenderTransformer;
	readonly #onMissing: MissingKeyHandler;
	readonly #loaders: Map<string, Map<string, Loader>>;
	readonly #availableLocales: readonly string[];
	readonly #fmt = new FormatPool();
	readonly #inFlight = new Map<string, Promise<void>>();

	#locale = $state<string>('');
	#messages = $state<MessageTree>({});
	#loading = $state<boolean>(false);

	constructor(config: TranslationsConfig, snapshot?: TranslationsSnapshot) {
		this.#config = config;
		this.#defaultLocale = config.defaultLocale;
		this.#fallbacks = config.fallbackLocales ?? {};
		this.#render = config.renderTransformer ?? ((value) => value);
		this.#onMissing = normalizeMissingKey(config.missingKey);
		this.#availableLocales = uniqueLocales(config.loaders);
		this.#loaders = indexLoaders(config.loaders);
		this.#locale = snapshot?.locale ?? config.defaultLocale;
		this.#messages = snapshot?.messages ?? {};
	}

	/** The active locale. Reading this in markup/`$derived` subscribes to locale changes. */
	get locale(): string {
		return this.#locale;
	}

	/** All locales that have at least one loader. */
	get locales(): readonly string[] {
		return this.#availableLocales;
	}

	/** The loaded message tree (`locale → namespace → content`). */
	get messages(): MessageTree {
		return this.#messages;
	}

	/** `true` while `loadLocale`/`setLocale` is fetching namespaces. */
	get loading(): boolean {
		return this.#loading;
	}

	/** The (immutable) config this instance was built with. */
	get config(): TranslationsConfig {
		return this.#config;
	}

	/* ─── lookup ─────────────────────────────────────────────────────────────── */

	/** The plural-selected source string for a key, WITHOUT interpolation or transform. */
	readonly template = (key: string, params?: TParams): string => {
		const locale = this.#locale;
		const chain = buildFallbackChain(locale, this.#defaultLocale, this.#fallbacks);
		const leaf = resolvePath(this.#messages, chain, key);
		if (leaf === undefined) return this.#onMissing({ key, locale, triedLocales: chain });
		return typeof leaf === 'string'
			? leaf
			: selectPlural(leaf, locale, toNamedParams(params).count, this.#fmt);
	};

	/** Interpolate params into an arbitrary string for the current locale. */
	readonly interpolate = (template: string, params?: TParams): string =>
		interpolateString(template, params, this.#locale, this.#fmt);

	/** Apply the configured render transformer (identity if none was set). */
	readonly transform = (value: string, key = ''): string =>
		this.#render(value, { locale: this.#locale, key });

	/** Translate: lookup → plural → interpolate → transform. The primary script-facing API. */
	readonly t = <K extends TranslationKey>(key: K, params?: ParamsFor<K>): string =>
		this.transform(this.interpolate(this.template(key, params as TParams), params as TParams), key);

	/** Like `t`, but without the render transform — the raw interpolated text. */
	readonly tRaw = <K extends TranslationKey>(key: K, params?: ParamsFor<K>): string =>
		this.interpolate(this.template(key, params as TParams), params as TParams);

	/* ─── markdown ───────────────────────────────────────────────────────────── */

	/** The raw markdown source for a namespace, resolved across the fallback chain. */
	readonly mdSource = (key: string): string => {
		const locale = this.#locale;
		const chain = buildFallbackChain(locale, this.#defaultLocale, this.#fallbacks);
		const raw = resolveNamespaceString(this.#messages, chain, key);
		return raw ?? this.#onMissing({ key, locale, triedLocales: chain });
	};

	/** Render a raw markdown string to HTML via the configured `markdown` renderer. */
	readonly markdown = (raw: string, key = ''): string => {
		const render = this.#config.markdown;
		if (!render) {
			throw new Error(
				`[svelte-translations] Cannot render markdown for '${key}': no \`markdown\` renderer is ` +
					'configured. Add one to your config, e.g. ' +
					"`import { markedRenderer } from 'svelte-translations/markdown'`."
			);
		}
		return render(raw, { locale: this.#locale, key });
	};

	/** Resolve and render a markdown namespace to HTML. */
	readonly md = (key: TranslationKey): string => this.markdown(this.mdSource(key), key);

	/* ─── Intl formatting ──────────────────────────────────────────────────────── */

	/** Format a number for the active locale. */
	readonly n = (value: number, options?: Intl.NumberFormatOptions): string =>
		this.#fmt.number(this.#locale, options).format(value);

	/** Format a date/time for the active locale. */
	readonly d = (value: Date | number, options?: Intl.DateTimeFormatOptions): string =>
		this.#fmt.dateTime(this.#locale, options).format(value);

	/** Format a relative time (e.g. "3 days ago") for the active locale. */
	readonly rt = (
		value: number,
		unit: Intl.RelativeTimeFormatUnit,
		options?: Intl.RelativeTimeFormatOptions
	): string => this.#fmt.relative(this.#locale, options).format(value, unit);

	/* ─── locale switching ───────────────────────────────────────────────────────── */

	/** Switch locale: update state immediately, persist a cookie, and load missing namespaces. */
	readonly setLocale = async (next: string): Promise<void> => {
		const target = this.#availableLocales.includes(next) ? next : this.#defaultLocale;
		this.#locale = target;
		writeLocaleCookie(target);
		await this.loadLocale(target);
	};

	/** Load the messages for a locale (and its fallbacks) that aren't loaded yet. */
	readonly loadLocale = async (locale: string): Promise<void> => {
		this.#loading = true;
		try {
			const chain = buildFallbackChain(locale, this.#defaultLocale, this.#fallbacks);
			await Promise.all(chain.map((loc) => this.#loadOne(loc)));
		} finally {
			this.#loading = false;
		}
	};

	/**
	 * Merge a server-provided snapshot into this live instance (used on client navigation).
	 * Safe to call inside an `$effect`: the read of the instance's own `#messages` is untracked, so
	 * the effect depends only on the snapshot you pass in — never on the state it writes.
	 */
	readonly hydrate = (snapshot: TranslationsSnapshot): void => {
		const next: MessageTree = { ...untrack(() => this.#messages) };
		for (const [locale, namespaces] of Object.entries(snapshot.messages)) {
			next[locale] = { ...(next[locale] ?? {}), ...namespaces };
		}
		this.#messages = next;
		this.#locale = snapshot.locale;
	};

	#loadOne(locale: string): Promise<void> {
		const pending = this.#inFlight.get(locale);
		if (pending) return pending; // dedupe concurrent loads of the same locale

		const loaders = this.#loaders.get(locale);
		if (!loaders) return Promise.resolve();

		const promise = (async () => {
			const loaded = await Promise.all(
				[...loaders].map(async ([namespace, load]) => {
					if (this.#messages[locale]?.[namespace] !== undefined) return null; // already present
					try {
						return [namespace, await load({ locale, namespace, fetch: globalThis.fetch })] as const;
					} catch (error) {
						if (DEV)
							console.error(`[svelte-translations] loader '${locale}.${namespace}' failed`, error);
						return null;
					}
				})
			);
			const next: MessageTree = { ...this.#messages };
			next[locale] = { ...(next[locale] ?? {}) };
			for (const entry of loaded) if (entry) next[locale][entry[0]] = entry[1];
			this.#messages = next;
		})().finally(() => this.#inFlight.delete(locale));

		this.#inFlight.set(locale, promise);
		return promise;
	}
}

/* ─── helpers ──────────────────────────────────────────────────────────────────── */

function uniqueLocales(loaders: LoaderEntry[]): string[] {
	return Array.from(new Set(loaders.map((entry) => entry.locale)));
}

function indexLoaders(loaders: LoaderEntry[]): Map<string, Map<string, Loader>> {
	const index = new Map<string, Map<string, Loader>>();
	for (const { locale, namespace, load } of loaders) {
		let namespaces = index.get(locale);
		if (!namespaces) {
			namespaces = new Map();
			index.set(locale, namespaces);
		}
		namespaces.set(namespace, load);
	}
	return index;
}

function normalizeMissingKey(missing: TranslationsConfig['missingKey']): MissingKeyHandler {
	if (typeof missing === 'function') return missing;
	if (missing === 'throw') {
		return ({ key, triedLocales }: MissingKeyInfo) => {
			throw new Error(
				`[svelte-translations] Missing translation '${key}' (tried ${triedLocales.join(' → ')})`
			);
		};
	}
	const warn = missing === 'warn';
	return ({ key, locale }: MissingKeyInfo) => {
		if (warn && DEV)
			console.warn(`[svelte-translations] Missing translation '${key}' for '${locale}'`);
		return key;
	};
}
