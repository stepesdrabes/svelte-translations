<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { getTranslations, writeLocaleCookie } from 'svelte-translations';
	import { router } from '../demo/i18n/routing';

	const i18n = getTranslations();

	async function switchTo(locale: string) {
		writeLocaleCookie(locale); // persist for the next SSR request
		const canonical = router.deLocalizeHref(page.url.pathname);
		await goto(router.localizeHref(canonical, locale), { invalidateAll: true });
	}
</script>

<div class="lang" role="group" aria-label={i18n.t('common.language')}>
	{#each i18n.locales as locale (locale)}
		<button
			type="button"
			class:active={locale === i18n.locale}
			aria-current={locale === i18n.locale ? 'true' : undefined}
			onclick={() => switchTo(locale)}
		>
			{locale.toUpperCase()}
		</button>
	{/each}
</div>
