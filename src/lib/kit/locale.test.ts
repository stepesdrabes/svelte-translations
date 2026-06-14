import { describe, expect, test } from 'vitest';
import { matchLocale, parseAcceptLanguage } from './locale';

describe('locale detection', () => {
	test('parseAcceptLanguage orders by q-weight', () => {
		expect(parseAcceptLanguage('en;q=0.8,cs,de;q=0.5')).toEqual(['cs', 'en', 'de']);
		expect(parseAcceptLanguage(null)).toEqual([]);
	});

	test('matchLocale (exact, case-insensitive, region→base)', () => {
		expect(matchLocale('cs', ['en', 'cs'])).toBe('cs');
		expect(matchLocale('cs-CZ', ['en', 'cs'])).toBe('cs');
		expect(matchLocale('CS', ['en', 'cs'])).toBe('cs');
		expect(matchLocale('de', ['en', 'cs'])).toBeNull();
		expect(matchLocale('', ['en'])).toBeNull();
	});
});
