#!/usr/bin/env node
import { watch } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { loadCliConfig } from './config.js';
import { generate } from './generate.js';

const HELP = `svelte-translations — generate type-safe translation keys

Usage:
  svelte-translations generate [options]
  svelte-translations sync     [options]   (alias)

Options:
  -c, --config <path>   Path to svelte-translations.config.{js,mjs,json}
  -o, --out <path>      Output file (overrides config.outFile)
  -w, --watch           Regenerate on file changes
      --check           Exit non-zero if the output is out of date (for CI)
  -h, --help            Show this help
`;

async function main(): Promise<void> {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: {
			config: { type: 'string', short: 'c' },
			out: { type: 'string', short: 'o' },
			watch: { type: 'boolean', short: 'w' },
			check: { type: 'boolean' },
			help: { type: 'boolean', short: 'h' }
		}
	});

	const command = positionals[0] ?? 'generate';
	if (values.help || command === 'help') {
		console.log(HELP);
		return;
	}
	if (command !== 'generate' && command !== 'sync') {
		console.error(`Unknown command: ${command}\n\n${HELP}`);
		process.exit(1);
	}

	const run = () => generate({ config: values.config, outFile: values.out, check: values.check });

	if (values.watch) {
		const config = await loadCliConfig(values.config);
		const dir = resolve(process.cwd(), config.dir);
		await regenerate(run);
		console.log(`[svelte-translations] watching ${dir} …`);
		let timer: ReturnType<typeof setTimeout> | undefined;
		watch(dir, { recursive: true }, () => {
			clearTimeout(timer);
			timer = setTimeout(() => regenerate(run), 100);
		});
		return;
	}

	const result = await run();
	if (values.check) {
		if (result.changed) {
			console.error(
				`[svelte-translations] ${result.outFile} is out of date — run \`svelte-translations generate\`.`
			);
			process.exit(1);
		}
		console.log(`[svelte-translations] up to date (${result.keys} keys).`);
		return;
	}
	console.log(`[svelte-translations] wrote ${result.outFile} (${result.keys} keys).`);
}

async function regenerate(run: () => Promise<{ keys: number }>): Promise<void> {
	try {
		const result = await run();
		console.log(`[svelte-translations] generated ${result.keys} keys.`);
	} catch (error) {
		console.error('[svelte-translations]', error);
	}
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
