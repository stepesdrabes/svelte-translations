import type { Loader, NamespaceContent } from '../core/types';

/**
 * Wrap a dynamic import as a loader, unwrapping the module's `default` export. Works for JSON
 * modules and `?raw` string imports — Vite code-splits each into its own chunk (lazy loading).
 *
 * ```ts
 * importLoader(() => import('./cs/home.json'))
 * importLoader(() => import('./cs/privacy.md?raw'))
 * ```
 */
export function importLoader(
	importer: () => Promise<{ default: NamespaceContent } | NamespaceContent>
): Loader {
	return async () => {
		const mod = await importer();
		return (mod as { default?: NamespaceContent }).default ?? (mod as NamespaceContent);
	};
}
