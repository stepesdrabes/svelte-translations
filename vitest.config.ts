import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// A dedicated Vitest config (not the SvelteKit one) so we get the bare Svelte plugin — enough
// to compile `.svelte.ts` rune modules (the runtime class) without the full Kit machinery.
export default defineConfig({
	plugins: [svelte()],
	resolve: {
		// Resolve Svelte's client build so runes/reactivity work outside SSR in tests.
		conditions: ['browser'],
		alias: {
			'svelte-translations': fileURLToPath(new URL('./src/lib/index.ts', import.meta.url))
		}
	},
	test: {
		environment: 'jsdom',
		include: ['src/**/*.{test,spec}.{js,ts}']
	}
});
