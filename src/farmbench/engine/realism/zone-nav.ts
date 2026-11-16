/** Realism spatial crop truth: per-zone stands value the growing book.
 *
 * Purpose: zone stands are the finer truth when present — summed per zone
 * with no double count against the field stand. Standard fields without
 * zones never reach this module's non-null path, which is what keeps
 * `standard` NAV bit-identical with the realism code present or absent.
 * Owner: engine/realism/. Sync: scoring.ts cropAssetValues delegates here
 * first and falls back to field stands on null; change the branch contract
 * only with a legacy-identical standard test.
 */
import {
  growingCropValueCents,
  perennialStandValueCents,
} from '../crop-valuation.ts';
import type { FarmState } from '../state/types.ts';

// @lat: [[engine-support#Engine support utilities#Zones and spatial readers]]
/** Values the zone-stand slice of one field, or null when it has no zone stands. */
export function zoneCropValues(
  state: FarmState,
  field: FarmState['fields'][number],
): { readonly growing: number; readonly perennial: number } | null {
  // Zone stands are the finer truth when present (no double count with the
  // field stand; standard fields without zones are legacy).
  const zones = (field.zones ?? []) as readonly {
    readonly acres: number;
    readonly cropStand?: {
      readonly stage: string;
      readonly valuation?: { readonly kind: string };
    };
  }[];
  const zoneStands = zones.filter(
    (zone) =>
      zone.cropStand !== undefined &&
      zone.cropStand.stage !== 'failed' &&
      zone.cropStand.valuation !== undefined,
  );
  if (zoneStands.length === 0) {
    return null;
  }
  let growing = 0;
  let perennial = 0;
  for (const zone of zoneStands) {
    const zoneStand = zone.cropStand as Parameters<
      typeof growingCropValueCents
    >[0];
    if (zoneStand.valuation?.kind === 'perennial') {
      perennial += perennialStandValueCents(
        zoneStand,
        zone.acres,
        state.clock.yearIndex,
      );
    } else {
      growing += growingCropValueCents(zoneStand, zone.acres);
    }
  }
  return { growing, perennial };
}
