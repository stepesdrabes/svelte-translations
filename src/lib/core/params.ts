import type { NamedParams, ParamValue, TParams } from './types';

/** Normalize params to the named form (positional arrays carry no `count`). */
export function toNamedParams(params: TParams | undefined): NamedParams {
	if (params == null || Array.isArray(params)) return {};
	return params;
}

/** Resolve a single `{0}` / `{name}` reference against positional or named params. */
export function resolveParam(params: TParams | undefined, ref: string): ParamValue {
	if (params == null) return undefined;
	return Array.isArray(params) ? params[Number(ref)] : params[ref];
}

const ATTR_TOKEN = /\{\s*([\w$]+)\s*\}/g;

/** Substitute `{0}` / `{name}` placeholders inside a tag attribute (e.g. a link `href`). */
export function resolveAttr(attr: string, params: TParams | undefined): string {
	return attr.replace(ATTR_TOKEN, (match, ref: string) => {
		const value = resolveParam(params, ref);
		return value == null ? match : String(value);
	});
}
