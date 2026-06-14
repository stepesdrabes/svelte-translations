<script lang="ts">
	import { getTranslations } from '../core/context';
	import { DEV } from '../core/env';
	import { collectTagNames, hasRichTextMarkup, parseRichText, type Segment } from '../core/parser';
	import type { TagRegistry, TProps } from '../core/types';
	import RichText from './RichText.svelte';

	let {
		key,
		params,
		md = false,
		as = 'auto',
		providedValue,
		tags: localTags,
		...rest
	}: TProps & { [snippet: string]: unknown } = $props();

	const i18n = getTranslations();

	// Inline `{#snippet name()}` children (and snippet props) are treated as per-instance tags.
	const inlineTags = $derived(
		Object.fromEntries(
			Object.entries(rest).filter(
				([name, value]) => name !== 'children' && typeof value === 'function'
			)
		) as TagRegistry
	);
	const tags = $derived({ ...(i18n.config.tags ?? {}), ...(localTags ?? {}), ...inlineTags });

	// The un-interpolated, plural-selected source string. Reactive to locale via i18n.template.
	const source = $derived.by(() => {
		if (providedValue !== undefined) return providedValue;
		if (key === undefined) {
			throw new Error('[svelte-translations] <T> requires either `key` or `providedValue`.');
		}
		return i18n.template(key, params);
	});

	const mode = $derived.by(() => {
		if (md) return 'md';
		if (as !== 'auto') return as;
		return Object.keys(tags).length > 0 && hasRichTextMarkup(source) ? 'snippet' : 'html';
	});

	const segments = $derived<Segment[]>(mode === 'snippet' ? parseRichText(source) : []);

	// Dev-only aid: warn about tags used in the string that have no registered snippet.
	$effect(() => {
		if (!DEV || mode !== 'snippet') return;
		for (const name of collectTagNames(segments)) {
			if (name in tags) continue;
			i18n.config.onUnknownTag?.(name, { locale: i18n.locale, key: key ?? '' });
			console.warn(`[svelte-translations] <T> has no snippet registered for tag '{[${name}]}'.`);
		}
	});
</script>

{#if mode === 'md'}
	<!-- Markdown is author-controlled; rendering its HTML is intentional. -->
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html providedValue !== undefined ? i18n.markdown(providedValue, key) : i18n.md(key!)}
{:else if mode === 'snippet'}
	<RichText {segments} {params} {tags} />
{:else if mode === 'html'}
	<!-- The renderTransformer output is author-controlled; rendering its HTML is intentional. -->
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html i18n.transform(i18n.interpolate(source, params), key)}
{:else}
	{i18n.interpolate(source, params)}
{/if}
