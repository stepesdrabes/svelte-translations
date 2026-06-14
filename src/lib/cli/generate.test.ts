import { describe, expect, test } from 'vitest';
import { generate } from './generate';

// Integration: runs the real generator against the demo messages + svelte-translations.config.js
// and asserts the committed $types.d.ts is in sync (the same gate CI runs with `--check`).
describe('generate (integration)', () => {
	test('committed $types.d.ts is up to date', async () => {
		const result = await generate({ check: true });
		expect(result.changed).toBe(false);
		expect(result.keys).toBeGreaterThan(0);
	});
});
