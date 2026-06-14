<script lang="ts">
	import { getTranslations, T } from 'svelte-translations';

	const i18n = getTranslations();
	let count = $state(1);
</script>

<h1><T key="plurals.title" /></h1>
<p class="lead"><T key="plurals.lead" /></p>

<div class="counter">
	<button type="button" onclick={() => (count = Math.max(0, count - 1))}>
		{i18n.t('plurals.fewer')}
	</button>
	<strong class="count"><T key="plurals.items" params={{ count }} /></strong>
	<button type="button" onclick={() => (count += 1)}>{i18n.t('plurals.more')}</button>
</div>

<p class="note">count = {count}</p>
