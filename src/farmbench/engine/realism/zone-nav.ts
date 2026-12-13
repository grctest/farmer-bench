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
import type { CropStand } from '../phenology.ts';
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
    readonly id: string;
    readonly acres: number;
    readonly cropStand?: CropStand;
  }[];
  const zoneStands = zones.filter(
    (zone) => zone.cropStand !== undefined && zone.cropStand.stage !== 'failed',
  );
  if (zoneStands.length === 0) {
    return null;
  }
  const quality = state.gridQuality?.fields[field.id];
  const fieldValuation = field.cropStand?.valuation;
  let growing = 0;
  let perennial = 0;
  for (const zone of zoneStands) {
    const zoneStand = zone.cropStand as CropStand;
    // Zone plantings always attach terms now; older tool-planted stands can
    // borrow the compatible field stand's terms instead of marking at zero.
    const valuation =
      zoneStand.valuation ??
      (fieldValuation !== undefined &&
      field.cropStand?.cropId === zoneStand.cropId
        ? fieldValuation
        : undefined);
    if (valuation === undefined) continue;
    const priced: CropStand = { ...zoneStand, valuation };
    const zoneQuality = quality?.qDayByZone[zone.id] ?? quality?.qDay;
    const factor =
      zoneQuality === undefined || !Number.isFinite(zoneQuality)
        ? 1
        : Math.max(0, Math.min(1, zoneQuality));
    if (valuation.kind === 'perennial') {
      const value = perennialStandValueCents(
        priced,
        zone.acres,
        state.clock.yearIndex,
      );
      perennial += Math.round(value * factor);
    } else {
      growing += Math.round(growingCropValueCents(priced, zone.acres) * factor);
    }
  }
  // Each zone stand's yieldPotentialPerAcre already embeds its zone's
  // yieldPotentialPct at planting (plantZone), so the acres-weighted zone
  // roll-up factor must never be applied again here: one authority, one count.
  return { growing, perennial };
}
