import type { RequestEvent } from '@sveltejs/kit';

export interface ResolveLocaleOptions {
	/** Locales the app supports (typically `config.loaders.map((l) => l.locale)` de-duplicated). */
	available: string[];
	/** Fallback when nothing matches. */
	defaultLocale: string;
	/** Cookie name to read. Default `'locale'`. */
	cookieName?: string;
	/** Query parameter to read. Default `'lang'`. */
	queryParam?: string;
}

/**
 * Resolve the request locale on the server. Precedence: `?lang=` query → `locale` cookie →
 * `Accept-Language` header (q-weighted, region→base) → the configured default. Call this in
 * `hooks.server.ts` and store the result on `event.locals.locale`.
 *
 * (If you use locale-prefixed routing, resolve the URL prefix first and pass it as the highest
 * priority — see `svelte-translations/routing`.)
 */
export function resolveLocale(event: RequestEvent, options: ResolveLocaleOptions): string {
	const queryParam = options.queryParam ?? 'lang';
	const cookieName = options.cookieName ?? 'locale';

	const candidates = [
		event.url.searchParams.get(queryParam),
		event.cookies.get(cookieName),
		...parseAcceptLanguage(event.request.headers.get('accept-language'))
	];

	for (const candidate of candidates) {
		const matched = matchLocale(candidate, options.available);
		if (matched) return matched;
	}
	return options.defaultLocale;
}

/** Parse an `Accept-Language` header into tags ordered by descending q-weight. */
export function parseAcceptLanguage(header: string | null): string[] {
	if (!header) return [];
	return header
		.split(',')
		.map((part) => {
			const [tag, q] = part.trim().split(';q=');
			return { tag: tag.trim(), q: q ? Number.parseFloat(q) : 1 };
		})
		.filter((entry) => entry.tag && entry.tag !== '*')
		.sort((a, b) => b.q - a.q)
		.map((entry) => entry.tag);
}

/** Match a candidate against the available locales: exact first, then base (`cs-CZ → cs`). */
export function matchLocale(
	candidate: string | null | undefined,
	available: string[]
): string | null {
	const value = candidate?.trim().toLowerCase();
	if (!value) return null;

	const exact = available.find((locale) => locale.toLowerCase() === value);
	if (exact) return exact;

	const base = value.split('-')[0];
	const byBase = available.find(
		(locale) => locale.toLowerCase() === base || locale.split('-')[0].toLowerCase() === base
	);
	return byBase ?? null;
}
