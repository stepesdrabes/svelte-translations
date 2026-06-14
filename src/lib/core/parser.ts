/**
 * Parser for the rich-text markup used by the safe `<T>` snippet path.
 *
 * Grammar (a strict superset of the legacy `renderTransformer` syntax):
 *   - `{[name]…}` / `{[name=attr]…}`  — a tag wrapping nested content; renders a Svelte snippet
 *   - `{name[arg]}`                    — a "function" tag with an argument, no children (e.g. `{copyrightYear[2025]}`)
 *   - `{0}` / `{name}`                  — a parameter reference
 *   - `{{` / `}}`                       — an escaped literal brace
 *
 * Unlike the old non-greedy regex transformer, this handles arbitrary nesting correctly.
 */
export type Segment =
	| { kind: 'text'; value: string }
	| { kind: 'param'; ref: string }
	| { kind: 'tag'; name: string; attr?: string; children: Segment[] };

const FUNC_TOKEN = /^\{([A-Za-z_$][\w$]*)\[([^\]]*)\]\}/;
const PARAM_TOKEN = /^\{\s*([\w$]+)\s*\}/;
const NAME_CHAR = /[A-Za-z0-9_$]/;

export function parseRichText(input: string): Segment[] {
	let i = 0;

	function parseSegments(insideTag: boolean): Segment[] {
		const out: Segment[] = [];
		let text = '';
		const flush = () => {
			if (text) {
				out.push({ kind: 'text', value: text });
				text = '';
			}
		};

		while (i < input.length) {
			const char = input[i];

			// Escaped braces: {{ and }}
			if (char === '{' && input[i + 1] === '{') {
				text += '{';
				i += 2;
				continue;
			}
			if (char === '}' && input[i + 1] === '}') {
				text += '}';
				i += 2;
				continue;
			}

			// The closing brace of the current tag
			if (char === '}' && insideTag) {
				flush();
				i++;
				return out;
			}

			if (char === '{') {
				// Tag: {[name] or {[name=attr]
				if (input[i + 1] === '[') {
					flush();
					i += 2;
					const name = readName();
					let attr: string | undefined;
					if (input[i] === '=') {
						i++;
						attr = readUntil(']');
					}
					if (input[i] === ']') i++;
					out.push({ kind: 'tag', name, attr, children: parseSegments(true) });
					continue;
				}

				// Function token: {name[arg]}
				const func = FUNC_TOKEN.exec(input.slice(i));
				if (func) {
					flush();
					out.push({ kind: 'tag', name: func[1], attr: func[2], children: [] });
					i += func[0].length;
					continue;
				}

				// Parameter: {0} or {name}
				const param = PARAM_TOKEN.exec(input.slice(i));
				if (param) {
					flush();
					out.push({ kind: 'param', ref: param[1] });
					i += param[0].length;
					continue;
				}

				// A lone "{" that starts nothing — treat as literal text
				text += char;
				i++;
				continue;
			}

			text += char;
			i++;
		}

		flush();
		return out;
	}

	function readName(): string {
		let name = '';
		while (i < input.length && NAME_CHAR.test(input[i])) {
			name += input[i];
			i++;
		}
		return name;
	}

	function readUntil(stop: string): string {
		let value = '';
		while (i < input.length && input[i] !== stop) {
			value += input[i];
			i++;
		}
		return value;
	}

	return parseSegments(false);
}

/** Quick check used by `<T as="auto">` to decide whether the snippet path is worth taking. */
export function hasRichTextMarkup(input: string): boolean {
	return input.includes('{');
}

/** Collect every tag name used in a segment tree (recursively). */
export function collectTagNames(segments: Segment[], into = new Set<string>()): Set<string> {
	for (const segment of segments) {
		if (segment.kind === 'tag') {
			into.add(segment.name);
			collectTagNames(segment.children, into);
		}
	}
	return into;
}
