export interface ParamInfo {
	/** Highest positional index + 1 (0 = none), e.g. `{0}` `{1}` → 2. */
	positional: number;
	/** Named placeholders, e.g. `{name}`. */
	named: string[];
	/** Whether the key pluralizes (a `PluralForms` leaf) and therefore needs `count`. */
	count: boolean;
}

// Matches `{0}` / `{name}` / `{n, number}` but NOT `{[tag]…}` or `{copyrightYear[2025]}`.
const PARAM_TOKEN = /\{\s*([\w$]+)\s*(?:,[^{}]*)?\}/g;

/** Scan a message string for positional and named parameter placeholders. */
export function detectStringParams(value: string): { positional: number; named: string[] } {
	const positional = new Set<number>();
	const named = new Set<string>();

	PARAM_TOKEN.lastIndex = 0;
	let match: RegExpExecArray | null;
	while ((match = PARAM_TOKEN.exec(value))) {
		const ref = match[1];
		if (/^\d+$/.test(ref)) positional.add(Number(ref));
		else named.add(ref);
	}

	return {
		positional: positional.size > 0 ? Math.max(...positional) + 1 : 0,
		named: [...named]
	};
}

/** Render a `ParamInfo` as a TypeScript param type, or `null` when the key takes no params. */
export function renderParamType(info: ParamInfo): string | null {
	if (info.positional > 0) {
		const items = Array.from({ length: info.positional }, (_, i) => `arg${i}: string | number`);
		return `[${items.join(', ')}]`;
	}

	const props: string[] = [];
	if (info.count) props.push('count: number');
	for (const name of info.named) {
		if (name !== 'count') props.push(`${quoteKey(name)}: string | number`);
	}
	return props.length > 0 ? `{ ${props.join('; ')} }` : null;
}

function quoteKey(key: string): string {
	return /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
}
