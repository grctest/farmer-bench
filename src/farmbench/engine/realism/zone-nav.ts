/** Realism spatial crop truth: per-zone stands value the growing book.
 *
 * Zone stands are the finer truth when present, summed per zone with no double
 * count against the field stand; standard fields without zones never reach the
 * non-null path, keeping `standard` NAV bit-identical with realism present or
 * absent. `scoring.ts` delegates here first, falling back to field stands on null.
 */
import {
  growingCropValueCents,
  perennialStandValueCents,
} from '../crop-valuation.ts';
import { isFlowerCropId } from '../flower-contract.ts';
import type { CropStand } from '../phenology.ts';
import type { FarmState } from '../state/types.ts';

// @lat: [[engine-support#Engine support utilities#Zones and spatial readers]]
/** Values the zone-stand slice of one field, or null when it has no zone stands. */
export function zoneGridQualityFactor(
  state: FarmState,
  fieldId: string,
  zoneId: string,
): number {
  const quality = state.gridQuality?.fields[fieldId];
  const zoneQuality = quality?.qDayByZone[zoneId] ?? quality?.qDay;
  return zoneQuality === undefined || !Number.isFinite(zoneQuality)
    ? 1
    : Math.max(0, Math.min(1, zoneQuality));
}

export function zoneCropValues(
  state: FarmState,
  field: FarmState['fields'][number],
): {
  readonly growing: number;
  readonly perennial: number;
  readonly flower: number;
} | null {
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
  const fieldValuation = field.cropStand?.valuation;
  let growing = 0;
  let perennial = 0;
  let flower = 0;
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
    const factor = zoneGridQualityFactor(state, field.id, zone.id);
    if (valuation.kind === 'perennial') {
      const value = perennialStandValueCents(
        priced,
        zone.acres,
        state.clock.yearIndex,
      );
      perennial += Math.round(value * factor);
    } else {
      const value = Math.round(
        growingCropValueCents(priced, zone.acres) * factor,
      );
      growing += value;
      if (isFlowerCropId(zoneStand.cropId)) flower += value;
    }
  }
  // Each zone stand's yieldPotentialPerAcre already embeds its zone's
  // yieldPotentialPct at planting (plantZone), so the acres-weighted zone
  // roll-up factor must never be applied again here: one authority, one count.
  return { growing, perennial, flower };
}
