import type { MessageLeaf, MessageTree, NamespaceContent, PluralForms } from './types';

/**
 * Build the ordered locale fallback chain for a lookup:
 *   1. the requested locale,
 *   2. its base (region-stripped, e.g. `cs-CZ → cs`),
 *   3. any explicitly configured fallbacks,
 *   4. the default locale (always last).
 * Duplicates are removed while preserving order.
 */
export function buildFallbackChain(
	locale: string,
	defaultLocale: string,
	map: Record<string, string[]>
): string[] {
	const chain: string[] = [];
	const push = (candidate: string | undefined) => {
		if (candidate && !chain.includes(candidate)) chain.push(candidate);
	};

	push(locale);
	if (locale.includes('-')) push(locale.split('-')[0]);
	for (const fallback of map[locale] ?? []) push(fallback);
	push(defaultLocale);

	return chain;
}

/**
 * Resolve a dotted `namespace.path.to.leaf` key across the fallback chain. The first dot-segment
 * selects the namespace bundle; the rest walks the nested record. Fallback is per-key: if a locale
 * has the namespace but not this specific path, the search continues to the next locale.
 */
export function resolvePath(
	tree: MessageTree,
	chain: string[],
	key: string
): MessageLeaf | undefined {
	const dot = key.indexOf('.');
	const namespace = dot === -1 ? key : key.slice(0, dot);
	const path = dot === -1 ? [] : key.slice(dot + 1).split('.');

	for (const locale of chain) {
		const content = tree[locale]?.[namespace];
		if (content === undefined) continue;
		const leaf = walk(content, path);
		if (leaf !== undefined) return leaf;
	}
	return undefined;
}

function walk(content: NamespaceContent, path: string[]): MessageLeaf | undefined {
	let node: unknown = content;
	for (const segment of path) {
		if (typeof node !== 'object' || node === null) return undefined;
		node = (node as Record<string, unknown>)[segment];
	}
	if (typeof node === 'string') return node;
	if (isPluralForms(node)) return node;
	return undefined; // a bare record is not a leaf
}

export function isPluralForms(node: unknown): node is PluralForms {
	return (
		typeof node === 'object' &&
		node !== null &&
		typeof (node as { other?: unknown }).other === 'string'
	);
}

/** Resolve a whole-namespace string (markdown document) across the fallback chain. */
export function resolveNamespaceString(
	tree: MessageTree,
	chain: string[],
	namespace: string
): string | undefined {
	for (const locale of chain) {
		const content = tree[locale]?.[namespace];
		if (typeof content === 'string') return content;
	}
	return undefined;
}
