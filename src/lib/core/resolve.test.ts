import { describe, expect, test } from 'vitest';
import { buildFallbackChain, resolveNamespaceString, resolvePath } from './resolve';
import type { MessageTree } from './types';

describe('buildFallbackChain', () => {
	test('requested → base (region-stripped) → default', () => {
		expect(buildFallbackChain('cs-CZ', 'en', {})).toEqual(['cs-CZ', 'cs', 'en']);
	});

	test('explicit map and de-duplication', () => {
		expect(buildFallbackChain('cs', 'en', { cs: ['sk', 'en'] })).toEqual(['cs', 'sk', 'en']);
		expect(buildFallbackChain('en', 'en', {})).toEqual(['en']);
	});
});

const tree: MessageTree = {
	en: { common: { a: 'A', nested: { b: 'B' }, '1': 'one' }, doc: 'DOC' },
	cs: { common: { a: 'Á' } }
};

describe('resolvePath', () => {
	test('dot path and numeric keys', () => {
		expect(resolvePath(tree, ['en'], 'common.a')).toBe('A');
		expect(resolvePath(tree, ['en'], 'common.nested.b')).toBe('B');
		expect(resolvePath(tree, ['en'], 'common.1')).toBe('one');
	});

	test('per-key fallback across the chain', () => {
		// cs has the namespace but not common.nested.b → continues to en
		expect(resolvePath(tree, ['cs', 'en'], 'common.nested.b')).toBe('B');
		expect(resolvePath(tree, ['cs', 'en'], 'common.a')).toBe('Á');
	});

	test('missing → undefined', () => {
		expect(resolvePath(tree, ['en'], 'common.zzz')).toBeUndefined();
		expect(resolvePath(tree, ['en'], 'nope.x')).toBeUndefined();
	});
});

describe('resolveNamespaceString', () => {
	test('markdown namespace with fallback', () => {
		expect(resolveNamespaceString(tree, ['cs', 'en'], 'doc')).toBe('DOC');
		expect(resolveNamespaceString(tree, ['en'], 'missing')).toBeUndefined();
	});
});
