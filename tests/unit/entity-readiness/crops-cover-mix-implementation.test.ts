/** Regressions for the cover_mix implementation fixes (F1..F13). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { findCropDefinition } from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import { coverMixServiceCreditFraction } from '../../../src/farmbench/engine/cover-mix-credit.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import { provisionalCropSeedCostCents } from '../../../src/farmbench/engine/crop-valuation.ts';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import {
  LEGUME_N_CREDIT_LB_AC,
  ZONE_GDD_BASE_C,
} from '../../../src/farmbench/engine/crop-zones.ts';
import {
  plantIntercrop,
  terminateIntercrop,
} from '../../../src/farmbench/engine/intercropping.ts';
import { SOIL_SERVICE_CREDIT_MEMO } from '../../../src/farmbench/engine/ledger.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { soilServiceCreditCents } from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/state/work-order-state.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  WATER_STRESS_KY,
  waterStressCropIdFor,
} from '../../../src/farmbench/engine/yield.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#crops-cover-mix]]
let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});
function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

const VALUATION = {
  kind: 'annual' as const,
  referencePriceCentsPerUnit: 0,
  harvestCostCentsPerUnit: 0,
  expectedCutsPerYear: 1,
  standLifeYears: 1,
  establishmentCostCentsPerAcre: 0,
};

function coverStand(gddAccrued: number, stage = 'vegetative') {
  return {
    ...createCropStand({
      cropId: 'cover_mix',
      baseTempC: 0,
      upperTempC: 25,
      gddTarget: 750,
      plantingDay: 250,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 0,
      yieldUnit: 'lb',
      valuation: VALUATION,
    }),
    gddAccrued,
    stage: gddAccrued > 0 ? (stage as never) : ('planted' as never),
  };
}

function wholeFieldCoverState(gddAccrued: number): FarmState {
  const base = buildStartingState(requireCatalog());
  const field = base.fields[0];
  if (field === undefined) throw new Error('no field');
  return {
    ...base,
    fields: [
      {
        ...field,
        cropStand: coverStand(gddAccrued),
      },
    ],
  };
}

function zonedCoverState(gddAccrued: number): FarmState {
  const base = buildStartingState(requireCatalog());
  const field = base.fields[0];
  if (field === undefined) throw new Error('no field');
  const zones = (field.zones ?? []).map((zone) => ({
    ...zone,
    standStatus: 'active' as const,
    plantingYear: 0,
    cropStand: coverStand(gddAccrued),
  }));
  return {
    ...base,
    fields: [{ ...field, zones }],
  };
}

function terminateOrder(
  state: FarmState,
  fieldId: string,
  zoneIds?: readonly string[],
): WorkOrderState {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) throw new Error('no field');
  return {
    id: 'WO-CM-TERM-Z',
    operation: 'terminate_cover',
    fieldId,
    acres: field.acres,
    status: 'complete',
    ...(zoneIds === undefined
      ? {}
      : {
          zones: zoneIds.map((id) => ({
            id,
            acres: field.zones?.find((zone) => zone.id === id)?.acres ?? 0,
          })),
        }),
  } as unknown as WorkOrderState;
}

/** Runs the zoned D/E commit for every zone then the whole-field completion. */
function terminateZonedCover(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('no field');
  const zoneIds = (field.zones ?? []).map((zone) => zone.id);
  const order = terminateOrder(state, field.id, zoneIds);
  let next = state;
  for (const zoneId of zoneIds) {
    next = applyZoneDECommit(next, order, zoneId, next.clock);
  }
  return applyFieldOperationCompletion(next, order, next.clock);
}

describe('F1 zoned cover_mix termination books the service credit and biomass N', () => {
  test('positive: zoned terminate posts 5000/acre once and credits biomass N', () => {
    const before = zonedCoverState(750);
    const after = terminateZonedCover(before);
    const fieldBefore = before.fields[0];
    const fieldAfter = after.fields[0];
    if (fieldBefore === undefined || fieldAfter === undefined) {
      throw new Error('no field');
    }
    expect(soilServiceCreditCents(after.ledger)).toBe(
      Math.round(5000 * fieldBefore.acres),
    );
    expect(after.finance.cashCents - before.finance.cashCents).toBe(
      Math.round(5000 * fieldBefore.acres),
    );
    expect(
      after.ledger.postings.some((posting) =>
        posting.memo.startsWith(`${SOIL_SERVICE_CREDIT_MEMO}:`),
      ),
    ).toBe(true);
    expect(fieldAfter.soil.nitrogenKgHa).toBeGreaterThan(
      fieldBefore.soil.nitrogenKgHa,
    );
    expect(fieldAfter.serviceCreditPostedYearIndex).toBe(0);
  });

  test('negative: a second zoned pass in the same year never re-posts', () => {
    const once = terminateZonedCover(zonedCoverState(750));
    const twice = terminateZonedCover(once);
    expect(soilServiceCreditCents(twice.ledger)).toBe(
      soilServiceCreditCents(once.ledger),
    );
  });
});

describe('F2 the service credit is biomass gated', () => {
  test('positive: a failed stand posts nothing', () => {
    const before = wholeFieldCoverState(0);
    const field = before.fields[0];
    if (field === undefined) throw new Error('no field');
    const failedState: FarmState = {
      ...before,
      fields: [
        {
          ...field,
          cropStand: {
            ...(field.cropStand ?? coverStand(0)),
            stage: 'failed' as never,
          },
        },
      ],
    };
    const after = applyFieldOperationCompletion(
      failedState,
      terminateOrder(failedState, field.id),
      failedState.clock,
    );
    expect(soilServiceCreditCents(after.ledger)).toBe(0);
    expect(after.finance.cashCents).toBe(before.finance.cashCents);
  });

  test('positive: a thin stand is paid less than a full stand', () => {
    const thin = wholeFieldCoverState(300);
    const full = wholeFieldCoverState(750);
    const thinAfter = applyFieldOperationCompletion(
      thin,
      terminateOrder(thin, thin.fields[0]?.id ?? ''),
      thin.clock,
    );
    const fullAfter = applyFieldOperationCompletion(
      full,
      terminateOrder(full, full.fields[0]?.id ?? ''),
      full.clock,
    );
    expect(soilServiceCreditCents(thinAfter.ledger)).toBeGreaterThan(0);
    expect(soilServiceCreditCents(thinAfter.ledger)).toBeLessThan(
      soilServiceCreditCents(fullAfter.ledger),
    );
  });

  test('the gate function is zero at/below the floor and one at full biomass', () => {
    expect(coverMixServiceCreditFraction(0)).toBe(0);
    expect(coverMixServiceCreditFraction(0.25)).toBe(0);
    expect(coverMixServiceCreditFraction(1)).toBe(1);
    expect(coverMixServiceCreditFraction(1, 'failed')).toBe(0);
  });
});

describe('F3 the cover_mix companion grows, banks history and the service credit', () => {
  test('positive: termination records history and posts the credit once', () => {
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    const withStand: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          cropStand: coverStand(750),
          forageKgHa: 6000,
        },
      ],
    };
    const planted = plantIntercrop(
      withStand,
      field.id,
      'cover_mix',
      withStand.clock,
    );
    if (!planted.ok) throw new Error(planted.code);
    const ended = terminateIntercrop(planted.state, field.id, {
      ...planted.state.clock,
      day: 40,
    });
    if (!ended.ok) throw new Error(ended.code);
    const endedField = ended.state.fields[0];
    expect(
      endedField?.fieldHistory?.some((entry) => entry.cropId === 'cover_mix'),
    ).toBe(true);
    expect(soilServiceCreditCents(ended.state.ledger)).toBeGreaterThan(0);
    expect(endedField?.serviceCreditPostedYearIndex).toBe(0);
  });

  test('positive: the agronomy tick ramps companion forage from planting', () => {
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    const planted = plantIntercrop(base, field.id, 'cover_mix', base.clock);
    if (!planted.ok) throw new Error(planted.code);
    expect(planted.state.fields[0]?.forageKgHa ?? 0).toBe(0);
    const next = runTick(
      planted.state,
      [createAgronomySystem(10)],
      { seed: 'cover-mix-companion-growth' },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    expect(next.fields[0]?.forageKgHa ?? 0).toBeGreaterThan(0);
  }, 30_000);
});

describe('F4 plant_field interseed needs a standing host crop', () => {
  test('negative: an empty field refuses an interseed request', () => {
    const tool = findTool('plant_field');
    if (tool === undefined) throw new Error('plant_field missing');
    const state = buildStartingState(requireCatalog());
    const field = state.fields[0];
    if (field === undefined) throw new Error('no field');
    const result = tool.invoke(
      state,
      { fieldId: field.id, cropId: 'cover_mix', interseed: true },
      { catalog: requireCatalog() },
    );
    expect(result.code).toBe('FIELD_OCCUPIED');
    expect(result.state).toBe(state);
  });

  test('positive: a standing host crop plants a companion', () => {
    const tool = findTool('plant_field');
    if (tool === undefined) throw new Error('plant_field missing');
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    const hostState: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          cropStand: {
            ...createCropStand({
              cropId: 'corn',
              baseTempC: 10,
              upperTempC: 30,
              gddTarget: 1400,
              plantingDay: 100,
              plantingYear: 0,
              populationFactor: 1,
              seedQuality: 1,
              soilClassMultiplier: 1,
              plantingFitness: 1,
              yieldPotentialPerAcre: 180,
              yieldUnit: 'bu',
              valuation: VALUATION,
            }),
            stage: 'vegetative' as never,
            gddAccrued: 200,
          },
        },
      ],
    };
    const result = tool.invoke(
      hostState,
      { fieldId: field.id, cropId: 'cover_mix', interseed: true },
      { catalog: requireCatalog() },
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    expect(result.state.fields[0]?.intercrop?.companionId).toBe('cover_mix');
  });
});

describe('F5 zoned cover_mix is observable and alerts for termination', () => {
  test('positive: get_field_status zone row publishes coverMix', () => {
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('get_field_status missing');
    const state = zonedCoverState(400);
    const result = tool.invoke(
      state,
      { fieldId: state.fields[0]?.id },
      { catalog: requireCatalog() },
    );
    expect(result.code).toBe('OK');
    const zones = (
      result.data as {
        fields: readonly { zones?: readonly Record<string, unknown>[] }[];
      }
    ).fields[0]?.zones;
    const block = zones?.[0]?.['coverMix'] as
      | { forageKgHa: number; stage: string; terminationWindow: unknown }
      | undefined;
    expect(block?.forageKgHa).toBeGreaterThan(0);
    expect(block?.stage).toBeDefined();
    expect(block?.terminationWindow).toBeDefined();
  });

  test('positive: observation emits a cover termination alert in the window', () => {
    const {
      buildObservation,
    } = require('../../../src/farmbench/engine/observe.ts');
    const state = zonedCoverState(400);
    const inWindow: FarmState = {
      ...state,
      clock: { ...state.clock, day: 100 },
    };
    const alerts = buildObservation(inWindow).alerts;
    expect(
      alerts.some((alert) => alert.id.endsWith(':cover_terminate_ready')),
    ).toBe(true);
  });
});

describe('F6 cover_mix has a calibrated water-stress Ky entry', () => {
  test('positive: cover_mix resolves to its own Ky band', () => {
    expect(waterStressCropIdFor('cover_mix')).toBe('cover_mix');
    expect(WATER_STRESS_KY.cover_mix.overall).toBeGreaterThan(0);
  });
});

describe('F7 the cover blend is priced from the catalog seed row', () => {
  test('positive: catalog seed_cost_cents_ac drives the provisional seed cost', () => {
    const crop = findCropDefinition(requireCatalog().crops, 'cover_mix');
    if (crop === undefined) throw new Error('no cover_mix');
    expect(crop.seed_cost_cents_ac).toBe(8835);
    expect(
      provisionalCropSeedCostCents({
        annualYieldPerAcre: 0,
        referencePriceCentsPerUnit: 0,
        acres: 40,
        populationFactor: 1,
        publishedSeedCostCentsPerAcre: crop.seed_cost_cents_ac,
      }),
    ).toBe(8835 * 40);
  });

  test('positive: a seeded cover order prices its seed from the lot value', () => {
    const tool = findTool('plant_field');
    if (tool === undefined) throw new Error('plant_field missing');
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    const seedUnits = 93 * field.acres;
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-CM-SEED',
          productId: 'seed-cover_mix',
          quantity: seedUnits * 2,
          unit: 'lb',
          valueCents: Math.round(seedUnits * 95),
        } as unknown as FarmState['inventory'][number],
      ],
    };
    const result = tool.invoke(
      state,
      { fieldId: field.id, cropId: 'cover_mix', seedUnits },
      { catalog: requireCatalog() },
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    const effect = result.state.workOrders.at(-1)?.effectData as
      | { seedExpenseCents?: number }
      | undefined;
    expect(effect?.seedExpenseCents ?? 0).toBeGreaterThan(0);
  });
});

describe('F8 zoned harvest refuses an unpriced cover', () => {
  test('positive: a mature zoned cover returns UNPRICED_CROP', () => {
    const tool = findTool('harvest_field');
    if (tool === undefined) throw new Error('harvest_field missing');
    const state = zonedCoverState(750);
    const result = tool.invoke(
      state,
      { fieldId: state.fields[0]?.id },
      { catalog: requireCatalog() },
    );
    expect(result.code).toBe('UNPRICED_CROP');
    expect(result.state).toBe(state);
  });
});

describe('F9 terminate_crop exposes residueFate', () => {
  test('positive: residueFate=removed forfeits the nitrogen credit', () => {
    const before = wholeFieldCoverState(750);
    const field = before.fields[0];
    if (field === undefined) throw new Error('no field');
    const order = {
      ...terminateOrder(before, field.id),
      effectData: { kind: 'terminate_crop', residueFate: 'removed' },
    } as unknown as WorkOrderState;
    const after = applyFieldOperationCompletion(before, order, before.clock);
    expect(after.fields[0]?.soil.nitrogenKgHa).toBe(field.soil.nitrogenKgHa);
  });

  test('positive: the tool carries residueFate onto the work order', () => {
    const tool = findTool('terminate_crop');
    if (tool === undefined) throw new Error('terminate_crop missing');
    const state = wholeFieldCoverState(750);
    const result = tool.invoke(
      state,
      { fieldId: state.fields[0]?.id, residueFate: 'removed' },
      { catalog: requireCatalog() },
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    const effect = result.state.workOrders.at(-1)?.effectData as
      | { residueFate?: string }
      | undefined;
    expect(effect?.residueFate).toBe('removed');
  });
});

describe('F10 zone fallback constants match the cover_mix catalog row', () => {
  test('positive: base temp 0 and 38 lb/ac legume credit', () => {
    expect(ZONE_GDD_BASE_C['cover_mix']).toBe(0);
    expect(LEGUME_N_CREDIT_LB_AC['cover_mix']).toBe(38);
  });
});

describe('F11 / F12 cover_mix guide publishes species components and cover stages', () => {
  test('positive: field status publishes the three blend components', () => {
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('get_field_status missing');
    const state = wholeFieldCoverState(400);
    const result = tool.invoke(
      state,
      { fieldId: state.fields[0]?.id },
      { catalog: requireCatalog() },
    );
    const block = (
      result.data as { fields: readonly Record<string, unknown>[] }
    ).fields[0]?.['coverMix'] as
      | { components?: readonly unknown[] }
      | undefined;
    expect(block?.components?.length).toBe(3);
  });

  test('positive: crop guide publishes the cover stage ladder', () => {
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('get_crop_guide missing');
    const state = buildStartingState(requireCatalog());
    const result = tool.invoke(
      state,
      { crop: 'cover_mix' },
      { catalog: requireCatalog() },
    );
    const bulletin = (
      result.data as { bulletin?: { stages?: readonly string[] } }
    ).bulletin;
    expect(bulletin?.stages).toEqual([
      'interseeded',
      'emergence',
      'vegetative_biomass',
      'winter_dormancy',
      'spring_regrowth',
      'terminated',
    ]);
  });
});

describe('F13 service-credit watermark and history credit are validated', () => {
  test('negative: a posted year without a ledger memo is rejected', () => {
    const state = wholeFieldCoverState(0);
    const field = state.fields[0];
    if (field === undefined) throw new Error('no field');
    const forged: FarmState = {
      ...state,
      fields: [{ ...field, serviceCreditPostedYearIndex: 0 }],
    };
    expect(() => assertStateInvariants(forged)).toThrow();
  });

  test('positive: the posted year with a matching memo passes', () => {
    const before = wholeFieldCoverState(750);
    const field = before.fields[0];
    if (field === undefined) throw new Error('no field');
    const after = applyFieldOperationCompletion(
      before,
      terminateOrder(before, field.id),
      before.clock,
    );
    expect(() => assertStateInvariants(after)).not.toThrow();
    expect(
      after.fields[0]?.fieldHistory?.some(
        (entry) =>
          entry.cropId === 'cover_mix' &&
          entry.nitrogenCreditLbAc !== undefined,
      ),
    ).toBe(true);
  });

  test('negative: an unsellable cover lot in inventory is rejected', () => {
    const state = wholeFieldCoverState(0);
    const baseLot = state.inventory[0];
    if (baseLot === undefined) throw new Error('no inventory lot');
    const forged: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          ...baseLot,
          id: 'L-FORGED-COVER',
          productId: 'cover_mix',
        },
      ],
    };
    expect(() => assertStateInvariants(forged)).toThrow();
  });
});
