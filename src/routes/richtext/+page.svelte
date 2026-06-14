<script lang="ts">
	import { getTranslations, T } from 'svelte-translations';
	import { router } from '../../demo/i18n/routing';

	const i18n = getTranslations();
	const aboutHref = $derived(router.localizeHref('/about', i18n.locale));
</script>

<h1><T key="richtext.title" /></h1>
<p class="lead"><T key="richtext.lead" /></p>

<!-- Snippet path: {[bold]…} and {[link={0}]…} render as real components; the link uses routing. -->
<p><T key="richtext.welcome" params={[aboutHref]} /></p>

<!-- Legacy path: the configured renderTransformer turns the markup into HTML via {@html}. -->
<p><T key="richtext.legacyNote" as="html" /></p>

<footer class="copyright"><T key="richtext.footer" /></footer>
