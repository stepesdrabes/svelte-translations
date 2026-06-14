/** Config for the `svelte-translations` typed-key generator (CLI + Vite plugin). */
export default {
	dir: 'src/demo/i18n/messages',
	sourceLocale: 'en',
	outFile: 'src/demo/i18n/$types.d.ts',
	module: 'svelte-translations'
};
