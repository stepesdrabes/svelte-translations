import type { Snippet } from 'svelte';

/* ─── Message shapes ──────────────────────────────────────────────────────── */

/**
 * A pluralizable message. Keys are CLDR plural categories selected by `Intl.PluralRules`;
 * `other` is required because every locale defines it, so a lookup always resolves to a string.
 * Exact-count overrides (`'=0'`, `'=1'`, …) take precedence over the CLDR category.
 */
export interface PluralForms {
	zero?: string;
	one?: string;
	two?: string;
	few?: string;
	many?: string;
	other: string;
	[exact: `=${number}`]: string | undefined;
}

/** A leaf message: a plain string or a pluralizable object. */
export type MessageLeaf = string | PluralForms;

/** A nested record of messages within a namespace. */
export interface MessageRecord {
	[key: string]: MessageLeaf | MessageRecord;
}

/** A namespace's content: a nested record, or a plain string (e.g. a markdown document). */
export type NamespaceContent = string | MessageRecord;

/** Loaded messages: `locale → namespace → content`. This is the serializable SSR payload. */
export type MessageTree = Record<string, Record<string, NamespaceContent>>;

/* ─── Parameters ──────────────────────────────────────────────────────────── */

export type ParamPrimitive = string | number | boolean | Date | null | undefined;

/** A param value: a primitive or — inside `<T>` — a Svelte snippet. */
export type ParamValue = ParamPrimitive | Snippet;

export interface NamedParams {
	/** Drives pluralization when the resolved leaf is a `PluralForms` object. */
	count?: number;
	[name: string]: ParamValue;
}

/** Either positional args (`['Jan', 3]`) or a named record (`{ name: 'Jan', count: 3 }`). */
export type TParams = ParamValue[] | NamedParams;

/* ─── Loaders ─────────────────────────────────────────────────────────────── */

export type LoaderFetch = typeof fetch;

export interface LoaderContext {
	locale: string;
	namespace: string;
	/** The platform `fetch` — SvelteKit's `fetch` on the server, the browser's on the client. */
	fetch: LoaderFetch;
}

/** Loads one namespace for one locale. May return a record or a raw string (markdown). */
export type Loader = (ctx: LoaderContext) => Promise<NamespaceContent>;

export interface LoaderEntry {
	locale: string;
	namespace: string;
	load: Loader;
}

/* ─── Hooks & options ─────────────────────────────────────────────────────── */

export interface RenderContext {
	locale: string;
	key: string;
}

/** Transforms a resolved string before display (the legacy `{[bold]…}`→HTML approach). */
export type RenderTransformer = (value: string, ctx: RenderContext) => string;

/** Renders a raw markdown string to HTML. */
export type MarkdownRenderer = (raw: string, ctx: RenderContext) => string;

export interface MissingKeyInfo {
	key: string;
	locale: string;
	/** The fallback chain that was searched, in order. */
	triedLocales: string[];
}

export type MissingKeyHandler = (info: MissingKeyInfo) => string;

/* ─── Tags (the rich-text snippet system) ─────────────────────────────────── */

/** Attributes handed to a tag snippet. `value`/`href` carry the `{[tag=…]}` attribute. */
export interface TagAttrs {
	value?: string;
	href?: string;
}

/** A tag renderer: a Svelte snippet `(children, attrs) => …`. */
export type TagSnippet = Snippet<[children: Snippet | undefined, attrs: TagAttrs]>;

export type TagRegistry = Record<string, TagSnippet>;

/* ─── Config ──────────────────────────────────────────────────────────────── */

export interface TranslationsConfig {
	loaders: LoaderEntry[];
	defaultLocale: string;
	/**
	 * Explicit fallback chains, e.g. `{ 'cs-CZ': ['cs', 'en'] }`. Region→base (`cs-CZ → cs`)
	 * and the default locale are appended implicitly.
	 */
	fallbackLocales?: Record<string, string[]>;
	/** Transforms each resolved string. Identity by default. */
	renderTransformer?: RenderTransformer;
	/** Renders raw markdown namespaces for `<T md>` / `md()`. Required only if markdown is used. */
	markdown?: MarkdownRenderer;
	/** Global tag → snippet registry for the safe rich-text path. */
	tags?: TagRegistry;
	/** Missing-key strategy: `'key'` (default), `'warn'`, `'throw'`, or a custom handler. */
	missingKey?: MissingKeyHandler | 'key' | 'warn' | 'throw';
	/** Called when `<T>` meets a tag with no registered snippet. */
	onUnknownTag?: (name: string, ctx: RenderContext) => void;
}

/** The serializable snapshot passed from a `load` function into the root layout. */
export interface TranslationsSnapshot {
	locale: string;
	messages: MessageTree;
}

/* ─── Type-safe keys (augmented by the generated `$types.d.ts`) ───────────── */

/**
 * Open interface augmented by `svelte-translations generate`. Once augmented with a `key`
 * union (and an optional `params` map), `t()` and `<T>` become type-checked and
 * auto-completed. With no augmentation it stays empty and keys fall back to plain `string`.
 */
export interface Register {}

export type TranslationKey = Register extends { key: infer K extends string } ? K : string;

type ParamMap = Register extends { params: infer P } ? P : Record<never, never>;

/** The params a given key expects per the generated map; otherwise the loose `TParams`. */
export type ParamsFor<K extends TranslationKey> = K extends keyof ParamMap ? ParamMap[K] : TParams;

/** Call signature of `t()` / `tRaw()` — typed keys when registered, `string` otherwise. */
export interface TFunction {
	<K extends TranslationKey>(key: K, params?: ParamsFor<K>): string;
}

/** Props of the `<T>` component (documented surface; the component also accepts inline tag snippets). */
export interface TProps {
	key?: TranslationKey;
	params?: TParams;
	/** Render a markdown namespace via the configured `markdown` renderer. */
	md?: boolean;
	/**
	 * Rendering strategy. `'auto'` (default): markdown if `md`, else the safe snippet path when
	 * tags are registered and present, else the `renderTransformer` + `{@html}` path.
	 */
	as?: 'auto' | 'text' | 'html' | 'snippet';
	/** A literal value to render instead of looking up `key`. */
	providedValue?: string;
	/** Per-instance tag snippets, merged over `config.tags`. */
	tags?: TagRegistry;
}
