// `esm-env` exposes build-time `DEV`/`BROWSER` flags that work across bundlers (and is already in
// every SvelteKit dependency tree), so we avoid Vite-only env globals here.
export { DEV } from 'esm-env';
