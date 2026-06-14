import type { FormatPool } from './format';
import type { PluralForms } from './types';

/**
 * Select the right plural form for `count` using `Intl.PluralRules` for the locale.
 *
 * Resolution order: an exact `'=N'` override → the CLDR category (`one`/`few`/`many`/…) →
 * the required `other`. So Czech `t('cart.items', { count })` picks `one` for 1, `few` for 2–4,
 * `many` for fractions, and `other` for 0 and 5+ — with an optional `'=0'` for "no items".
 */
export function selectPlural(
	forms: PluralForms,
	locale: string,
	count: number | undefined,
	fmt: FormatPool
): string {
	if (count === undefined) return forms.other;

	const exact = forms[`=${count}` as `=${number}`];
	if (typeof exact === 'string') return exact;

	const category = fmt.pluralRules(locale).select(count);
	return forms[category] ?? forms.other;
}
