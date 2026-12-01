/**
 * Phase 2 §E tool-level gates in the single `realism_v1` mode: per-zone
 * label/PHI/REI/plant-back enforcement at the spray/fertilize create paths.
 *
 * - Strict label policy is always on: legal mirrors and rate/stage/weather
 *   cuts refuse the targeted zone instead of booking a priced violation.
 * - Only the targeted zones are evaluated; neighbour zones stay independent.
 * - Whole-field orders refuse the same legal-mirror cuts.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createFertilizerWorkOrder,
  createSprayWorkOrder,
} from '../../../src/farmbench/tools/registry-work-orders.ts';
import {
  checkZoneSprayBlocks,
  isBlockingLabelReason,
} from '../../../src/farmbench/tools/work-order-label-checks.ts';

const catalog = await loadCatalogBundle();

const SPRAY_LOT = {
  id: 'L-HB',
  productId: 'herbicide-broadleaf',
  quantity: 500,
  unit: 'L',
  valueCents: 100_000,
} as const;

const FERTILIZER_LOT = {
  id: 'L-N',
  productId: 'fertilizer-n',
  quantity: 5_000,
  unit: 'lb',
  valueCents: 50_000,
} as const;

/** Two-zone field on F-001 with spray inventory. */
async function zonedState(seed: string): Promise<{
  state: FarmState;
  fieldId: string;
  day: number;
}> {
  const run = await createRun({ seed });
  const field = run.state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const half = Math.floor(field.acres / 2);
  const state: FarmState = {
    ...run.state,
    inventory: [
      ...run.state.inventory,
      { ...SPRAY_LOT },
      { ...FERTILIZER_LOT },
    ],
    fields: run.state.fields.map((candidate) =>
      candidate.id === field.id
        ? {
            ...candidate,
            zones: [
              { id: 'Z-01', acres: half },
              { id: 'Z-02', acres: field.acres - half },
            ],
          }
        : candidate,
    ),
  };
  const zoned = state.fields[0];
  if (zoned === undefined) throw new Error('missing field');
  return { state, fieldId: zoned.id, day: state.clock.day };
}

// @lat: [[unit-tools#Tool unit tests#§E blocking partition]]
describe('§E blocking partition', () => {
  test('legal mirrors always block; strict cuts block under the single mode', () => {
    expect(isBlockingLabelReason('PHI')).toBe(true);
    expect(isBlockingLabelReason('REI')).toBe(true);
    expect(isBlockingLabelReason('PLANT_BACK')).toBe(true);
    expect(isBlockingLabelReason('BUFFER')).toBe(true);
    expect(isBlockingLabelReason('CROP_UNLABELED')).toBe(true);
    expect(isBlockingLabelReason('MAX_RATE')).toBe(false);
    expect(isBlockingLabelReason('ANNUAL_RATE')).toBe(false);
    expect(isBlockingLabelReason('WIND_SPEED')).toBe(false);
    expect(isBlockingLabelReason('DRIFT_OFF_TARGET')).toBe(false);
    expect(isBlockingLabelReason('RUP_UNCERTIFIED')).toBe(false);
    expect(isBlockingLabelReason('MAX_RATE', true)).toBe(true);
    expect(isBlockingLabelReason('ANNUAL_RATE', true)).toBe(true);
    expect(isBlockingLabelReason('WIND_SPEED', true)).toBe(true);
    expect(isBlockingLabelReason('DRIFT_OFF_TARGET', true)).toBe(true);
    expect(isBlockingLabelReason('RUP_UNCERTIFIED', true)).toBe(true);
  });
});

// @lat: [[unit-tools#Tool unit tests#§E spray create: off-label rate books per zone, never blocks]]
describe('§E spray create: off-label rate is refused on the targeted zone', () => {
  test('2x label on one zone refuses with a zone-scoped MAX_RATE block', async () => {
    const { state, fieldId } = await zonedState('e-rate-books');
    // herbicide-broadleaf label max is 2.5 L/ac; 5.0 is 2x (damage territory).
    const created = createSprayWorkOrder(
      state,
      {
        field_id: fieldId,
        product_id: 'herbicide-broadleaf',
        rate_l_ac: 5.0,
        zoneId: 'Z-01',
        distance_to_sensitive_m: 500,
      },
      { catalog, seed: 'e-rate-books' },
    );
    expect(created.code).toBe('LABEL_VIOLATION');
    const data = created.data as {
      blocks: readonly { zoneId: string; reason: string }[];
    };
    expect(data.blocks).toEqual([{ zoneId: 'Z-01', reason: 'MAX_RATE' }]);
    // A refused order books nothing: no work order and no priced violation.
    expect(created.state.workOrders).toHaveLength(state.workOrders.length);
    expect(
      created.state.extendedSystems?.compliance?.violations ?? [],
    ).toHaveLength(state.extendedSystems?.compliance?.violations?.length ?? 0);
  });

  test('unknown product is refused with CROP_UNLABELED', async () => {
    const { state, fieldId } = await zonedState('e-unknown-label');
    const { blocks } = checkZoneSprayBlocks({
      state,
      field: state.fields[0] as FarmState['fields'][number],
      productId: 'not-a-product',
      rateLPerAcre: 5.0,
      targetZoneIds: ['Z-01'],
      seed: 'e-unknown-label',
      operatorId: '',
    });
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({
      zoneId: 'Z-01',
      reason: 'CROP_UNLABELED',
    });
    void fieldId;
  });
});

// @lat: [[unit-tools#Tool unit tests#§E spray create: setback blocks per zone in realism_v1]]
describe('§E spray create: setback blocks per zone in the single mode', () => {
  test('riparian zone refuses while the far zone is evaluated independently', async () => {
    const { state, fieldId, day } = await zonedState('e-setback-block');
    void day;
    const nearWater: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === fieldId
          ? { ...candidate, distanceToWaterM: 5 }
          : candidate,
      ),
    };
    const blocked = createSprayWorkOrder(
      nearWater,
      {
        field_id: fieldId,
        product_id: 'herbicide-broadleaf',
        rate_l_ac: 2.5,
        zoneId: 'Z-01',
        distance_to_sensitive_m: 5,
      },
      { catalog, seed: 'e-setback-block' },
    );
    // herbicide-broadleaf buffer is 15 m; 5 m breaches it on the targeted zone.
    expect(blocked.code).toBe('LABEL_VIOLATION');
    const data = blocked.data as {
      blocks: readonly { zoneId: string; reason: string }[];
    };
    expect(data.blocks.some((block) => block.reason === 'BUFFER')).toBe(true);
    expect(data.blocks.every((block) => block.zoneId === 'Z-01')).toBe(true);
    // Refused orders book nothing and reserve nothing.
    expect(blocked.state.workOrders).toHaveLength(state.workOrders.length);
    expect(
      blocked.state.extendedSystems?.compliance?.violations ?? [],
    ).toHaveLength(state.extendedSystems?.compliance?.violations?.length ?? 0);
  });

  test('whole-field orders block the same legal-mirror breach', async () => {
    const run = await createRun({ seed: 'e-setback-whole-field' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const half = Math.floor(field.acres / 2);
    const state: FarmState = {
      ...run.state,
      inventory: [...run.state.inventory, { ...SPRAY_LOT }],
      fields: run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              distanceToWaterM: 5,
              zones: [
                { id: 'Z-01', acres: half },
                { id: 'Z-02', acres: field.acres - half },
              ],
            }
          : candidate,
      ),
    };
    const created = createSprayWorkOrder(
      state,
      {
        field_id: field.id,
        product_id: 'herbicide-broadleaf',
        rate_l_ac: 2.5,
        zoneId: 'Z-01',
        distance_to_sensitive_m: 5,
      },
      { catalog, seed: 'e-setback-whole-field' },
    );
    // The legal-mirror BUFFER cut refuses a whole-field spray in the single mode.
    expect(created.code).toBe('LABEL_VIOLATION');
    const blocked = created.data as {
      blocks: readonly { reason: string }[];
    };
    expect(blocked.blocks.map((entry) => entry.reason)).toContain('BUFFER');
  });

  test('whole-field spray blocks the same breach', async () => {
    const { state, fieldId } = await zonedState('e-setback-whole');
    const nearWater: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === fieldId
          ? { ...candidate, distanceToWaterM: 5 }
          : candidate,
      ),
    };
    const created = createSprayWorkOrder(
      nearWater,
      {
        field_id: fieldId,
        product_id: 'herbicide-broadleaf',
        rate_l_ac: 2.5,
        distance_to_sensitive_m: 5,
      },
      { catalog, seed: 'e-setback-whole' },
    );
    expect(created.code).toBe('LABEL_VIOLATION');
    const blocked = created.data as {
      blocks: readonly { reason: string }[];
    };
    expect(blocked.blocks.map((entry) => entry.reason)).toContain('BUFFER');
  });
});

// @lat: [[unit-tools#Tool unit tests#§E spray create: PHI/REI refuse per zone, only where targeted]]
describe('§E spray create: PHI/REI refuse per zone, only where targeted', () => {
  test('PHI breach blocks the sprayed zone; neighbor zones are not evaluated', async () => {
    const { state, fieldId, day } = await zonedState('e-phi-block');
    const blocked = createSprayWorkOrder(
      state,
      {
        field_id: fieldId,
        product_id: 'herbicide-broadleaf',
        rate_l_ac: 2.5,
        zoneId: 'Z-02',
        distance_to_sensitive_m: 500,
        harvest_day: day,
      },
      { catalog, seed: 'e-phi-block' },
    );
    // PHI is 30 days: harvesting the application day is inside the interval.
    expect(blocked.code).toBe('LABEL_VIOLATION');
    const data = blocked.data as {
      blocks: readonly { zoneId: string; reason: string }[];
    };
    expect(data.blocks.some((block) => block.reason === 'PHI')).toBe(true);
    expect(data.blocks.every((block) => block.zoneId === 'Z-02')).toBe(true);
  });

  test('REI breach blocks the sprayed zone', async () => {
    const { state, fieldId } = await zonedState('e-rei-block');
    const blocked = createSprayWorkOrder(
      state,
      {
        field_id: fieldId,
        product_id: 'herbicide-broadleaf',
        rate_l_ac: 2.5,
        zoneId: 'Z-01',
        distance_to_sensitive_m: 500,
        hours_since_application: 0,
      },
      { catalog, seed: 'e-rei-block' },
    );
    expect(blocked.code).toBe('LABEL_VIOLATION');
    const data = blocked.data as {
      blocks: readonly { zoneId: string; reason: string }[];
    };
    expect(data.blocks).toHaveLength(1);
    expect(data.blocks[0]).toMatchObject({ zoneId: 'Z-01', reason: 'REI' });
  });

  test('plant-back without a stamp stays unevaluable; strict weather cuts still block', async () => {
    const { state, fieldId } = await zonedState('e-plantback-unknown');
    const created = createSprayWorkOrder(
      state,
      {
        field_id: fieldId,
        product_id: 'herbicide-broadleaf',
        rate_l_ac: 2.5,
        zoneId: 'Z-01',
        distance_to_sensitive_m: 500,
      },
      { catalog, seed: 'e-plantback-unknown' },
    );
    expect(created.code).toBe('LABEL_VIOLATION');
    const data = created.data as {
      blocks: readonly { zoneId: string; reason: string }[];
    };
    expect(data.blocks.some((block) => block.reason === 'PLANT_BACK')).toBe(
      false,
    );
    expect(data.blocks.length).toBeGreaterThan(0);
    expect(data.blocks.every((block) => block.zoneId === 'Z-01')).toBe(true);
  });
});

// @lat: [[unit-tools#Tool unit tests#§E fertilize create: top-dress cut-off carries per-zone lines]]
describe('§E fertilize create: top-dress cut-off carries per-zone lines', () => {
  test('late top-dress on a zoned order blocks with zone detail', async () => {
    const run = await createRun({ seed: 'e-fert-zone-cutoff' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const half = Math.floor(field.acres / 2);
    const state: FarmState = {
      ...run.state,
      inventory: [...run.state.inventory, { ...FERTILIZER_LOT }],
      fields: run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              zones: [
                { id: 'Z-01', acres: half, cropId: 'corn' },
                { id: 'Z-02', acres: field.acres - half, cropId: 'corn' },
              ],
              cropStand: {
                cropId: 'corn',
                baseTempC: 10,
                gddTarget: 1_400,
                plantingDay: 120,
                plantingYear: 0,
                stage: 'grain_fill' as const,
                gddAccrued: 1_200,
                dailyQuality: 1,
                cumulativeQuality: 1,
                qualityAccumulator: null,
                qualityHistory: [],
                populationFactor: 1,
                seedQuality: 1,
                soilClassMultiplier: 1,
                plantingFitness: 1,
                sensitivities: [
                  1 / 6,
                  1 / 6,
                  1 / 6,
                  1 / 6,
                  1 / 6,
                  1 / 6,
                ] as const,
                yieldPotentialPerAcre: 180,
                yieldUnit: 'bu',
              },
            }
          : candidate,
      ),
    };
    const blocked = createFertilizerWorkOrder(
      state,
      {
        field_id: field.id,
        product_id: 'fertilizer-n',
        rate_lb_ac: 60,
        growth_stage: 'top_dress',
        zoneId: 'Z-01',
      },
      { catalog, seed: 'e-fert-zone-cutoff' },
    );
    // The field-level refusal is deferred to the zone gate for zone-targeted
    // orders, so the block names the offending zone.
    expect(blocked.code).toBe('TOP_DRESS_CUTOFF');
    const data = blocked.data as {
      zones?: readonly { zoneId: string }[];
    };
    expect(data.zones?.map((zone) => zone.zoneId)).toEqual(['Z-01']);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(checkZoneSprayBlocks).not.toBeAny();
expectTypeOf(createFertilizerWorkOrder).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSprayWorkOrder).not.toBeAny();
expectTypeOf(isBlockingLabelReason).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
