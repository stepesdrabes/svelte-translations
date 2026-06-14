import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import ts from 'typescript-eslint';
import svelteConfig from './svelte.config.js';

export default ts.config(
	js.configs.recommended,
	...ts.configs.recommended,
	...svelte.configs.recommended,
	prettier,
	...svelte.configs.prettier,
	{
		languageOptions: {
			globals: { ...globals.browser, ...globals.node }
		},
		rules: {
			// `interface Register {}` (typed-key augmentation target) and `Component<…, {}, ''>`.
			'@typescript-eslint/no-empty-object-type': 'off',
			'@typescript-eslint/no-unused-vars': [
				'error',
				{ argsIgnorePattern: '^_', varsIgnorePattern: '^_' }
			],
			// Hrefs/goto targets are built by the routing helper, not from SvelteKit route ids.
			'svelte/no-navigation-without-resolve': 'off',
			// The runtime uses plain Map as intentional NON-reactive caches (locale/messages are the
			// only reactive state); SvelteMap would add needless reactivity.
			'svelte/prefer-svelte-reactivity': 'off'
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser,
				svelteConfig
			}
		}
	},
	{
		ignores: [
			'dist/',
			'.svelte-kit/',
			'build/',
			'package/',
			'coverage/',
			'test-results/',
			'playwright-report/',
			'translations/',
			'usage/',
			'**/$types.d.ts'
		]
	}
);
