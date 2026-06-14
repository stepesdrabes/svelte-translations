import { getContext, hasContext, setContext } from 'svelte';
import type { Translations } from './Translations.svelte';

// A Symbol key cannot collide with other context keys (unlike the old stringly-typed 'translations').
const KEY = Symbol('svelte-translations');

/** Provide a `Translations` instance to the component tree. Call this once in your root layout. */
export function setTranslationsContext(instance: Translations): Translations {
	return setContext(KEY, instance);
}

/** Whether a `Translations` instance is available in the current component tree. */
export function hasTranslations(): boolean {
	return hasContext(KEY);
}

/** Read the `Translations` instance from context. Throws if none was provided. */
export function getTranslations(): Translations {
	if (!hasContext(KEY)) {
		throw new Error(
			'[svelte-translations] No translations context found. Construct a `Translations` instance in ' +
				'your root +layout.svelte and call `setTranslationsContext(instance)` before rendering <T> ' +
				'or calling getTranslations().'
		);
	}
	return getContext<Translations>(KEY);
}
