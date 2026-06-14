// `svelte-translations/routing` — optional locale-prefixed URL routing for SvelteKit.
// Stateless (config only), so it is safe to construct once at module scope.
import type { LocalizedRouter, RoutingStrategy } from './types';

export type { LocalizedRouter, RoutingStrategy } from './types';

/**
 * Define a locale-prefixed routing strategy. Returns helpers for the `reroute` hook and for
 * building/parsing localized links. Apps that don't call this are completely unaffected.
 *
 * ```ts
 * // src/lib/i18n.ts
 * export const router = defineRouting({ locales: ['en', 'cs'], defaultLocale: 'en',
 *   pathnames: { '/about': { cs: '/o-nas' } } });
 *
 * // src/hooks.ts
 * export const reroute = router.reroute;
 * ```
 */
export function defineRouting(strategy: RoutingStrategy): LocalizedRouter {
	const { locales, defaultLocale } = strategy;
	const prefixDefault = strategy.prefixDefault ?? true;
	const pathnames = strategy.pathnames ?? {};
	const localeSet = new Set(locales);

	function extractLocale(pathname: string): { locale: string | null; pathname: string } {
		const segments = pathname.split('/');
		const first = segments[1];
		if (first && localeSet.has(first)) {
			const rest = '/' + segments.slice(2).join('/');
			return { locale: first, pathname: rest === '/' ? '/' : rest.replace(/\/$/, '') || '/' };
		}
		return { locale: null, pathname };
	}

	function toCanonical(localizedPath: string, locale: string): string {
		for (const [canonical, translations] of Object.entries(pathnames)) {
			if (translations[locale] === localizedPath) return canonical;
		}
		return localizedPath;
	}

	function toLocalized(canonicalPath: string, locale: string): string {
		return pathnames[canonicalPath]?.[locale] ?? canonicalPath;
	}

	function withPrefix(path: string, locale: string): string {
		if (!prefixDefault && locale === defaultLocale) return path;
		return `/${locale}${path === '/' ? '' : path}`;
	}

	return {
		locales,
		defaultLocale,
		extractLocale,
		reroute({ url }) {
			const { locale, pathname } = extractLocale(url.pathname);
			if (!locale) return; // unprefixed → already canonical
			return toCanonical(pathname, locale);
		},
		localizeHref(href, locale) {
			const { path, suffix } = splitHref(href);
			return withPrefix(toLocalized(path, locale), locale) + suffix;
		},
		deLocalizeHref(href) {
			const { path, suffix } = splitHref(href);
			const { locale, pathname } = extractLocale(path);
			return (locale ? toCanonical(pathname, locale) : pathname) + suffix;
		}
	};
}

function splitHref(href: string): { path: string; suffix: string } {
	const match = /^([^?#]*)(.*)$/.exec(href);
	return { path: match?.[1] || href, suffix: match?.[2] ?? '' };
}
