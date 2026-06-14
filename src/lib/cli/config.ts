import { access, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export interface CliConfig {
	/** Filesystem path to the messages root: `<dir>/<locale>/<namespace>.{json,md}`. */
	dir: string;
	/** Locale to read keys from. Defaults to `defaultLocale`. */
	sourceLocale?: string;
	/** Default/source locale. */
	defaultLocale?: string;
	/** Where to write the generated declaration file. */
	outFile: string;
	/** Module name to augment. Default `'svelte-translations'`. */
	module?: string;
}

const CONFIG_NAMES = [
	'svelte-translations.config.js',
	'svelte-translations.config.mjs',
	'svelte-translations.config.json'
];

/** Load the CLI config from an explicit path or by searching upward from `cwd`. */
export async function loadCliConfig(
	explicit: string | undefined,
	cwd = process.cwd()
): Promise<CliConfig> {
	const path = explicit ? resolve(cwd, explicit) : await findUp(CONFIG_NAMES, cwd);
	if (!path) {
		throw new Error(
			`[svelte-translations] No config found. Create one of ${CONFIG_NAMES.join(', ')} or pass --config.`
		);
	}

	if (path.endsWith('.json')) {
		return JSON.parse(await readFile(path, 'utf8')) as CliConfig;
	}
	const module = (await import(pathToFileURL(path).href)) as { default?: CliConfig } & CliConfig;
	return module.default ?? module;
}

async function findUp(names: string[], from: string): Promise<string | null> {
	let dir = from;
	for (;;) {
		for (const name of names) {
			const candidate = join(dir, name);
			try {
				await access(candidate);
				return candidate;
			} catch {
				// keep looking
			}
		}
		const parent = dirname(dir);
		if (parent === dir) return null;
		dir = parent;
	}
}
