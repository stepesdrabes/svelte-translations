import { describe, expect, test } from 'vitest';
import { resolveAttr, resolveParam, toNamedParams } from './params';

describe('params', () => {
	test('resolveParam (positional and named)', () => {
		expect(resolveParam(['a', 'b'], '1')).toBe('b');
		expect(resolveParam({ name: 'x' }, 'name')).toBe('x');
		expect(resolveParam(undefined, '0')).toBeUndefined();
	});

	test('resolveAttr substitutes placeholders', () => {
		expect(resolveAttr('{0}', ['/about'])).toBe('/about');
		expect(resolveAttr('/x/{id}', { id: '5' })).toBe('/x/5');
		expect(resolveAttr('{missing}', {})).toBe('{missing}');
	});

	test('toNamedParams', () => {
		expect(toNamedParams({ count: 3 })).toEqual({ count: 3 });
		expect(toNamedParams(['a'])).toEqual({});
		expect(toNamedParams(undefined)).toEqual({});
	});
});
