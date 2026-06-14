// `svelte-translations/server` — SvelteKit server helpers (locale detection + message loading).
// Kept separate from the main entry so this code stays off the client graph.

export { resolveLocale, parseAcceptLanguage, matchLocale } from './kit/locale';
export type { ResolveLocaleOptions } from './kit/locale';
// `loadMessages` is universal and also re-exported from the main entry; kept here for convenience.
export { loadMessages } from './kit/loadMessages';
export { LOCALE_COOKIE, parseLocaleCookie, writeLocaleCookie } from './kit/cookie';
