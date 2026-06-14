// Public API — `svelte-translations`

// Runtime
export { Translations } from './core/Translations.svelte';
export { getTranslations, setTranslationsContext, hasTranslations } from './core/context';

// Components
export { default as T } from './components/T.svelte';

// Loaders
export { importLoader } from './loaders/importLoader';
export { httpLoader, type HttpLoaderOptions } from './loaders/httpLoader';
export { globLoaders, type GlobLoadersOptions } from './loaders/globLoaders';

// Universal message loading (runs on server for SSR and on client for navigation)
export { loadMessages } from './kit/loadMessages';

// Cookie helpers (safe on the client)
export { LOCALE_COOKIE, writeLocaleCookie, parseLocaleCookie } from './kit/cookie';

// Types
export type {
	TranslationsConfig,
	TranslationsSnapshot,
	LoaderEntry,
	Loader,
	LoaderContext,
	LoaderFetch,
	MessageTree,
	MessageRecord,
	MessageLeaf,
	NamespaceContent,
	PluralForms,
	TParams,
	NamedParams,
	ParamValue,
	ParamPrimitive,
	RenderTransformer,
	RenderContext,
	MarkdownRenderer,
	MissingKeyHandler,
	MissingKeyInfo,
	TagSnippet,
	TagRegistry,
	TagAttrs,
	TProps,
	TranslationKey,
	ParamsFor,
	Register,
	TFunction
} from './core/types';
