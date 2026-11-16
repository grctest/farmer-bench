/** Realism legacy contract: standard runs never touch zone truth.
 *
 * zoneCropValues returns null for zoneless fields (the standard shape), zone
 * observation slices are empty without zone data, and stripping zones off a
 * zoned copy restores the exact holding NAV (data-driven gating, no hidden
 * ruleset branch).
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { CropStand } from '../../../src/farmbench/engine/phenology.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { zoneCropValues } from '../../../src/farmbench/engine/realism/zone-nav.ts';
import {
  zoneBriefingAlerts,
  zoneWorkOrderSlice,
} from '../../../src/farmbench/engine/realism/zone-observation.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

/** Mature annual stand with a priced valuation. */
function annualStand(): CropStand {
  return {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1400,
      plantingDay: 120,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 180,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature',
    gddAccrued: 1400,
    cumulativeQuality: 0.9,
    biologicalYieldPerAcre: 150,
  };
}

// @lat: [[unit-engine#Engine unit tests#realism legacy contract]]
describe('realism legacy contract', () => {
  test('standard fields and orders carry no zone truth', async () => {
    const run = await createRun({ seed: 'realism-legacy' });
    expect(run.state.fields.length).toBeGreaterThan(0);
    for (const field of run.state.fields) {
      expect(field.zones).toBeUndefined();
      expect(zoneCropValues(run.state, field)).toBeNull();
    }
    expect(
      run.state.workOrders.every(
        (order) =>
          Object.keys(zoneWorkOrderSlice(order)).length === 0 &&
          order.zoneId === undefined,
      ),
    ).toBe(true);
    expect(zoneBriefingAlerts(run.state)).toEqual([]);
  });

  test('zoning a stand only revalues through the zone path; stripping restores the mark', async () => {
    const run = await createRun({ seed: 'realism-zoned' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('seed farm has no fields');
    const stand = annualStand();
    const planted: FarmState = {
      ...run.state,
      fields: [{ ...field, cropStand: stand }],
    };
    const holding = computeNav(planted).total;
    const half = field.acres / 2;
    const plantedField = planted.fields[0];
    if (plantedField === undefined) throw new Error('planted field is missing');
    const { cropStand: _legacyStand, ...unplanted } = plantedField;
    void _legacyStand;
    const zoned: FarmState = {
      ...planted,
      fields: [
        {
          ...unplanted,
          zones: [
            { id: 'z-a', acres: half, cropStand: stand },
            { id: 'z-b', acres: field.acres - half, cropStand: stand },
          ],
        },
      ],
    };
    const zonedField = zoned.fields[0];
    if (zonedField === undefined) throw new Error('zoned field is missing');
    const zoneValues = zoneCropValues(zoned, zonedField);
    expect(zoneValues).not.toBeNull();
    expect(zoneValues?.growing ?? 0).toBeGreaterThan(0);
    // Per-zone rounding can shift the mark by at most one cent per zone.
    expect(Math.abs(computeNav(zoned).total - holding)).toBeLessThanOrEqual(2);
    const { zones: _droppedZones, ...restored } = zonedField;
    void _droppedZones;
    const stripped: FarmState = {
      ...zoned,
      fields: [{ ...restored, cropStand: stand }],
    };
    expect(computeNav(stripped).total).toBe(holding);
    const strippedField = stripped.fields[0];
    if (strippedField === undefined) throw new Error('field is missing');
    expect(zoneCropValues(stripped, strippedField)).toBeNull();
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(computeNav).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(zoneBriefingAlerts).not.toBeAny();
expectTypeOf(zoneCropValues).not.toBeAny();
expectTypeOf(zoneWorkOrderSlice).not.toBeAny();
