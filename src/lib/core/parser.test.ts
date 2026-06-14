import { describe, expect, test } from 'vitest';
import { collectTagNames, parseRichText } from './parser';

describe('parseRichText', () => {
	test('plain text and params', () => {
		expect(parseRichText('hello')).toEqual([{ kind: 'text', value: 'hello' }]);
		expect(parseRichText('hi {0}')).toEqual([
			{ kind: 'text', value: 'hi ' },
			{ kind: 'param', ref: '0' }
		]);
	});

	test('tag with children', () => {
		expect(parseRichText('{[bold]x}')).toEqual([
			{ kind: 'tag', name: 'bold', attr: undefined, children: [{ kind: 'text', value: 'x' }] }
		]);
	});

	test('tag attribute may contain a param', () => {
		expect(parseRichText('{[link={0}]go}')).toEqual([
			{ kind: 'tag', name: 'link', attr: '{0}', children: [{ kind: 'text', value: 'go' }] }
		]);
	});

	test('nested tags', () => {
		const segments = parseRichText('{[bold]a {[primary]b}}');
		expect(segments[0]).toMatchObject({ kind: 'tag', name: 'bold' });
		const children = (segments[0] as { children: unknown[] }).children;
		expect(children[1]).toMatchObject({ kind: 'tag', name: 'primary' });
	});

	test('function token', () => {
		expect(parseRichText('{copyrightYear[2024]}')).toEqual([
			{ kind: 'tag', name: 'copyrightYear', attr: '2024', children: [] }
		]);
	});

	test('escaped braces', () => {
		expect(parseRichText('{{ {0} }}')).toEqual([
			{ kind: 'text', value: '{ ' },
			{ kind: 'param', ref: '0' },
			{ kind: 'text', value: ' }' }
		]);
	});

	test('collectTagNames', () => {
		const names = collectTagNames(parseRichText('{[bold]a {[primary]b}} {[link=x]c}'));
		expect([...names]).toEqual(['bold', 'primary', 'link']);
	});
});
