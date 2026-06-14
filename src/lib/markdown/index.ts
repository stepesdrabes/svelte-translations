// `svelte-translations/markdown` — an opt-in markdown renderer backed by `marked`.
// The core library never imports `marked`; install it only if you use this entry.
import { Marked, type MarkedExtension } from 'marked';
import type { MarkdownRenderer } from '../core/types';

export interface MarkedRendererOptions {
	/** Enable the `:::group … :::` block with `---spacing-<size>` directives. Default `true`. */
	groups?: boolean;
	/** Extra `marked` extensions/options to apply. */
	use?: MarkedExtension[];
}

/**
 * Build a markdown renderer backed by an isolated `marked` instance (no global state — SSR-safe).
 *
 * ```ts
 * import { createMarkedRenderer } from 'svelte-translations/markdown';
 * const config = { markdown: createMarkedRenderer(), ... };
 * ```
 */
export function createMarkedRenderer(options: MarkedRendererOptions = {}): MarkdownRenderer {
	const instance = new Marked();

	if (options.groups !== false) {
		instance.use({
			extensions: [
				{
					name: 'group',
					level: 'block',
					start(src: string) {
						return src.match(/:::group/)?.index;
					},
					tokenizer(src: string) {
						const match = /^:::group\s*([\s\S]+?)\s*:::/m.exec(src);
						if (match) {
							return { type: 'group', raw: match[0], text: match[1].trim() };
						}
					},
					renderer(token) {
						const content = (token as unknown as { text: string }).text.replace(
							/---spacing-([a-z]+)/g,
							(_, size: string) => `<div class="spacing-${size}"></div>`
						);
						return `<div class="group">\n${instance.parse(content, { async: false })}\n</div>`;
					}
				}
			]
		});
	}

	if (options.use) instance.use(...options.use);

	return (raw: string): string => {
		if (!raw) return '';
		try {
			return instance.parse(raw, { async: false }) as string;
		} catch (error) {
			console.error('[svelte-translations] markdown parse error:', error);
			return raw;
		}
	};
}

/** A ready-to-use markdown renderer with sensible defaults (the `:::group` extension enabled). */
export const markedRenderer: MarkdownRenderer = createMarkedRenderer();
