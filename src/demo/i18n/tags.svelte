<script module lang="ts">
	import type { Snippet } from 'svelte';
	import type { TagAttrs } from 'svelte-translations';

	// Snippets declared in markup can be exported from `<script module>` as long as they don't
	// reference instance state — which makes them reusable as a global tag registry.
	export { bold, primary, link, copyrightYear };
</script>

{#snippet bold(children: Snippet | undefined)}<strong>{@render children?.()}</strong>{/snippet}

{#snippet primary(children: Snippet | undefined)}<span class="t-primary"
		>{@render children?.()}</span
	>{/snippet}

{#snippet link(children: Snippet | undefined, attrs: TagAttrs)}<a
		class="t-link"
		href={attrs.href}
		data-sveltekit-preload-data>{@render children?.()}</a
	>{/snippet}

{#snippet copyrightYear(_children: Snippet | undefined, attrs: TagAttrs)}{@const base = Number(
		attrs.value
	)}{@const now = new Date().getFullYear()}©{base === now ? now : `${base}–${now}`}{/snippet}
