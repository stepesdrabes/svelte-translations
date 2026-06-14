import { loadMessages } from 'svelte-translations';
import { config } from '../demo/i18n/config';
import type { LayoutLoad } from './$types';

// Universal: loads messages on the server (for SSR) and on the client (for navigation). The
// returned `{ locale, messages }` is plain JSON, so it hydrates without re-fetching.
export const load: LayoutLoad = async ({ data, fetch }) => ({
	locale: data.locale,
	messages: await loadMessages(config, data.locale, fetch)
});
