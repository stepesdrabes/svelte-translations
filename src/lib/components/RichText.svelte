<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolveAttr, resolveParam } from '../core/params';
	import type { Segment } from '../core/parser';
	import type { TagAttrs, TagRegistry, TParams } from '../core/types';
	import Self from './RichText.svelte';

	let {
		segments,
		params,
		tags
	}: {
		segments: Segment[];
		params: TParams | undefined;
		tags: TagRegistry;
	} = $props();

	function attrsFor(attr: string | undefined): TagAttrs {
		if (attr === undefined) return {};
		const value = resolveAttr(attr, params);
		return { value, href: value };
	}
</script>

<!--
	The {#each} below is intentionally written tight (no whitespace between block boundaries) so
	no stray spaces are injected between inline segments of a translated string.
-->
{#each segments as segment, index (index)}{#if segment.kind === 'text'}{segment.value}{:else if segment.kind === 'param'}{@const value =
			resolveParam(params, segment.ref)}{#if typeof value === 'function'}{@render (
				value as Snippet
			)()}{:else if value != null}{value}{:else}{`{${segment.ref}}`}{/if}{:else if segment.kind === 'tag'}{@const tag =
			tags[segment.name]}{#snippet childNodes()}<Self
				segments={segment.children}
				{params}
				{tags}
			/>{/snippet}{#if tag}{@render tag(
				childNodes,
				attrsFor(segment.attr)
			)}{:else}{@render childNodes()}{/if}{/if}{/each}
