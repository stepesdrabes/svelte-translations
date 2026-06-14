/** Name of the cookie used to persist the chosen locale. */
export const LOCALE_COOKIE = 'locale';

/**
 * Persist the locale in a cookie so the next SSR request can read it. Client-only — on the server
 * the locale is persisted via `event.cookies` in your hooks/actions, so this is a safe no-op there.
 */
export function writeLocaleCookie(locale: string, name: string = LOCALE_COOKIE): void {
	if (typeof document === 'undefined') return;
	const maxAge = 60 * 60 * 24 * 365; // 1 year
	document.cookie = `${name}=${encodeURIComponent(locale)}; path=/; max-age=${maxAge}; samesite=lax`;
}

/** Parse the locale from a raw `Cookie` header (a server fallback when not using `event.cookies`). */
export function parseLocaleCookie(
	cookieHeader: string | null,
	name: string = LOCALE_COOKIE
): string | null {
	if (!cookieHeader) return null;
	const match = cookieHeader.match(new RegExp(`(?:^|;)\\s*${name}=([^;]+)`));
	return match ? decodeURIComponent(match[1]) : null;
}
