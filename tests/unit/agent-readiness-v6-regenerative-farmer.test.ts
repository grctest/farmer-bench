/** v6 regenerative no-till / cover-crop farmer regressions: F22-01..F22-07. */
// @lat: [[crops#Crops and soil#Intercropping and polyculture]]
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { applyFieldOperationCompletion } from '../../src/farmbench/engine/crop-operations.ts';
import {
  cropPlanLedgerVariance,
  latestCropPlan,
  recordCropPlan,
} from '../../src/farmbench/engine/crop-plan.ts';
import { applyEffects } from '../../src/farmbench/engine/effects.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { harvestToInventory } from '../../src/farmbench/engine/harvest.ts';
import {
  companionSeedCostCentsPerAcre,
  plantIntercrop,
  terminateIntercrop,
} from '../../src/farmbench/engine/intercropping.ts';
import { postLedgerEntry } from '../../src/farmbench/engine/ledger.ts';
import { sellSpotLot } from '../../src/farmbench/engine/markets.ts';
import type { CropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  applySoilAmendment,
  MAX_AMENDMENTS_PER_FIELD,
  pruneExpiredAmendments,
} from '../../src/farmbench/engine/soil-amendments.ts';
import type { FieldState } from '../../src/farmbench/engine/state/field-state.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/state/work-order-state.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { exportToolSchemas } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function fieldOf(state: FarmState): FieldState {
  const field = state.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new Error('missing field');
  return field;
}

describe('F22-01 field-scoped postings reach plan ledger variance', () => {
  test('amendment and companion seed postings are attributed and farm-level postings are not', () => {
    const state = base();
    const planResult = recordCropPlan(
      state,
      {
        fieldId: FIELD,
        cropId: 'corn',
        plannedAcres: 40,
        targetYieldBuPerAcre: 180,
        seedCostCentsPerAcre: 3000,
        fertilizerCostCentsPerAcre: 4000,
        chemicalCostCentsPerAcre: 2000,
        expectedPriceCentsPerBu: 600,
      },
      state.clock,
    );
    if (!planResult.ok) throw new Error('plan failed');
    const amended = applySoilAmendment(
      planResult.state,
      FIELD,
      'compost',
      planResult.state.clock,
    );
    if (!amended.ok) throw new Error('amendment failed');
    const planted = plantIntercrop(
      amended.state,
      FIELD,
      'clover',
      amended.state.clock,
      catalog.products,
    );
    if (!planted.ok) throw new Error('intercrop failed');
    const variance = cropPlanLedgerVariance(planResult.plan, planted.state);
    const expectedAmend = Math.round(40 * 4200);
    const expectedSeed = Math.round(40 * 3200);
    expect(variance.realizedCostCents).toBe(expectedAmend + expectedSeed);
    expect(variance.realizedCostCents).toBeGreaterThan(0);

    // Farm-level expense (loan interest) is not attributed to the field.
    const farmPosted = {
      ...planted.state,
      ledger: postLedgerEntry(
        planted.state.ledger,
        planted.state.clock,
        'Loan interest',
        [
          { accountId: 'interest', direction: 'debit', amountCents: 12_345 },
          { accountId: 'cash', direction: 'credit', amountCents: 12_345 },
        ],
      ),
    };
    const afterFarmPost = cropPlanLedgerVariance(planResult.plan, farmPosted);
    expect(afterFarmPost.realizedCostCents).toBe(variance.realizedCostCents);
    expect(afterFarmPost.untaggedCostsCents).toBeGreaterThanOrEqual(12_345);
  });

  test('a harvested lot carries field provenance and its sale is field-attributed', () => {
    const state = base();
    const planResult = recordCropPlan(
      state,
      {
        fieldId: FIELD,
        cropId: 'corn',
        plannedAcres: 40,
        targetYieldBuPerAcre: 180,
        seedCostCentsPerAcre: 3000,
        fertilizerCostCentsPerAcre: 4000,
        chemicalCostCentsPerAcre: 2000,
        expectedPriceCentsPerBu: 600,
      },
      state.clock,
    );
    if (!planResult.ok) throw new Error('plan failed');
    const lot = harvestToInventory({
      id: 'L-REG-TEST',
      cropId: 'corn',
      fieldId: FIELD,
      harvestedQuantity: 1000,
      unit: 'bu',
      valueCentsPerUnit: 500,
      moisturePct: 15,
      testWeight: 56,
    });
    expect(lot.fieldId).toBe(FIELD);
    const withLot = {
      ...planResult.state,
      inventory: [...planResult.state.inventory, lot],
    };
    const sale = sellSpotLot(
      withLot,
      'L-REG-TEST',
      'corn',
      100,
      500,
      withLot.clock,
      0,
      100,
      'Spot sale: corn',
      'cash',
      false,
      true,
      500,
    );
    const salePosting = sale.state.ledger.postings.at(-1);
    expect(salePosting?.fieldId).toBe(FIELD);
    const variance = cropPlanLedgerVariance(planResult.plan, sale.state);
    expect(variance.realizedRevenueCents).toBe(50_000);
  });

  test('post effects carry field attribution for seed settlement', () => {
    const state = base();
    const before = state.ledger.postings.length;
    const next = applyEffects(state, [
      {
        type: 'post',
        memo: 'Crop seed use test',
        fieldId: FIELD,
        entries: [
          { accountId: 'seed', direction: 'debit', amountCents: 1_000 },
          { accountId: 'inventory', direction: 'credit', amountCents: 1_000 },
        ],
      },
    ]);
    expect(next.ledger.postings.length).toBe(before + 1);
    expect(next.ledger.postings.at(-1)?.fieldId).toBe(FIELD);
  });
});

describe('F22-B graze-then-terminate scales the cover N and residue', () => {
  test('fresh clover pays the full credit while grazed biomass pays proportionally less', () => {
    const state = base();
    const fresh = plantIntercrop(
      state,
      FIELD,
      'clover',
      state.clock,
      catalog.products,
    );
    if (!fresh.ok) throw new Error('plant failed');
    // A companion starts as seed; grow it to its forage ceiling first.
    const freshGrown = {
      ...fresh.state,
      fields: fresh.state.fields.map((field) =>
        field.id === FIELD ? { ...field, forageKgHa: 2400 } : field,
      ),
    };
    const clock = { ...fresh.state.clock, day: fresh.state.clock.day + 30 };
    const full = terminateIntercrop(freshGrown, FIELD, clock);
    if (!full.ok) throw new Error('terminate failed');
    expect(full.data.nitrogenKgHa).toBe(55);
    expect(full.data.residueKgHa).toBe(Math.round(2400 * 0.6));

    const grazed = {
      ...freshGrown,
      fields: freshGrown.fields.map((field) =>
        field.id === FIELD ? { ...field, forageKgHa: 800 } : field,
      ),
    };
    const grazedEnd = terminateIntercrop(grazed, FIELD, clock);
    if (!grazedEnd.ok) throw new Error('terminate failed');
    expect(grazedEnd.data.nitrogenKgHa ?? 0).toBeLessThan(55);
    expect(grazedEnd.data.nitrogenKgHa).toBe(24);
    expect(grazedEnd.data.residueKgHa).toBe(Math.round(800 * 0.6));
  });
});

describe('F22-02 record_crop_plan exposes the amend replan flag', () => {
  test('exported schema lists amend and tillageSystem', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'record_crop_plan',
    );
    const properties = schema?.inputSchema.properties as
      | Record<string, unknown>
      | undefined;
    expect(properties?.amend).toBeDefined();
    expect(properties?.tillageSystem).toBeDefined();
  });

  test('amend:true before any plan is refused; after a plan it increments revision', async () => {
    const run = await createRun({ seed: 'regenerative-amend' });
    const session = createSession(run);
    const basePlan = {
      fieldId: FIELD,
      cropId: 'corn',
      plannedAcres: 40,
      targetYieldBuPerAcre: 180,
      seedCostCentsPerAcre: 3000,
      fertilizerCostCentsPerAcre: 4000,
      chemicalCostCentsPerAcre: 2000,
      expectedPriceCentsPerBu: 600,
    };
    const refused = await invokeTool(session, 'record_crop_plan', {
      ...basePlan,
      amend: true,
    });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    const first = await invokeTool(session, 'record_crop_plan', basePlan);
    expect(first.code).toBe('OK');
    const amended = await invokeTool(session, 'record_crop_plan', {
      ...basePlan,
      amend: true,
    });
    expect(amended.code).toBe('OK');
    const plan = (amended.data as { plan: { revision: number } }).plan;
    expect(plan.revision).toBe(1);
  });
});

describe('F22-04 expired amendments are pruned so the lifetime cap is not permanent', () => {
  test('six expired records are pruned and a new application succeeds', () => {
    const state = base();
    const expired = Array.from(
      { length: MAX_AMENDMENTS_PER_FIELD },
      (_, index) => ({
        id: `AM-OLD-${index}`,
        amendmentId: 'compost',
        appliedYearIndex: 0,
        appliedDay: 1,
        untilDay: 100,
        durationDays: 60,
      }),
    );
    const withExpired: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD ? { ...field, amendments: expired } : field,
      ),
    };
    const clock = { ...state.clock, yearIndex: 2, day: 100 };
    const pruned = pruneExpiredAmendments(withExpired, clock);
    expect(fieldOf(pruned).amendments).toHaveLength(0);
    const applied = applySoilAmendment(
      { ...withExpired, clock },
      FIELD,
      'compost',
      clock,
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new Error('apply failed');
    expect(fieldOf(applied.state).amendments?.length ?? 0).toBeLessThanOrEqual(
      MAX_AMENDMENTS_PER_FIELD,
    );
  });

  test('six active records still refuse', () => {
    const state = base();
    const active = Array.from(
      { length: MAX_AMENDMENTS_PER_FIELD },
      (_, index) => ({
        id: `AM-LIVE-${index}`,
        amendmentId: 'compost',
        appliedYearIndex: state.clock.yearIndex,
        appliedDay: state.clock.day,
        untilDay: 365,
        durationDays: 365,
      }),
    );
    const full: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD ? { ...field, amendments: active } : field,
      ),
    };
    expect(applySoilAmendment(full, FIELD, 'compost', state.clock)).toEqual({
      ok: false,
      code: 'RECORD_CAP_EXCEEDED',
    });
  });
});

describe('F22-05 latestCropPlan is crop-year scoped', () => {
  test('a year-1 revision-2 plan does not shadow the year-2 filing', () => {
    const state = base();
    const plan = {
      fieldId: FIELD,
      cropId: 'corn',
      plannedAcres: 40,
      targetYieldBuPerAcre: 180,
      seedCostCentsPerAcre: 3000,
      fertilizerCostCentsPerAcre: 4000,
      chemicalCostCentsPerAcre: 2000,
      expectedPriceCentsPerBu: 600,
    };
    const year1First = recordCropPlan(state, plan, state.clock);
    if (!year1First.ok) throw new Error('plan failed');
    const year1Second = recordCropPlan(year1First.state, plan, state.clock);
    if (!year1Second.ok) throw new Error('plan failed');
    expect(year1Second.plan.revision).toBe(1);
    const year1Third = recordCropPlan(year1Second.state, plan, state.clock);
    if (!year1Third.ok) throw new Error('plan failed');
    expect(year1Third.plan.revision).toBe(2);

    const year2Clock = { ...state.clock, yearIndex: 1, day: 1 };
    const year2 = recordCropPlan(year1Third.state, plan, year2Clock);
    if (!year2.ok) throw new Error('plan failed');
    const atYear2 = { ...year2.state, clock: year2Clock };
    expect(latestCropPlan(atYear2, FIELD)?.id).toBe(year2.plan.id);
    // Without a year-2 filing, no prior-year plan leaks into the current year.
    const atYear2Before = { ...year1Third.state, clock: year2Clock };
    expect(latestCropPlan(atYear2Before, FIELD)).toBeUndefined();
  });
});

describe('F22-06 a till pass terminates a standing cover stand', () => {
  test('till on a cover_mix stand removes the stand and banks the biomass N', () => {
    const state = base();
    const stand = {
      cropId: 'cover_mix',
      stage: 'mature',
      plantingDay: 90,
      plantingYear: 0,
      yieldPotentialPerAcre: 0,
      yieldUnit: 'bu',
      cumulativeQuality: 1,
      gddAccrued: 750,
      gddTarget: 750,
    } as unknown as CropStand;
    const withCover: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? { ...field, cropStand: stand, forageKgHa: 4000 }
          : field,
      ),
    };
    const nitrogenBefore = fieldOf(withCover).soil.nitrogenKgHa;
    const order = {
      id: 'WO-REG-TILL',
      operation: 'till',
      fieldId: FIELD,
      acres: fieldOf(withCover).acres,
      status: 'complete',
      effectData: { kind: 'till_soil', depthCm: 10, passes: 1 },
    } as unknown as WorkOrderState;
    const next = applyFieldOperationCompletion(withCover, order, state.clock);
    expect(fieldOf(next).cropStand).toBeUndefined();
    expect(fieldOf(next).soil.nitrogenKgHa).toBeGreaterThan(nitrogenBefore);
    const creditPosting = next.ledger.postings.find((posting) =>
      posting.memo.startsWith('cover_mix soil service credit'),
    );
    expect(creditPosting?.fieldId).toBe(FIELD);
  });
});

describe('F22-07 companion ids are catalog seed products', () => {
  test('catalog publishes seed products and plant_intercrop quotes them', async () => {
    for (const id of ['clover', 'vetch', 'cereal_rye', 'oats_nurse'] as const) {
      const product = catalog.products.products.find(
        (candidate) => candidate.id === `seed-${id}`,
      );
      expect(product).toBeDefined();
      expect(product?.base_price.unit).toBe('acre');
      expect(companionSeedCostCentsPerAcre(id, catalog.products)).toBe(
        product?.base_price.amount_cents,
      );
    }
    const run = await createRun({ seed: 'regenerative-catalog-2' });
    const session = createSession(run);
    const ordered = await invokeTool(session, 'order_input', {
      product: 'seed-clover',
      quantity: 40,
    });
    expect(ordered.code).toBe('OK');
  });
});
