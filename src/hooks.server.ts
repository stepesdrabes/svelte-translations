import type { Handle } from '@sveltejs/kit';
import { resolveLocale } from 'svelte-translations/server';
import { defaultLocale, locales, router } from './demo/i18n/routing';

export const handle: Handle = async ({ event, resolve }) => {
	// A locale in the URL prefix wins; otherwise fall back to cookie → Accept-Language → default.
	const urlLocale = router.extractLocale(event.url.pathname).locale;
	const locale = urlLocale ?? resolveLocale(event, { available: [...locales], defaultLocale });

	event.locals.locale = locale;

	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%lang%', locale)
	});
};
