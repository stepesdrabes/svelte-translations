import { describe, expect, test } from 'vitest';
import { FormatPool } from './format';
import { selectPlural } from './plural';
import type { PluralForms } from './types';

const fmt = new FormatPool();
const cs: PluralForms = { one: 'one', few: 'few', many: 'many', other: 'other', '=0': 'zero' };
const en: PluralForms = { one: 'one', other: 'other' };

describe('selectPlural', () => {
	test('Czech categories (one / few / many / other)', () => {
		expect(selectPlural(cs, 'cs', 1, fmt)).toBe('one');
		expect(selectPlural(cs, 'cs', 2, fmt)).toBe('few');
		expect(selectPlural(cs, 'cs', 4, fmt)).toBe('few');
		expect(selectPlural(cs, 'cs', 5, fmt)).toBe('other');
		expect(selectPlural(cs, 'cs', 1.5, fmt)).toBe('many');
	});

	test('exact "=N" override beats the CLDR category', () => {
		expect(selectPlural(cs, 'cs', 0, fmt)).toBe('zero');
	});

	test('English (one / other)', () => {
		expect(selectPlural(en, 'en', 1, fmt)).toBe('one');
		expect(selectPlural(en, 'en', 2, fmt)).toBe('other');
	});

	test('missing count and absent category fall back to other', () => {
		expect(selectPlural(en, 'en', undefined, fmt)).toBe('other');
		expect(selectPlural(en, 'en', 1.5, fmt)).toBe('other');
	});
});
