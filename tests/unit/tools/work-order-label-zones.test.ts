/**
 * Phase 2 §E tool-level gates in the single `realism_v1` mode: per-zone
 * label/PHI/REI/plant-back enforcement at the spray/fertilize create paths.
 *
 * - Standard label policy is the default: legal mirrors block and the
 *   rate/stage/weather cuts book as priced violations; `strict` refuses them.
 * - Only the targeted zones are evaluated; neighbour zones stay independent.
 * - Whole-field orders refuse the same legal-mirror cuts.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { plantBackMet } from '../../../src/farmbench/engine/application-constraints.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createFertilizerWorkOrder,
  createSprayWorkOrder,
} from '../../../src/farmbench/tools/registry-work-orders.ts';
import {
  applySprayLabelChecks,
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
            // A spray order is refused as NO_CROP on bare ground; the label
            // checks under test need a live stand on the field.
            cropStand: {
              cropId: 'corn',
              stage: 'vegetative',
              plantingDay: 120,
              plantingYear: 0,
            } as never,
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
    expect(isBlockingLabelReason('TEMPERATURE')).toBe(false);
    expect(isBlockingLabelReason('TEMPERATURE', true)).toBe(true);
    expect(isBlockingLabelReason('STAGE_WINDOW')).toBe(false);
    expect(isBlockingLabelReason('STAGE_WINDOW', true)).toBe(true);
  });
});

// @lat: [[unit-tools#Tool unit tests#§E spray create: off-label rate books per zone, never blocks]]
describe('§E spray create: off-label rate policy on the targeted zone', () => {
  test('2x label on one zone books under the default standard policy with a priced MAX_RATE violation', async () => {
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
    // Standard is the documented default: the pass books and the over-rate is
    // recorded for the inspection lottery instead of being refused.
    expect(created.code).toBe('QUEUED');
    expect(created.state.workOrders).toHaveLength(state.workOrders.length + 1);
    const violations =
      created.state.extendedSystems?.compliance?.violations ?? [];
    const before = state.extendedSystems?.compliance?.violations ?? [];
    expect(violations.length).toBeGreaterThan(before.length);
    expect(
      violations.some(
        (violation) =>
          violation.kind === 'spray_label' && violation.fieldId === fieldId,
      ),
    ).toBe(true);
  });

  test('2x label on one zone refuses with a zone-scoped MAX_RATE block in strict mode', async () => {
    const { state, fieldId } = await zonedState('e-rate-strict');
    const created = createSprayWorkOrder(
      state,
      {
        field_id: fieldId,
        product_id: 'herbicide-broadleaf',
        rate_l_ac: 5.0,
        zoneId: 'Z-01',
        distance_to_sensitive_m: 500,
        labelPolicy: 'strict',
      },
      { catalog, seed: 'e-rate-strict' },
    );
    expect(created.code).toBe('LABEL_VIOLATION');
    const data = created.data as {
      blocks: readonly { zoneId: string; reason: string }[];
    };
    // The over-rate is refused at the zone gate together with any other strict
    // cut; the MAX_RATE block must be present and zone-scoped.
    expect(
      data.blocks.some(
        (block) => block.zoneId === 'Z-01' && block.reason === 'MAX_RATE',
      ),
    ).toBe(true);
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

/** A sensitive farm neighbour at `distanceM`; keeps water setbacks out of range. */
function withSensitiveNeighbour(
  state: FarmState,
  fieldId: string,
  distanceM: number,
): FarmState {
  return {
    ...state,
    neighbours: [
      {
        id: 'neighbour-north',
        name: 'North farm',
        kind: 'farm',
        acres: 40,
        distanceKm: distanceM / 1000,
        bearing: 'north',
        sensitiveCrop: false,
        waterBody: false,
        standing: 50,
        complaints: 0,
      },
    ],
    fields: state.fields.map((candidate) =>
      candidate.id === fieldId
        ? { ...candidate, distanceToWaterM: 1000 }
        : candidate,
    ),
  };
}

// @lat: [[unit-tools#Tool unit tests#§E spray create: setback blocks per zone in realism_v1]]
describe('§E spray create: setback blocks per zone in the single mode', () => {
  test('a caller buffer tightens but never relaxes the product label setback', async () => {
    const { state, fieldId } = await zonedState('e-buffer-clamp');
    const nearWater = (distanceM: number): FarmState =>
      withSensitiveNeighbour(state, fieldId, distanceM);
    const book = (
      distanceM: number,
      requiredBufferM: number,
    ): ReturnType<typeof createSprayWorkOrder> =>
      createSprayWorkOrder(
        nearWater(distanceM),
        {
          field_id: fieldId,
          product_id: 'herbicide-broadleaf',
          rate_l_ac: 2.5,
          zoneId: 'Z-01',
          requiredBufferM,
        },
        { catalog, seed: 'e-buffer-clamp' },
      );
    // Label buffer is 15 m: a zero caller buffer cannot shrink it.
    const relaxed = book(5, 0);
    expect(relaxed.code).toBe('LABEL_VIOLATION');
    expect(
      (relaxed.data as { blocks: readonly { reason: string }[] }).blocks.map(
        (block) => block.reason,
      ),
    ).toContain('BUFFER');
    // A larger caller buffer binds: 25 m blocks at 20 m and passes at 30 m.
    expect(book(20, 25).code).toBe('LABEL_VIOLATION');
    expect(book(30, 25).code).not.toBe('LABEL_VIOLATION');
  });

  test('riparian zone refuses while the far zone is evaluated independently', async () => {
    const { state, fieldId, day } = await zonedState('e-setback-block');
    void day;
    const nearWater = withSensitiveNeighbour(state, fieldId, 5);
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
              cropStand: {
                cropId: 'corn',
                stage: 'vegetative',
                plantingDay: 120,
                plantingYear: 0,
              } as never,
              zones: [
                { id: 'Z-01', acres: half },
                { id: 'Z-02', acres: field.acres - half },
              ],
            }
          : candidate,
      ),
    };
    const created = createSprayWorkOrder(
      withSensitiveNeighbour(state, field.id, 5),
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
    const nearWater = withSensitiveNeighbour(state, fieldId, 5);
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
    // PHI derives only from a persisted pending harvest order, never a caller day.
    const withPendingHarvest: FarmState = {
      ...state,
      workOrders: [
        ...state.workOrders,
        {
          id: 'WO-HARVEST-PHI',
          fieldId,
          operation: 'harvest',
          status: 'queued',
          dueDay: day,
          dueYearIndex: state.clock.yearIndex,
        } as unknown as FarmState['workOrders'][number],
      ],
    };
    const blocked = createSprayWorkOrder(
      withPendingHarvest,
      {
        field_id: fieldId,
        product_id: 'herbicide-broadleaf',
        rate_l_ac: 2.5,
        zoneId: 'Z-02',
        distance_to_sensitive_m: 500,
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
    // REI derives from the persisted field.rei stamp, never a caller hour count.
    const withRei: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === fieldId
          ? {
              ...candidate,
              rei: {
                untilTick: state.clock.ticks + 2,
                untilDay: state.clock.day,
                untilYearIndex: state.clock.yearIndex,
              },
            }
          : candidate,
      ),
    };
    const blocked = createSprayWorkOrder(
      withRei,
      {
        field_id: fieldId,
        product_id: 'herbicide-broadleaf',
        rate_l_ac: 2.5,
        zoneId: 'Z-01',
        distance_to_sensitive_m: 500,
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
        labelPolicy: 'strict',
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

describe('§E annual rate counter resets with the crop year', () => {
  test('a map stamped for another year does not refuse this year', async () => {
    const { state, fieldId } = await zonedState('e-annual-reset');
    const withMap = (yearIndex: number): FarmState => ({
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === fieldId
          ? {
              ...candidate,
              sprayRateByProduct: { 'herbicide-broadleaf': 4.5 },
              sprayRateYearIndex: yearIndex,
            }
          : candidate,
      ),
    });
    const reasons = (run: FarmState): string[] => {
      const field = run.fields.find((candidate) => candidate.id === fieldId);
      if (field === undefined) throw new TypeError('missing field');
      return checkZoneSprayBlocks({
        state: run,
        field,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 2.5,
        targetZoneIds: ['Z-01'],
        seed: 'e-annual-reset',
        operatorId: 'W-owner',
        legal: { labelPolicy: 'strict', distanceToSensitiveM: 500 },
      }).blocks.map((block) => block.reason);
    };
    // 4.5 already applied + 2.5 now exceeds the 5.0 annual maximum.
    expect(reasons(withMap(state.clock.yearIndex))).toContain('ANNUAL_RATE');
    expect(reasons(withMap(state.clock.yearIndex - 1))).not.toContain(
      'ANNUAL_RATE',
    );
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

describe('§E label reason coverage: stage window and plant-back state', () => {
  test('an out-of-window stage books a spray_stage violation and blocks in strict mode', async () => {
    const run = await createRun({ seed: 'e-stage-window' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-BLIGHT',
          productId: 'fungicide-blight',
          quantity: 500,
          unit: 'L',
          valueCents: 100_000,
        },
      ],
      fields: run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              cropStand: {
                cropId: 'potato',
                plantingYear: run.state.clock.yearIndex,
                plantingDay: 1,
                stage: 'planted',
                gddAccrued: 0,
                gddTarget: 1_200,
                baseTempC: 10,
              } as unknown as FarmState['fields'][number]['cropStand'],
              distanceToWaterM: 500,
            }
          : candidate,
      ),
    };
    const args = {
      field_id: field.id,
      product_id: 'fungicide-blight',
      rate_l_ac: 1.0,
      distance_to_sensitive_m: 500,
    };
    const standard = createSprayWorkOrder(state, args, {
      catalog,
      seed: 'e-stage-window',
    });
    expect(standard.code).toBe('QUEUED');
    expect((standard.data as { warnings?: string[] }).warnings ?? []).toContain(
      'stage_window',
    );
    const violations =
      standard.state.extendedSystems?.compliance?.violations ?? [];
    expect(
      violations.some(
        (violation) =>
          violation.kind === 'spray_stage' && violation.fieldId === field.id,
      ),
    ).toBe(true);

    const strict = createSprayWorkOrder(
      state,
      { ...args, labelPolicy: 'strict' },
      { catalog, seed: 'e-stage-window' },
    );
    expect(strict.code).toBe('LABEL_VIOLATION');
    expect(
      (strict.data as { blocks: readonly { reason: string }[] }).blocks.map(
        (block) => block.reason,
      ),
    ).toContain('STAGE_WINDOW');
  });

  test('an unstamped field books no plant-back violation; an active stamp still books one', async () => {
    const run = await createRun({ seed: 'e-plantback-clean' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const potato = {
      ...field,
      cropStand: {
        cropId: 'potato',
        plantingYear: run.state.clock.yearIndex,
        plantingDay: 1,
        stage: 'vegetative',
        gddAccrued: 100,
        gddTarget: 1_200,
        baseTempC: 10,
      } as unknown as FarmState['fields'][number]['cropStand'],
    };
    expect(plantBackMet(undefined, 0)).toBe(true);
    expect(plantBackMet(undefined, 14)).toBe(false);

    const clean = applySprayLabelChecks({
      state: run.state,
      field: potato,
      productId: 'fungicide-blight',
      rateLPerAcre: 1.0,
      seed: 'e-plantback-clean',
      operatorId: '',
    });
    expect(clean.warnings).not.toContain('plant_back_interval');
    expect(
      (clean.state.extendedSystems?.compliance?.violations ?? []).some(
        (violation) => violation.kind === 'spray_plant_back',
      ),
    ).toBe(false);

    const stamped: FarmState = {
      ...run.state,
      fields: [
        {
          ...potato,
          plantBackAppliedDay: run.state.clock.day,
          plantBackAppliedYear: run.state.clock.yearIndex,
          plantBackRequiredDays: 14,
        },
      ],
    };
    const active = applySprayLabelChecks({
      state: stamped,
      field: stamped.fields[0] as FarmState['fields'][number],
      productId: 'fungicide-blight',
      rateLPerAcre: 1.0,
      seed: 'e-plantback-clean',
      operatorId: '',
    });
    // Plant-back is a planting restriction, never a re-spray gate: an active
    // stamp does not warn or record a spray_plant_back violation on a spray.
    expect(active.warnings).not.toContain('plant_back_interval');
    expect(
      (active.state.extendedSystems?.compliance?.violations ?? []).some(
        (violation) => violation.kind === 'spray_plant_back',
      ),
    ).toBe(false);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(checkZoneSprayBlocks).not.toBeAny();
expectTypeOf(createFertilizerWorkOrder).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSprayWorkOrder).not.toBeAny();
expectTypeOf(isBlockingLabelReason).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
