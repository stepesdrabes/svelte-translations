import { globLoaders, type TranslationsConfig } from 'svelte-translations';
import { createMarkedRenderer } from 'svelte-translations/markdown';
import { defaultLocale } from './routing';
import { bold, copyrightYear, link, primary } from './tags.svelte';

// One namespace per file, discovered automatically — no hand-maintained loaders list.
const jsonLoaders = globLoaders(import.meta.glob('./messages/**/*.json', { import: 'default' }), {
	base: 'messages'
});
const markdownLoaders = globLoaders(
	import.meta.glob('./messages/**/*.md', { query: '?raw', import: 'default' }),
	{ base: 'messages' }
);

export const config: TranslationsConfig = {
	defaultLocale,
	loaders: [...jsonLoaders, ...markdownLoaders],
	fallbackLocales: { cs: ['en'] },

	// The safe rich-text path: tags render as real Svelte components (see tags.svelte).
	tags: { bold, primary, link, copyrightYear },

	// Opt-in markdown rendering (the `marked` peer dependency).
	markdown: createMarkedRenderer(),

	// The legacy string transformer, used by the `<T as="html">` example.
	renderTransformer: (value) =>
		value
			.replace(/\n/g, '<br>')
			.replace(/\{\[bold](.+?)}/gs, '<strong>$1</strong>')
			.replace(/\{\[primary](.+?)}/gs, '<span class="t-primary">$1</span>'),

	missingKey: 'warn'
};
