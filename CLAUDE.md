# CLAUDE.md — working on `svelte-translations`

Guidance for AI agents extending or maintaining this library. Read this before changing code.

## What this is

An i18n library for **Svelte 5 + SvelteKit**. The library is `src/lib` (published via
`@sveltejs/package`); `src/routes` + `src/demo` are a Czech/English example app (not published).
`translations/` and `usage/` at the repo root are **reference material** copied from the original
project — gitignored, never committed, safe to ignore.

## The one non-negotiable invariant: SSR safety

**Never create a `Translations` instance (or any request-specific mutable state) at module scope.**
The original code this replaced did `export const t = new Translations(config).t` at the top of a
module — a singleton shared across every server request, which corrupts concurrent requests with
different locales. The whole architecture exists to avoid that:

- `Translations` holds the only reactive state (`#locale`, `#messages`, `#loading` as `$state`).
- It is instantiated **once per request** inside `+layout.svelte` (which re-runs per request on the
  server) and shared via Svelte context.
- `load` functions only ever produce a plain, serializable `TranslationsSnapshot` (`{ locale,
messages }`) — never the class instance (it isn't serializable).

If you add state, put it on the instance, not in a module. If you add a module-level cache, it must be
**immutable / request-independent** (e.g. the `httpLoader` URL cache holds immutable translation JSON).

## Architecture map (`src/lib`)

```
core/
  Translations.svelte.ts  Runtime class. MUST be .svelte.ts (only there are $state runes compiled).
  context.ts              get/set/hasTranslations (Symbol context key).
  types.ts                All public types + the typed-key contract (Register/TranslationKey/ParamsFor).
  resolve.ts              buildFallbackChain + resolvePath (per-key fallback) + resolveNamespaceString.
  interpolate.ts          {0}/{name}/{v, number, …} substitution. Runs BEFORE the render transform.
  plural.ts               selectPlural via Intl.PluralRules (+ "=N" overrides).
  format.ts               FormatPool — per-instance Intl.* cache.
  parser.ts               parseRichText → Segment AST (recursive descent); collectTagNames.
  params.ts               resolveParam / resolveAttr / toNamedParams.
  env.ts                  re-exports DEV from esm-env.
components/
  T.svelte                The unified <T>. Chooses mode: md | snippet | html | text.
  RichText.svelte         Recursive Segment renderer using {@render} (no {@html}).
loaders/                  importLoader, httpLoader (ctx.fetch), globLoaders (import.meta.glob → entries).
kit/                      locale.ts (resolveLocale), loadMessages.ts, cookie.ts.
routing/                  defineRouting → reroute/localizeHref/deLocalizeHref/extractLocale.
markdown/                 createMarkedRenderer (the ONLY file importing `marked`).
cli/                      bin.ts, generate.ts, detect-params.ts, config.ts (typed-key codegen).
vite/                     svelteTranslations() — thin plugin wrapping cli/generate.
index.ts                  Main barrel.  server.ts → "svelte-translations/server".
```

## The translation pipeline (get this order right)

`t(key, params)` = `transform( interpolate( template(key, params) ), key )`:

1. **template** — `resolvePath` walks the fallback chain; if the leaf is a `PluralForms` object,
   `selectPlural` picks the form from `params.count`. Returns the raw string, **params not yet
   substituted**.
2. **interpolate** — substitutes `{0}`/`{name}` and formats `{v, number, …}` tokens.
3. **transform** — applies the user's `renderTransformer` (identity by default).

**Interpolation must come before the transform**, and the interpolation regex must NOT match `{[tag]…}`
or `{copyrightYear[2024]}` — otherwise nesting like `{[primary]{0}}` or `{[link={0}]…}` breaks. There
are tests pinning this; don't reorder.

`<T>` consumes these via mode:

- `md` → `i18n.md(key)` (resolve markdown namespace → `config.markdown`) → `{@html}`.
- `snippet` → `parseRichText(i18n.template(...))` → `RichText` renders params + tags. **Uses `template`
  (un-interpolated) so the parser sees `{0}`/`{[tag]}` markup.**
- `html` → `i18n.transform(i18n.interpolate(source))` → `{@html}`.
- `text` → `i18n.interpolate(source)` as plain text.

## Cross-module contracts

- **`<T>` ↔ runtime:** `T.svelte` calls `i18n.template`, `i18n.interpolate`, `i18n.transform`,
  `i18n.md`/`i18n.markdown`, and reads `i18n.config.tags` / `i18n.config.onUnknownTag` / `i18n.locale`.
  Keep these on the class.
- **Typed keys:** `core/types.ts` exports an open `interface Register {}` and derives
  `TranslationKey = Register['key'] | string`. The CLI emits `declare module 'svelte-translations'
{ interface Register { key: …; params: … } }`. With no augmentation, keys are `string` — the library
  must always work untyped.
- **Tag snippet contract:** `TagSnippet = Snippet<[children: Snippet | undefined, attrs: TagAttrs]>`.
  `attrs.value`/`attrs.href` carry the `{[tag=…]}` attribute (params already resolved).
- **Loader contract:** `Loader = (ctx: { locale, namespace, fetch }) => Promise<NamespaceContent>`.
  HTTP loaders must use `ctx.fetch` (SvelteKit's fetch on the server).
- **Markdown injection:** core never imports `marked`. `config.markdown` is a `(raw) => string` hook;
  `svelte-translations/markdown` provides one. If you need markdown in core, you're doing it wrong.

## Gotchas (each of these has bitten us)

- **`hydrate()` untracks its `#messages` read.** It reads then writes `#messages`, so inside the
  layout's `$effect(() => i18n.hydrate(data))` a tracked read would loop (`effect_update_depth_exceeded`)
  and crash all client reactivity. The `untrack(() => this.#messages)` is load-bearing — keep it.
- **Runtime `Map`s are intentional non-reactive caches** (`#loaders`, `#inFlight`, `FormatPool`). The
  `svelte/prefer-svelte-reactivity` lint rule is disabled for this reason; don't "fix" them to
  `SvelteMap`.
- **`RichText.svelte`'s `{#each}` is written whitespace-tight on purpose.** Whitespace between segment
  boundaries would inject stray spaces into inline translated text. Prettier may wrap long expressions
  inside `{…}` (fine), but don't add whitespace between `}{:else}`, `{/if}{/each}`, etc.
- **CLI files use explicit `.js` import extensions** (`./generate.js`) because the bin runs under raw
  Node ESM. Everything else uses extensionless imports (consumed through a bundler via the `svelte`
  export condition). Don't "normalize" one to the other.
- **Don't write the literal string `import.meta.env` anywhere** — `svelte-package` flags it even in
  comments. Use `DEV` from `core/env.ts` (which re-exports `esm-env`).
- **Generated `$types.d.ts` is excluded from Prettier and ESLint.** It's produced by `cli/generate.ts`
  with double-quoted keys; if Prettier reformats it, the drift check (`gen:check`) fails. Regenerate
  with `pnpm gen` (needs `pnpm package` first, since `gen` runs the built `dist/cli/bin.js`).
- **The demo's generated `$types.d.ts` augments the global `svelte-translations` module**, so the
  library's own unit tests (which use fixture keys) cast through a `LooseTranslations` type to call
  `t`/`tRaw`/`md` with arbitrary strings. If you add runtime tests, do the same.
- **`svelte.config.js` `kit.alias`** maps the package name (and subpaths, listed **most-specific
  first**) to `src/lib` so the demo imports `from 'svelte-translations'` authentically. Keep the order.
- **E2E clicks must wait for hydration** (`await page.waitForLoadState('networkidle')`) — an SSR button
  is clickable before Svelte attaches its handler.

## How to extend

- **New config option:** add to `TranslationsConfig` in `core/types.ts`, read it in the constructor of
  `Translations.svelte.ts`, document in README.
- **New loader:** add `loaders/<name>.ts` returning a `Loader`; export from `index.ts`.
- **New interpolation token type:** extend the `TOKEN` regex + `formatToken` in `interpolate.ts`; add a
  test in `interpolate.test.ts`.
- **New rich-text capability:** the parser is `parser.ts` (AST) and the renderer is `RichText.svelte`.
  Keep the `{[tag]…}` syntax a superset; add parser tests.
- **New subpath export:** add the folder under `src/lib`, add an `exports` entry in `package.json`
  (use `default`/`types`; only `.` needs the `svelte` condition since it ships components), and a
  `kit.alias` entry for the demo.
- **Typed-key params:** `cli/detect-params.ts` turns placeholders into TS types; `cli/generate.ts`
  walks the source-locale messages and emits the `Register` augmentation. Keep `detectParams` in sync
  with the interpolation/plural formats.

## Testing

- **Unit (`*.test.ts`, Vitest, jsdom):** pure units are tested directly. The runtime is tested by
  instantiating `new Translations(config, snapshot)` and calling methods — this works because the
  Vitest config (`vitest.config.ts`) includes the Svelte plugin, which compiles `Translations.svelte.ts`.
  You **cannot** use runes (`$state`/`$effect`) directly in a `.test.ts` (it isn't compiled as a rune
  module) — assert non-reactive behavior in unit tests and cover reactivity in e2e.
- **E2E (`e2e/*.test.ts`, Playwright):** runs against `vite dev`. Covers SSR first paint, locale switch
  - cookie persistence, plurals, and localized routing.
- **Drift:** `cli/generate.test.ts` and the `gen:check` script both fail if the committed demo
  `$types.d.ts` is stale.

## Commands

```bash
pnpm dev            # run the demo app
pnpm check          # svelte-check (type-check lib + demo, incl. typed keys)
pnpm lint           # prettier --check + eslint
pnpm format         # prettier --write
pnpm test           # vitest unit tests
pnpm test:e2e       # playwright (installs browser in CI)
pnpm package        # svelte-package → dist/ + publint
pnpm gen            # regenerate the demo's $types.d.ts (after pnpm package)
pnpm gen:check      # fail if $types.d.ts is out of date
```

CI (`.github/workflows/ci.yml`) runs lint → check → test → package → gen:check → e2e. Releases go
through changesets (`.github/workflows/release.yml`): add a changeset with `pnpm changeset`.

## Before you finish a change

Run `pnpm lint && pnpm check && pnpm test && pnpm package && pnpm gen:check`, and `pnpm test:e2e` if you
touched the runtime, `<T>`, SSR wiring, or routing. Do **not** add Co-Authored-By trailers to commits.
