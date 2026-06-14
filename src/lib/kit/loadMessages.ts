import { DEV } from '../core/env';
import { buildFallbackChain } from '../core/resolve';
import type { LoaderFetch, MessageTree, NamespaceContent, TranslationsConfig } from '../core/types';

/**
 * Run the loaders for `locale` and its fallback chain, returning a plain, serializable
 * `MessageTree`. Use it inside a SvelteKit `load` function and hand the result to the
 * `Translations` instance in your root layout. A failing namespace is skipped (logged in dev),
 * so one bad file never takes down the page.
 *
 * ```ts
 * // +layout.ts
 * export const load = async ({ data, fetch }) => ({
 *   locale: data.locale,
 *   messages: await loadMessages(config, data.locale, fetch)
 * });
 * ```
 */
export async function loadMessages(
	config: TranslationsConfig,
	locale: string,
	fetch: LoaderFetch = globalThis.fetch
): Promise<MessageTree> {
	const chain = buildFallbackChain(locale, config.defaultLocale, config.fallbackLocales ?? {});
	const tree: MessageTree = {};

	await Promise.all(
		chain.map(async (loc) => {
			const loaders = config.loaders.filter((entry) => entry.locale === loc);
			const results = await Promise.allSettled(
				loaders.map(
					async (entry) =>
						[
							entry.namespace,
							await entry.load({ locale: loc, namespace: entry.namespace, fetch })
						] as const
				)
			);

			const namespaces: Record<string, NamespaceContent> = {};
			for (const result of results) {
				if (result.status === 'fulfilled') {
					namespaces[result.value[0]] = result.value[1];
				} else if (DEV) {
					console.error('[svelte-translations] loadMessages: a loader failed', result.reason);
				}
			}
			tree[loc] = namespaces;
		})
	);

	return tree;
}
