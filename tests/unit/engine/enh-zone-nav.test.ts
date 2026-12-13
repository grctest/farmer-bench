/** Enhanced audit NEW-01: zone yield potential prices annual zone NAV once.
 *
 * A zone stand's `yieldPotentialPerAcre` already embeds the zone's
 * `yieldPotentialPct` at planting, so the acres-weighted
 * `fieldZonesYieldFactor` roll-up must not multiply the summed zone value a
 * second time. Whole-field (zoneless) NAV keeps its legacy path.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { growingCropValueCents } from '../../../src/farmbench/engine/crop-valuation.ts';
import {
  plantZone,
  type ZoneWithCrop,
} from '../../../src/farmbench/engine/crop-zones.ts';
import type { CropStand } from '../../../src/farmbench/engine/phenology.ts';
import { zoneCropValues } from '../../../src/farmbench/engine/realism/zone-nav.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

/** Mature, fully-progressed stand so value is potential x quality x price. */
function mature(stand: CropStand): CropStand {
  return {
    ...stand,
    stage: 'mature',
    gddAccrued: stand.gddTarget,
    cumulativeQuality: 1,
    biologicalYieldPerAcre: stand.yieldPotentialPerAcre,
  };
}

/**
 * One realism field split evenly across zones carrying the given yield
 * potentials, each planted through `plantZone` (which folds the zone factor
 * into the stand's yield potential exactly like the live commit path).
 */
function zonedFieldState(potentials: readonly number[]): FarmState {
  const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
  const field = base.fields[0];
  if (field === undefined) throw new Error('seed farm has no fields');
  const acres = field.acres / potentials.length;
  let zones: ZoneWithCrop[] = potentials.map((yieldPotentialPct, index) => ({
    id: `Z-0${index + 1}`,
    acres,
    yieldPotentialPct,
  }));
  for (const zone of zones) {
    zones = plantZone(zones, {
      fieldId: field.id,
      zoneId: zone.id,
      cropId: 'corn',
      day: 1,
      yearIndex: 0,
      zoneAcres: zone.acres,
      soilTempC: 14,
      catalogMaxYield: 220,
      referencePriceCentsPerUnit: 500,
    }).map((planted) =>
      planted.id === zone.id && planted.cropStand !== undefined
        ? { ...planted, cropStand: mature(planted.cropStand) }
        : planted,
    );
  }
  return { ...base, fields: [{ ...field, zones }] };
}

/** Collapses a single-zone field to the equivalent zoneless whole-field stand. */
function withoutZones(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  if ((field.zones ?? []).length !== 1) {
    throw new Error('withoutZones expects exactly one zone');
  }
  const stand = field.zones?.[0]?.cropStand;
  if (stand === undefined) throw new Error('missing zone stand');
  const { zones: _zones, ...rest } = field;
  void _zones;
  return { ...state, fields: [{ ...rest, cropStand: stand }] };
}

// @lat: [[spatial-realism#Spatial realism#Field zones]]
describe('zone NAV prices yield potential once', () => {
  test('positive: a field zone NAV equals the sum of single-application zone values', () => {
    // Mixed potentials make the old roll-up factor 1.25x: the double-applied
    // NAV would exceed the per-zone sum, so equality pins single application.
    const state = zonedFieldState([200, 50]);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const expected = (field.zones ?? []).reduce(
      (sum, zone) =>
        sum +
        (zone.cropStand === undefined
          ? 0
          : growingCropValueCents(zone.cropStand, zone.acres)),
      0,
    );
    expect(expected).toBeGreaterThan(0);
    expect(zoneCropValues(state, field)?.growing).toBe(expected);
    expect(computeNav(state).growingCrops).toBe(expected);
  });

  test('negative: doubling zone potential doubles NAV once, not twice, and whole-field NAV is unchanged', () => {
    const single = computeNav(zonedFieldState([100])).growingCrops;
    const doubled = computeNav(zonedFieldState([200])).growingCrops;
    // Stand potential doubles (2x); a second roll-up factor would give 4x.
    expect(doubled / single).toBeCloseTo(2, 4);

    // 100% zones are legacy-identical to the same stand on a zoneless field.
    const legacyZoned = zonedFieldState([100]);
    expect(computeNav(legacyZoned).growingCrops).toBe(
      computeNav(withoutZones(legacyZoned)).growingCrops,
    );

    // 200% zones price exactly like the equivalent whole-field stand.
    const highZoned = zonedFieldState([200]);
    expect(computeNav(highZoned).growingCrops).toBe(
      computeNav(withoutZones(highZoned)).growingCrops,
    );

    // Standard fields without zones never enter the zone NAV path.
    const wholeField = withoutZones(highZoned);
    const wholeFieldState = wholeField.fields[0];
    if (wholeFieldState === undefined) throw new Error('missing field');
    expect(zoneCropValues(wholeField, wholeFieldState)).toBeNull();
  });
});
