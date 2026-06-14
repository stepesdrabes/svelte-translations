import { describe, expect, test } from 'vitest';
import { defineRouting } from './index';

const router = defineRouting({
	locales: ['en', 'cs'],
	defaultLocale: 'en',
	prefixDefault: false,
	pathnames: { '/about': { cs: '/o-nas' } }
});

describe('localized routing', () => {
	test('extractLocale', () => {
		expect(router.extractLocale('/cs/o-nas')).toEqual({ locale: 'cs', pathname: '/o-nas' });
		expect(router.extractLocale('/about')).toEqual({ locale: null, pathname: '/about' });
		expect(router.extractLocale('/cs')).toEqual({ locale: 'cs', pathname: '/' });
	});

	test('localizeHref (default unprefixed, pathname translation)', () => {
		expect(router.localizeHref('/about', 'en')).toBe('/about');
		expect(router.localizeHref('/about', 'cs')).toBe('/cs/o-nas');
		expect(router.localizeHref('/', 'cs')).toBe('/cs');
		expect(router.localizeHref('/plurals', 'cs')).toBe('/cs/plurals');
	});

	test('deLocalizeHref', () => {
		expect(router.deLocalizeHref('/cs/o-nas')).toBe('/about');
		expect(router.deLocalizeHref('/about')).toBe('/about');
	});

	test('reroute maps localized URLs to canonical routes', () => {
		expect(router.reroute({ url: new URL('http://x/cs/o-nas') })).toBe('/about');
		expect(router.reroute({ url: new URL('http://x/cs/plurals') })).toBe('/plurals');
		expect(router.reroute({ url: new URL('http://x/about') })).toBeUndefined();
	});

	test('query and hash are preserved', () => {
		expect(router.localizeHref('/about?x=1#h', 'cs')).toBe('/cs/o-nas?x=1#h');
	});
});
