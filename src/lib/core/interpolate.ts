import type { FormatPool } from './format';
import type { ParamValue, TParams } from './types';

/**
 * Matches interpolation tokens:
 *   - `{0}` / `{name}`                  — plain substitution
 *   - `{n, number}` / `{n, number, currency:CZK}` / `{n, number, percent}`
 *   - `{d, date, short}` / `{t, time, medium}`
 *   - `{n, relative, day}`
 *
 * It deliberately does NOT match rich-text markup (`{[bold]…}`) or function tokens
 * (`{copyrightYear[2025]}`) — the `[` after `{` fails the `[\w$]` name class — so those pass
 * through untouched for the render transformer / snippet parser to handle later.
 */
const TOKEN = /\{\s*([\w$]+)\s*(?:,\s*(number|date|time|relative)\s*(?:,\s*([^}]+?)\s*)?)?\}/g;

/** Substitute positional/named params into a template, formatting typed tokens via `Intl`. */
export function interpolate(
	template: string,
	params: TParams | undefined,
	locale: string,
	fmt: FormatPool
): string {
	if (params == null) return template;

	const lookup = Array.isArray(params)
		? (name: string) => params[Number(name)]
		: (name: string) => params[name];

	return template.replace(TOKEN, (match, name: string, type?: string, style?: string) => {
		const value = lookup(name);
		if (value == null) return match; // leave unknown/absent tokens as-is
		return type ? formatToken(value, type, style, locale, fmt) : String(value);
	});
}

function formatToken(
	value: ParamValue,
	type: string,
	style: string | undefined,
	locale: string,
	fmt: FormatPool
): string {
	switch (type) {
		case 'number':
			return fmt.number(locale, parseNumberStyle(style)).format(Number(value));
		case 'date':
		case 'time':
			return fmt.dateTime(locale, parseDateStyle(style, type)).format(toDate(value));
		case 'relative':
			return fmt
				.relative(locale)
				.format(Number(value), (style?.trim() || 'second') as Intl.RelativeTimeFormatUnit);
		default:
			return String(value);
	}
}

function parseNumberStyle(style?: string): Intl.NumberFormatOptions | undefined {
	const s = style?.trim();
	if (!s) return undefined;
	if (s === 'integer') return { maximumFractionDigits: 0 };
	if (s === 'percent') return { style: 'percent' };
	const [name, arg] = s.split(':').map((part) => part.trim());
	if (name === 'currency' && arg) return { style: 'currency', currency: arg };
	return undefined;
}

const DATE_PRESETS = ['full', 'long', 'medium', 'short'] as const;
type DatePreset = (typeof DATE_PRESETS)[number];

function parseDateStyle(
	style: string | undefined,
	type: 'date' | 'time'
): Intl.DateTimeFormatOptions | undefined {
	const s = style?.trim() as DatePreset | undefined;
	if (!s || !DATE_PRESETS.includes(s)) return undefined;
	return type === 'time' ? { timeStyle: s } : { dateStyle: s };
}

function toDate(value: ParamValue): Date {
	return value instanceof Date ? value : new Date(value as string | number);
}
