import { expect, test } from '@playwright/test';

test('SSR renders English on first paint with <html lang="en">', async ({ page }) => {
	const response = await page.goto('/');
	const html = await response!.text();
	// Correct locale is in the very first byte — no client-side flash.
	expect(html).toContain('lang="en"');
	expect(html).toContain('Welcome');
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Welcome');
});

test('switching to Czech updates content, URL and persists via cookie', async ({ page }) => {
	await page.goto('/');
	await page.waitForLoadState('networkidle'); // ensure the client has hydrated before clicking
	await page.getByRole('button', { name: 'CS' }).click();

	await expect(page).toHaveURL(/\/cs$/);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Vítejte');

	// Reload: the cookie + URL keep Czech, rendered server-side.
	await page.reload();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Vítejte');
});

test('Czech plurals pick the right form as the count changes', async ({ page }) => {
	await page.goto('/cs/plurals');
	await page.waitForLoadState('networkidle'); // ensure the client has hydrated before clicking
	await expect(page.locator('.count')).toContainText('1 položka'); // one
	await page.getByRole('button', { name: 'Více' }).click();
	await expect(page.locator('.count')).toContainText('2 položky'); // few
});

test('localized routing serves the about page at /cs/o-nas', async ({ page }) => {
	await page.goto('/cs/o-nas');
	await expect(page.getByRole('heading', { level: 1 })).toContainText('O knihovně');
});
