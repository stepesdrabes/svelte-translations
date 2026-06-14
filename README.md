# svelte-translations

Type-safe i18n for **Svelte 5** and **SvelteKit** — built on runes, safe under SSR, with
pluralization, `Intl` formatting, a rich-text system that renders real Svelte components, optional
markdown, optional locale-prefixed routing, and a CLI that generates types for your keys.

```svelte
<script lang="ts">
	import { getTranslations, T } from 'svelte-translations';
	const { t, n } = getTranslations();
</script>

<h1><T key="home.title" /></h1>
<p>{t('cart.summary', { count: 3 })}</p>
<p>{n(1299, { style: 'currency', currency: 'USD' })}</p>
```

---

## Why another i18n library?

- **SSR-safe by design.** The runtime lives in a per-request instance held in Svelte context — never
  a module-level singleton — so concurrent requests with different locales can't leak into each other.
  The correct language is in the very first byte of HTML; there's no flash of the wrong locale.
- **Svelte 5 runes, not stores.** State is `$state`; reading `locale` or calling `t()` in your markup
  re-renders automatically. No `$`-prefixed store subscriptions.
- **Rich text without `{@html}`.** Inline markup like `{[link=/about]click here]}` renders a real
  SvelteKit `<a>` (client-side routing, escaped attributes) via Svelte snippets — not an HTML string.
  The classic string transformer is still there when you want it.
- **Batteries included.** Plurals (`Intl.PluralRules`), number/date/relative-time formatting (`Intl`),
  named + positional interpolation, fallback-locale chains, lazy loading, and type-safe keys.
- **Tiny core.** One small runtime dependency (`esm-env`); everything else (`marked`, SvelteKit) is an
  optional peer.

## Installation

```bash
npm install svelte-translations
# optional, only if you use markdown:
npm install marked
```

Requires `svelte@^5`. SvelteKit (`@sveltejs/kit@^2`) is an optional peer used by the server helpers
and routing.

---

## Quick start (SvelteKit, SSR)

### 1. Define your config

Put your translation files under a folder, one namespace per file, and let `globLoaders` build the
loader list from `import.meta.glob` (no hand-maintained list):

```
src/lib/i18n/
  messages/
    en/common.json   en/home.json   en/privacy.md
    cs/common.json   cs/home.json   cs/privacy.md
  config.ts
```

```ts
// src/lib/i18n/config.ts
import { globLoaders, type TranslationsConfig } from 'svelte-translations';

const json = globLoaders(import.meta.glob('./messages/**/*.json', { import: 'default' }), {
	base: 'messages'
});
const md = globLoaders(
	import.meta.glob('./messages/**/*.md', { query: '?raw', import: 'default' }),
	{
		base: 'messages'
	}
);

export const config: TranslationsConfig = {
	defaultLocale: 'en',
	loaders: [...json, ...md],
	fallbackLocales: { cs: ['en'] }
};
```

### 2. Detect the locale on the server

```ts
// src/hooks.server.ts
import type { Handle } from '@sveltejs/kit';
import { resolveLocale } from 'svelte-translations/server';
import { config } from '$lib/i18n/config';

const available = [...new Set(config.loaders.map((l) => l.locale))];

export const handle: Handle = async ({ event, resolve }) => {
	const locale = resolveLocale(event, { available, defaultLocale: config.defaultLocale });
	event.locals.locale = locale;
	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%lang%', locale)
	});
};
```

```html
<!-- src/app.html -->
<html lang="%lang%"></html>
```

```ts
// src/app.d.ts
declare global {
	namespace App {
		interface Locals {
			locale: string;
		}
	}
}
export {};
```

### 3. Load messages and provide the instance

```ts
// src/routes/+layout.server.ts
import type { LayoutServerLoad } from './$types';
export const load: LayoutServerLoad = ({ locals }) => ({ locale: locals.locale });
```

```ts
// src/routes/+layout.ts — universal: runs on the server for SSR and on the client for navigation
import { loadMessages } from 'svelte-translations';
import { config } from '$lib/i18n/config';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ data, fetch }) => ({
	locale: data.locale,
	messages: await loadMessages(config, data.locale, fetch)
});
```

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
	import { setTranslationsContext, Translations } from 'svelte-translations';
	import { config } from '$lib/i18n/config';

	let { data, children } = $props();

	// Constructed once per request on the server (SSR-safe), kept in sync on client navigation.
	const i18n = setTranslationsContext(new Translations(config, data));
	$effect(() => i18n.hydrate(data));
</script>

{@render children()}
```

### 4. Use it anywhere

```svelte
<script lang="ts">
	import { getTranslations, T } from 'svelte-translations';
	const { t } = getTranslations();
</script>

<h1><T key="home.title" /></h1>
<button>{t('common.save')}</button>
```

That's the whole SSR story: the server renders the right language immediately, the client hydrates the
same data without re-fetching, and switching locale later just re-runs the universal `load`.

---

## Messages

Translation files are nested JSON. The first dotted segment of a key is the **namespace** (the file
name); the rest walks the object.

```jsonc
// messages/en/common.json
{
	"save": "Save",
	"nav": { "home": "Home", "about": "About" }
}
```

```svelte
<T key="common.nav.home" /> <!-- "Home" -->
```

A namespace can also be a **plain string** — typically a markdown document loaded with `?raw`.

## Interpolation

Both positional and named placeholders work, plus inline `Intl` formatting:

```jsonc
{
	"greeting": "Hi {name}",
	"slots": "{0} of {1}",
	"price": "That's {amount, number, currency:EUR}",
	"when": "Updated {ago, relative, hour}",
	"day": "Born {date, date, long}"
}
```

```ts
t('x.greeting', { name: 'Jana' }); // positional: t('x.slots', [2, 5])
t('x.price', { amount: 9.9 }); // "That's €9.90"
```

Supported typed tokens: `{v, number}`, `{v, number, currency:CZK}`, `{v, number, percent}`,
`{v, number, integer}`, `{v, date, short|medium|long|full}`, `{v, time, short|…}`,
`{v, relative, day|hour|…}`.

## Pluralization

A message can be an object of CLDR plural categories, selected from `count` via `Intl.PluralRules`.
Use `=N` for exact overrides. This handles languages like Czech (one / few / many / other) correctly:

```jsonc
// messages/cs/cart.json
{
	"items": {
		"=0": "Žádné položky",
		"one": "{count} položka",
		"few": "{count} položky",
		"many": "{count} položky",
		"other": "{count} položek"
	}
}
```

```svelte
<T key="cart.items" params={{ count }} /> <!-- 1 → "1 položka", 5 → "5 položek" -->
```

## Formatting helpers

```ts
const { n, d, rt } = getTranslations();
n(1234.56); // locale-aware number
n(19.99, { style: 'currency', currency: 'USD' });
d(new Date(), { dateStyle: 'long' });
rt(-3, 'day'); // "3 days ago"
```

Formatter instances are cached per `(locale, options)`.

## Fallback locales

Lookups walk a chain: the requested locale → its base (`cs-CZ → cs`) → any `fallbackLocales` you
configure → the default locale. Fallback is **per key**, so a partially translated locale falls back
key-by-key rather than all-or-nothing. A still-missing key returns the key itself by default
(configurable with `missingKey: 'warn' | 'throw' | (info) => string`).

---

## Rich text: the `<T>` component

`<T>` is the main way to render translations. It picks a rendering strategy automatically:

| `as`        | behavior                                                               |
| ----------- | ---------------------------------------------------------------------- |
| `'auto'`    | default — snippet path if tags are registered & present, else `'html'` |
| `'snippet'` | parse `{[tag]…}` markup and render registered Svelte snippets (safe)   |
| `'html'`    | run `renderTransformer` and render the result with `{@html}`           |
| `'text'`    | plain text, no markup                                                  |

Add `md` to render a markdown namespace. Use `providedValue` to render a literal instead of a key.

### Tags → Svelte snippets (recommended)

Register tag snippets once; `<T>` renders them inline — real components, no `{@html}`:

```svelte
<!-- src/lib/i18n/tags.svelte -->
<script module lang="ts">
	import type { Snippet } from 'svelte';
	import type { TagAttrs } from 'svelte-translations';
	export { bold, link };
</script>

{#snippet bold(children: Snippet | undefined)}<strong>{@render children?.()}</strong>{/snippet}
{#snippet link(children: Snippet | undefined, attrs: TagAttrs)}<a href={attrs.href}
		>{@render children?.()}</a
	>{/snippet}
```

```ts
// config.ts
import { bold, link } from './tags.svelte';
export const config = { /* … */, tags: { bold, link } };
```

```jsonc
{ "welcome": "Welcome to {[bold]our app}! {[link={0}]Log in}." }
```

```svelte
<T key="auth.welcome" params={['/login']} />
```

The `{0}` inside the link's attribute resolves to `/login` and is passed to your `link` snippet as
`attrs.href` — properly escaped, and a real client-side-routed `<a>`. Tags nest correctly, and you can
also pass one-off snippets per instance:

```svelte
<T key="auth.welcome">
	{#snippet link(children, attrs)}<MyButton href={attrs.href}>{@render children()}</MyButton
		>{/snippet}
</T>
```

### The legacy string transformer

If you prefer the original "regex → HTML string" approach, set a `renderTransformer` and use
`as="html"` (or simply don't register tags):

```ts
export const config = {
	// …
	renderTransformer: (value) =>
		value.replace(/\{\[bold](.+?)}/gs, '<strong>$1</strong>').replace(/\n/g, '<br>')
};
```

The snippet system is a strict superset of this — same `{[tag]…}` syntax — but safer (no `{@html}`),
and it fixes nested-tag rendering. Migrate at your own pace.

## Markdown (opt-in)

Markdown keeps `marked` out of the core. Install `marked`, then configure a renderer:

```ts
import { createMarkedRenderer } from 'svelte-translations/markdown';
export const config = { /* … */, markdown: createMarkedRenderer() };
```

```svelte
<T key="legal.privacy" md />
```

The bundled renderer also supports the `:::group … :::` block and `---spacing-<size>` directive. You
can pass any `(raw) => string` function instead.

## Loaders

Loaders are lazy and run per namespace. Compose them freely:

```ts
import { importLoader, httpLoader, globLoaders } from 'svelte-translations';

const loaders = [
	{ locale: 'en', namespace: 'home', load: importLoader(() => import('./en/home.json')) },
	{ locale: 'en', namespace: 'cms', load: httpLoader({ baseUrl: 'https://cdn.example.com/i18n' }) }
];
```

`httpLoader` uses the SvelteKit `fetch` passed through `loadMessages`, so on the server it follows
SvelteKit's fetch semantics (relative URLs, response inlined into the hydration payload). It supports a
URL `template`, `headers`, `retry`, and `parse` (use `res.text()` for markdown).

---

## Type-safe keys

Generate a declaration file from your messages so `t()` and `<T key>` autocomplete and reject typos.

Create a config:

```js
// svelte-translations.config.js
export default {
	dir: 'src/lib/i18n/messages',
	sourceLocale: 'en',
	outFile: 'src/lib/i18n/$types.d.ts'
};
```

Then run the CLI (or wire up the Vite plugin):

```bash
npx svelte-translations generate          # write the types
npx svelte-translations generate --watch  # regenerate on change
npx svelte-translations generate --check  # CI: fail if out of date
```

```ts
// vite.config.ts — regenerate automatically on dev/build
import { svelteTranslations } from 'svelte-translations/vite';
export default defineConfig({ plugins: [svelteTranslations(), sveltekit()] });
```

The generator detects parameters too: positional → tuple, named → object, plural → `{ count }`. It's
entirely optional — without the generated file, keys are plain `string`.

## Localized routing (optional)

Serve `/about` and `/cs/o-nas` from one route tree using SvelteKit's `reroute` hook:

```ts
// src/lib/i18n/routing.ts
import { defineRouting } from 'svelte-translations/routing';

export const router = defineRouting({
	locales: ['en', 'cs'],
	defaultLocale: 'en',
	prefixDefault: false, // English unprefixed; others prefixed
	pathnames: { '/about': { cs: '/o-nas' } }
});
```

```ts
// src/hooks.ts
import { router } from '$lib/i18n/routing';
export const reroute = router.reroute;
```

Build links with `router.localizeHref('/about', 'cs')` → `/cs/o-nas`, and recover the canonical path
with `router.deLocalizeHref(...)`. When routing is on, resolve the URL prefix first in your hooks so it
takes priority over the cookie/header.

> **Vercel note:** SvelteKit's `reroute` returns 404 for rerouted paths when the app is split into
> multiple serverless functions (`adapter-vercel` with `split: true`, or auto-splitting on large apps).
> Deploy as a single function when using localized routing on Vercel. This is an upstream limitation.

---

## API at a glance

- `new Translations(config, snapshot?)` — the runtime. Reactive: `locale`, `locales`, `loading`,
  `messages`. Methods: `t`, `tRaw`, `md`, `n`, `d`, `rt`, `setLocale`, `loadLocale`, `hydrate`, and the
  lower-level `template` / `interpolate` / `transform` / `markdown`.
- `getTranslations()` / `setTranslationsContext(i)` / `hasTranslations()` — context access.
- `<T>` — `key`, `params`, `md`, `as`, `providedValue`, `tags`, inline tag snippets.
- `importLoader`, `httpLoader`, `globLoaders` — loaders.
- `loadMessages`, `writeLocaleCookie`, `LOCALE_COOKIE` — universal helpers.
- `svelte-translations/server` — `resolveLocale`, `loadMessages`, cookie helpers.
- `svelte-translations/routing` — `defineRouting`.
- `svelte-translations/markdown` — `createMarkedRenderer`, `markedRenderer`.
- `svelte-translations/vite` — `svelteTranslations()` plugin.

## Example app

A full Czech + English SvelteKit demo lives in [`src/routes`](./src/routes) with its messages and
config in [`src/demo/i18n`](./src/demo/i18n). It exercises SSR (no flash), plurals, `Intl` formatting,
the tag→snippet rich text, markdown, a cookie-persisting locale switcher, and localized routing. Run it
with `pnpm dev`.

## License

MIT
