import type { LayoutServerLoad } from './$types';

// Server-only: expose the locale resolved in hooks as serializable data.
export const load: LayoutServerLoad = ({ locals }) => ({ locale: locals.locale });
