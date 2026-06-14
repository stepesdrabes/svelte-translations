import type { LoaderEntry, NamespaceContent } from '../core/types';
import { importLoader } from './importLoader';

// Loose by design: matches the type Vite's `import.meta.glob(...)` produces.
type GlobImporter = () => Promise<{ default: NamespaceContent } | NamespaceContent>;
type GlobRecord = Record<string, () => Promise<unknown>>;

export interface GlobLoadersOptions {
	/**
	 * The base directory as it appears in the glob keys, e.g. `'./messages'` for files at
	 * `./messages/<locale>/<namespace>.json`. Everything up to and including it is stripped; the
	 * next segment is the locale and the rest (minus extension, `/` → `.`) is the namespace.
	 */
	base: string;
}

/**
 * Turn a Vite `import.meta.glob` record into `LoaderEntry[]` — so you never hand-maintain a long
 * loaders list. Each matched file becomes one lazily-loaded namespace. Pass the glob of your
 * message files (e.g. `import.meta.glob('./messages/**')`) and the `base` directory; see the
 * README for the full pattern.
 */
export function globLoaders(modules: GlobRecord, options: GlobLoadersOptions): LoaderEntry[] {
	const prefix = options.base.replace(/\/$/, '') + '/';
	const entries: LoaderEntry[] = [];

	for (const [path, importer] of Object.entries(modules)) {
		const index = path.indexOf(prefix);
		if (index === -1) continue;
		const [locale, ...namespaceParts] = path.slice(index + prefix.length).split('/');
		if (!locale || namespaceParts.length === 0) continue;
		const namespace = namespaceParts
			.join('/')
			.replace(/\.(json|md)$/, '')
			.replace(/\//g, '.');
		entries.push({ locale, namespace, load: importLoader(importer as GlobImporter) });
	}

	return entries;
}
