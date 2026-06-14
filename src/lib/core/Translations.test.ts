import { describe, expect, test } from 'vitest';
import { Translations } from './Translations.svelte';
import type { TParams, TranslationsConfig, TranslationsSnapshot } from './types';

// The demo's generated `$types.d.ts` augments the global key union; these tests use their own
// fixture keys, so view t/tRaw/md as accepting plain strings.
type LooseTranslations = Translations & {
	t(key: string, params?: TParams): string;
	tRaw(key: string, params?: TParams): string;
	md(key: string): string;
};

const config: TranslationsConfig = {
	defaultLocale: 'en',
	loaders: [
		{ locale: 'en', namespace: 'common', load: async () => ({}) },
		{ locale: 'cs', namespace: 'common', load: async () => ({}) }
	],
	fallbackLocales: { cs: ['en'] }
};

const snapshot: TranslationsSnapshot = {
	locale: 'en',
	messages: {
		en: {
			common: {
				hello: 'Hello',
				greeting: 'Hi {name}',
				items: { one: '{count} item', other: '{count} items', '=0': 'No items' },
				onlyEn: 'English only'
			},
			doc: 'EN doc'
		},
		cs: {
			common: {
				hello: 'Ahoj',
				greeting: 'Ahoj {name}',
				items: {
					one: '{count} položka',
					few: '{count} položky',
					many: '{count} položky',
					other: '{count} položek',
					'=0': 'Žádné'
				}
			}
		}
	}
};

const make = (locale = 'en'): LooseTranslations =>
	new Translations(config, { ...snapshot, locale }) as LooseTranslations;

describe('Translations runtime', () => {
	test('basic lookup per locale', () => {
		expect(make().t('common.hello')).toBe('Hello');
		expect(make('cs').t('common.hello')).toBe('Ahoj');
	});

	test('named interpolation', () => {
		expect(make().t('common.greeting', { name: 'Sam' })).toBe('Hi Sam');
	});

	test('pluralization (English and Czech)', () => {
		const en = make();
		expect(en.t('common.items', { count: 1 })).toBe('1 item');
		expect(en.t('common.items', { count: 3 })).toBe('3 items');
		expect(en.t('common.items', { count: 0 })).toBe('No items');

		const cs = make('cs');
		expect(cs.t('common.items', { count: 1 })).toBe('1 položka');
		expect(cs.t('common.items', { count: 3 })).toBe('3 položky');
		expect(cs.t('common.items', { count: 5 })).toBe('5 položek');
		expect(cs.t('common.items', { count: 0 })).toBe('Žádné');
	});

	test('per-key fallback to the default locale', () => {
		expect(make('cs').t('common.onlyEn')).toBe('English only');
	});

	test('missing key returns the key', () => {
		expect(make().t('common.nope')).toBe('common.nope');
	});

	test('Intl formatting helpers', () => {
		const en = make();
		expect(en.n(1234.5)).toBe('1,234.5');
		expect(en.rt(-1, 'day')).toContain('day');
	});

	test('markdown throws a helpful error without a renderer', () => {
		expect(() => make().md('doc')).toThrow(/markdown/);
	});

	test('markdown renders with a configured renderer', () => {
		const i18n = new Translations(
			{ ...config, markdown: (raw) => `<p>${raw}</p>` },
			snapshot
		) as LooseTranslations;
		expect(i18n.md('doc')).toBe('<p>EN doc</p>');
	});

	test('setLocale switches the active locale', async () => {
		const i18n = make('en');
		expect(i18n.t('common.hello')).toBe('Hello');
		await i18n.setLocale('cs');
		expect(i18n.locale).toBe('cs');
		expect(i18n.t('common.hello')).toBe('Ahoj');
	});

	test('renderTransformer is applied last', () => {
		const i18n = new Translations(
			{ ...config, renderTransformer: (v) => v.toUpperCase() },
			snapshot
		) as LooseTranslations;
		expect(i18n.t('common.greeting', { name: 'sam' })).toBe('HI SAM');
		expect(i18n.tRaw('common.greeting', { name: 'sam' })).toBe('Hi sam');
	});
});
