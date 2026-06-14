import type { Reroute } from '@sveltejs/kit';
import { router } from './demo/i18n/routing';

// Map localized URLs (e.g. /cs/o-nas) onto the canonical route tree (/about).
export const reroute: Reroute = router.reroute;
