// `svelte-translations/vite` — a thin plugin that runs the typed-key generator on dev/build.
import type { Plugin } from 'vite';
import { generate } from '../cli/generate.js';

export interface SvelteTranslationsOptions {
	/** Path to the config file. Defaults to the usual `svelte-translations.config.*` search. */
	config?: string;
}

/** Regenerate `$types.d.ts` at build start and whenever a message file changes in dev. */
export function svelteTranslations(options: SvelteTranslationsOptions = {}): Plugin {
	const run = async () => {
		try {
			await generate({ config: options.config });
		} catch (error) {
			console.error('[svelte-translations]', error);
		}
	};

	return {
		name: 'svelte-translations',
		async buildStart() {
			await run();
		},
		async configureServer(server) {
			await run();
			let timer: ReturnType<typeof setTimeout> | undefined;
			const onChange = (file: string) => {
				if (!/\.(json|md)$/.test(file)) return;
				clearTimeout(timer);
				timer = setTimeout(run, 100);
			};
			server.watcher.on('add', onChange);
			server.watcher.on('change', onChange);
			server.watcher.on('unlink', onChange);
		}
	};
}
