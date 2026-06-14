export interface RoutingStrategy {
	/** Supported locales (the prefixes recognised in URLs). */
	locales: readonly string[];
	/** The default locale. */
	defaultLocale: string;
	/**
	 * Whether the default locale is also prefixed. `true` (default): `/en/about` & `/cs/o-nas`.
	 * `false`: the default locale is served unprefixed (`/about`), others prefixed (`/cs/o-nas`).
	 */
	prefixDefault?: boolean;
	/**
	 * Optional per-locale pathname translations: canonical route → `{ locale: localizedPath }`.
	 * e.g. `{ '/about': { cs: '/o-nas' } }`.
	 */
	pathnames?: Record<string, Record<string, string>>;
}

export interface LocalizedRouter {
	readonly locales: readonly string[];
	readonly defaultLocale: string;
	/** SvelteKit `reroute` hook: maps a localized URL to the canonical route SvelteKit matches. */
	reroute(event: { url: URL }): string | void;
	/** Split a pathname into its locale prefix (if any) and the remaining path. */
	extractLocale(pathname: string): { locale: string | null; pathname: string };
	/** Build a localized href from a canonical path: `localizeHref('/about', 'cs') → '/cs/o-nas'`. */
	localizeHref(href: string, locale: string): string;
	/** Recover the canonical href from a localized one: `deLocalizeHref('/cs/o-nas') → '/about'`. */
	deLocalizeHref(href: string): string;
}
