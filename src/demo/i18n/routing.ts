import { defineRouting } from 'svelte-translations/routing';

export const locales = ['en', 'cs'] as const;
export const defaultLocale = 'en';

// English is served unprefixed (`/about`); Czech is prefixed (`/cs/o-nas`).
export const router = defineRouting({
	locales,
	defaultLocale,
	prefixDefault: false,
	pathnames: {
		'/about': { cs: '/o-nas' }
	}
});
