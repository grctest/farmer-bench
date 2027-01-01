/**
 * Loads the shipped weed-control ladder (weeder / hoe / herbicide economics).
 * Purpose: `scout_field` prices the weed ladder from the catalog bundle rather
 * than a private fallback, so the published row and the booking charge read the
 * same source. Owner: catalog. Sync: `engine/application-constraints.ts`
 * `WEED_LADDER_CATALOG_ROW` is the engine fallback for the same values.
 */
import {
  WEED_LADDER_CATALOG_ROW,
  type WeedLadderCatalogRow,
} from '../engine/application-constraints.ts';

export type { WeedLadderCatalogRow } from '../engine/application-constraints.ts';

/** Returns the shipped weed-ladder catalog row. */
export function loadWeedLadderCatalog(): WeedLadderCatalogRow {
  return WEED_LADDER_CATALOG_ROW;
}
