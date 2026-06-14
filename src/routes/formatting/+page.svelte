<script lang="ts">
	import { getTranslations, T } from 'svelte-translations';

	const i18n = getTranslations();
	// A fixed date keeps SSR and client output identical (no hydration mismatch).
	const date = new Date('2026-06-14T10:30:00Z');
	const currency = $derived(i18n.locale === 'cs' ? 'CZK' : 'USD');
</script>

<h1><T key="formatting.title" /></h1>

<dl class="grid">
	<dt><T key="formatting.numberLabel" /></dt>
	<dd>{i18n.n(1234567.89)}</dd>

	<dt><T key="formatting.currencyLabel" /></dt>
	<dd>{i18n.n(1234.5, { style: 'currency', currency })}</dd>

	<dt><T key="formatting.dateLabel" /></dt>
	<dd>{i18n.d(date, { dateStyle: 'long' })}</dd>

	<dt><T key="formatting.relativeLabel" /></dt>
	<dd>{i18n.rt(-3, 'day')}</dd>
</dl>

<p class="inline">{i18n.t('formatting.inline', { total: 4299, when: -2 })}</p>
