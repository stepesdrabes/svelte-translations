import { DEV } from '../core/env';
import type { Loader, LoaderContext, NamespaceContent } from '../core/types';

export interface HttpLoaderOptions {
	/** Base URL of the translation endpoint, e.g. `https://cdn.example.com/i18n`. */
	baseUrl: string;
	/** URL template. Default: `'{baseUrl}/{locale}/{namespace}.json'`. */
	template?: string;
	/** Static headers, or a function of the loader context. */
	headers?: Record<string, string> | ((ctx: LoaderContext) => Record<string, string>);
	/** Retry attempts on failure (exponential backoff). Default `2`. */
	retry?: number;
	/** Base backoff delay in ms. Default `200`. */
	retryDelayMs?: number;
	/** Parse the response. Default `res.json()`. Use `res.text()` for markdown. */
	parse?: (response: Response, ctx: LoaderContext) => Promise<NamespaceContent>;
	/** Cache successful responses in memory, keyed by resolved URL. Default `true`. */
	cache?: boolean;
}

/**
 * Fetch a namespace over HTTP. Crucially, it uses `ctx.fetch` — so on the server it gets
 * SvelteKit's `fetch` (relative URLs, response inlined into the hydration payload, credentials)
 * and on the client the browser's. Compose it freely alongside `importLoader` in one `loaders` array.
 */
export function httpLoader(options: HttpLoaderOptions): Loader {
	const template = options.template ?? '{baseUrl}/{locale}/{namespace}.json';
	const retries = options.retry ?? 2;
	const retryDelayMs = options.retryDelayMs ?? 200;
	const useCache = options.cache !== false;
	// Keyed by resolved URL. The translation data is immutable, so sharing this across requests
	// on the server is both safe and desirable (it avoids refetching).
	const cache = new Map<string, Promise<NamespaceContent>>();

	return (ctx) => {
		const url = template
			.replace('{baseUrl}', options.baseUrl.replace(/\/$/, ''))
			.replace('{locale}', encodeURIComponent(ctx.locale))
			.replace('{namespace}', encodeURIComponent(ctx.namespace));

		const cached = useCache ? cache.get(url) : undefined;
		if (cached) return cached;

		const promise = fetchWithRetry(url, ctx, options, retries, retryDelayMs);
		if (useCache) {
			cache.set(url, promise);
			promise.catch(() => cache.delete(url)); // never cache a failure
		}
		return promise;
	};
}

async function fetchWithRetry(
	url: string,
	ctx: LoaderContext,
	options: HttpLoaderOptions,
	retries: number,
	retryDelayMs: number
): Promise<NamespaceContent> {
	const headers = typeof options.headers === 'function' ? options.headers(ctx) : options.headers;
	let lastError: unknown;

	for (let attempt = 0; attempt <= retries; attempt++) {
		try {
			const response = await ctx.fetch(url, { headers });
			if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
			return options.parse ? await options.parse(response, ctx) : await response.json();
		} catch (error) {
			lastError = error;
			if (attempt < retries) await delay(retryDelayMs * 2 ** attempt);
		}
	}

	if (DEV) console.error(`[svelte-translations] httpLoader failed for ${url}`, lastError);
	throw lastError;
}

function delay(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
