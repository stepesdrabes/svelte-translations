<script lang="ts">
	import { setTranslationsContext, Translations } from 'svelte-translations';
	import { config } from '../demo/i18n/config';
	import { router } from '../demo/i18n/routing';
	import LocaleSwitcher from './LocaleSwitcher.svelte';
	import '../app.css';

	let { data, children } = $props();

	// Built once per request on the server (no module-level singleton → SSR-safe), then kept in
	// sync on client navigation via hydrate(). Reading the initial `data` here is intentional.
	// svelte-ignore state_referenced_locally
	const i18n = setTranslationsContext(new Translations(config, data));
	$effect(() => {
		i18n.hydrate(data);
	});

	const navItems = [
		{ path: '/', key: 'common.nav.home' },
		{ path: '/plurals', key: 'common.nav.plurals' },
		{ path: '/formatting', key: 'common.nav.formatting' },
		{ path: '/richtext', key: 'common.nav.richtext' },
		{ path: '/markdown', key: 'common.nav.markdown' },
		{ path: '/about', key: 'common.nav.about' }
	] as const;
</script>

<div class="app">
	<header>
		<a class="brand" href={router.localizeHref('/', i18n.locale)}>{i18n.t('common.appName')}</a>
		<nav>
			{#each navItems as item (item.path)}
				<a href={router.localizeHref(item.path, i18n.locale)}>{i18n.t(item.key)}</a>
			{/each}
		</nav>
		<LocaleSwitcher />
	</header>

	<main>
		{@render children()}
	</main>

	<footer class="site-footer">{i18n.t('common.tagline')}</footer>
</div>
