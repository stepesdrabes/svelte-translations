<script lang="ts">
	import { getTranslations, T } from 'svelte-translations';

	const i18n = getTranslations();
</script>

<h1><T key="home.title" /></h1>
<p class="lead">{i18n.t('home.greeting', { name: 'Sam' })}</p>
<p><T key="home.intro" /></p>
<p class="note"><T key="home.ssrNote" /></p>
