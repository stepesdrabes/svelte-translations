import adapter from '@sveltejs/adapter-auto';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter(),
		// Let the demo app import the library by its published name (and subpaths) so the
		// example reads exactly like real consumer code. More specific subpaths are listed
		// first so they win over the bare alias during resolution.
		alias: {
			'svelte-translations/server': './src/lib/server.ts',
			'svelte-translations/routing': './src/lib/routing/index.ts',
			'svelte-translations/markdown': './src/lib/markdown/index.ts',
			'svelte-translations/vite': './src/lib/vite/index.ts',
			'svelte-translations': './src/lib/index.ts'
		}
	}
};

export default config;
