import { describe, expect, test } from 'vitest';
import { detectStringParams, renderParamType } from './detect-params';

describe('detectStringParams', () => {
	test('positional and named', () => {
		expect(detectStringParams('Hi {0} and {1}')).toEqual({ positional: 2, named: [] });
		expect(detectStringParams('Hi {name}')).toEqual({ positional: 0, named: ['name'] });
	});

	test('ignores rich-text and function tokens', () => {
		expect(detectStringParams('{n, number} {[bold]x} {copyrightYear[2024]}')).toEqual({
			positional: 0,
			named: ['n']
		});
	});
});

describe('renderParamType', () => {
	test('positional → tuple', () => {
		expect(renderParamType({ positional: 2, named: [], count: false })).toBe(
			'[arg0: string | number, arg1: string | number]'
		);
	});

	test('named → object', () => {
		expect(renderParamType({ positional: 0, named: ['name'], count: false })).toBe(
			'{ name: string | number }'
		);
	});

	test('plural → { count: number }', () => {
		expect(renderParamType({ positional: 0, named: [], count: true })).toBe('{ count: number }');
	});

	test('no params → null', () => {
		expect(renderParamType({ positional: 0, named: [], count: false })).toBeNull();
	});
});
