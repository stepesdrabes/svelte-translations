import { describe, expect, test } from 'vitest';
import { FormatPool } from './format';
import { interpolate } from './interpolate';

const fmt = new FormatPool();
const run = (tpl: string, params: Parameters<typeof interpolate>[1], locale = 'en') =>
	interpolate(tpl, params, locale, fmt);

describe('interpolate', () => {
	test('positional and named', () => {
		expect(run('Hi {0} and {1}', ['A', 'B'])).toBe('Hi A and B');
		expect(run('Hi {name}', { name: 'Sam' })).toBe('Hi Sam');
	});

	test('leaves unknown/absent tokens untouched', () => {
		expect(run('Hi {name}', {})).toBe('Hi {name}');
		expect(run('no params {0}', undefined)).toBe('no params {0}');
	});

	test('ignores rich-text and function tokens', () => {
		expect(run('{[bold]x} {copyrightYear[2024]}', {})).toBe('{[bold]x} {copyrightYear[2024]}');
	});

	test('Intl number formatting', () => {
		expect(run('{n, number}', { n: 1234.5 })).toBe('1,234.5');
		expect(run('{p, number, currency:USD}', { p: 9.9 })).toBe('$9.90');
		expect(run('{p, number, percent}', { p: 0.25 })).toBe('25%');
	});

	test('Intl date and relative time', () => {
		const d = new Date('2026-06-14T00:00:00Z');
		expect(run('{d, date, short}', { d })).toMatch(/26/);
		expect(run('{x, relative, day}', { x: -1 })).toContain('day');
	});
});
