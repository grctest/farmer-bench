/** V3 W1c regressions: revisioned plans, quantized lots, receiving points and storage guards. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { recordBinEntry } from '../../../src/farmbench/engine/bin-entry.ts';
import {
  advanceStoredCropQuality,
  grainGradeAfterStorageDays,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { dryGrainLot } from '../../../src/farmbench/engine/drying.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  farmPlanVariance,
  latestFarmPlan,
  recordFarmPlan,
} from '../../../src/farmbench/engine/farm-plan.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  buildPostharvestLine,
  processHarvestLot,
} from '../../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  assertStateInvariants,
  ELEVATOR_RECEIVING_STRUCTURE_ID,
} from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  InventoryLotState,
} from '../../../src/farmbench/engine/state/types.ts';
import { binSpoilageLossBu } from '../../../src/farmbench/engine/storage-logistics.ts';
import {
  buildProcessingLine,
  processValueAddedBatch,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#v3-w1c-fixes]]
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function wealthy(): FarmState {
  const state = base();
  return {
    ...state,
    finance: { ...state.finance, cashCents: 100_000_000 },
  };
}

function withLot(state: FarmState, lot: InventoryLotState): FarmState {
  return { ...state, inventory: [...state.inventory, lot] };
}

describe('v3 W1c regressions', () => {
  test('a plan amendment is a valid revision and survives a phase close', async () => {
    const run = await createRun({ seed: 'v3-farm-plan-amend' });
    const session = createSession(run);
    const filing = await invokeTool(session, 'record_farm_plan', {
      plannedRevenueCents: 1_000_000,
      plannedExpenseCents: 600_000,
      capitalIntentCents: 0,
      acreageByEnterprise: { corn: 40 },
    });
    expect(filing.code).toBe('OK');
    const firstId = (filing.data as { plan: { id: string } }).plan.id;
    const amendment = await invokeTool(session, 'record_farm_plan', {
      plannedRevenueCents: 1_200_000,
      plannedExpenseCents: 700_000,
      capitalIntentCents: 0,
      acreageByEnterprise: { corn: 40 },
      amend: true,
    });
    expect(amendment.code).toBe('OK');
    const amended = (
      amendment.data as {
        plan: { id: string; revision: number; supersedes: string };
      }
    ).plan;
    expect(amended.revision).toBe(1);
    expect(amended.supersedes).toBe(firstId);
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
    expect(latestFarmPlan(session.run.state)?.id).toBe(amended.id);
    expect(farmPlanVariance(session.run.state, amended.id)?.planId).toBe(
      amended.id,
    );
    await invokeTool(session, 'end_phase');
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
    const plans = session.run.state.extendedSystems?.farmPlan?.plans ?? [];
    expect(plans.filter((plan) => plan.supersedes === undefined)).toHaveLength(
      1,
    );
  });

  test('malformed amendment chains stay invalid', () => {
    const state = base();
    const filed = recordFarmPlan(
      state,
      {
        plannedRevenueCents: 1_000,
        plannedExpenseCents: 500,
        capitalIntentCents: 0,
      },
      state.clock,
    );
    expect(filed.ok).toBe(true);
    if (!filed.ok) throw new TypeError('filing failed');
    const bad = {
      ...filed.state,
      extendedSystems: {
        ...filed.state.extendedSystems,
        farmPlan: {
          plans: [
            ...(filed.state.extendedSystems?.farmPlan?.plans ?? []),
            {
              ...filed.data.plan,
              id: 'FARMPLAN-BAD',
              revision: 1,
              supersedes: 'MISSING',
            },
          ],
        },
      },
    } as unknown as FarmState;
    expect(() => assertStateInvariants(bad)).toThrow();
  });

  test('finished lots and consumed quantities are whole kilograms', () => {
    const built = buildProcessingLine(wealthy(), 'cheese', wealthy().clock);
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError('build failed');
    const state = withLot(built.state, {
      id: 'LOT-MILK-CHEESE',
      productId: 'milk',
      quantity: 121,
      unit: 'kg',
      valueCents: 500_000,
    });
    const processed = processValueAddedBatch(
      state,
      built.data.id,
      'LOT-MILK-CHEESE',
      state.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('processing failed');
    const finished = processed.state.inventory.find((lot) =>
      lot.id.startsWith('VAL-LOT-'),
    );
    expect(finished).toBeDefined();
    if (finished === undefined) throw new TypeError('no finished lot');
    expect(Number.isSafeInteger(finished.quantity)).toBe(true);
    expect(finished.quantity).toBe(Math.round(120 * 0.11));
    const source = processed.state.inventory.find(
      (lot) => lot.id === 'LOT-MILK-CHEESE',
    );
    expect(Number.isSafeInteger(source?.quantity ?? NaN)).toBe(true);
    expect(() => assertStateInvariants(processed.state)).not.toThrow();
  });

  test('a pre-existing fractional kg lot is consumed whole without corrupting state', () => {
    const built = buildProcessingLine(wealthy(), 'cheese', wealthy().clock);
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError('build failed');
    const state = withLot(built.state, {
      id: 'LOT-MILK-FRAC',
      productId: 'milk',
      quantity: 99.79,
      unit: 'kg',
      valueCents: 500_000,
    });
    const processed = processValueAddedBatch(
      state,
      built.data.id,
      'LOT-MILK-FRAC',
      state.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('processing failed');
    expect(
      processed.state.inventory.some((lot) => lot.id === 'LOT-MILK-FRAC'),
    ).toBe(false);
    const finished = processed.state.inventory.find((lot) =>
      lot.id.startsWith('VAL-LOT-'),
    );
    expect(Number.isSafeInteger(finished?.quantity ?? NaN)).toBe(true);
    expect(() => assertStateInvariants(processed.state)).not.toThrow();
  });

  test('post-harvest grading rounds lots and preserves full line capital in NAV', () => {
    const built = buildPostharvestLine(wealthy(), 'wash_pack', base().clock);
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError('build failed');
    const line = built.state.structures.find((s) => s.id.startsWith('POST-'));
    expect(line?.resaleValueCents).toBe(1_200_000);
    const state = withLot(built.state, {
      id: 'LOT-VEG',
      productId: 'potato',
      quantity: 1001,
      unit: 'kg',
      valueCents: 400_400,
    });
    const result = processHarvestLot(state, 'LOT-VEG', 'POST-0-1', state.clock);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError('grading failed');
    const graded = result.state.inventory.find(
      (lot) => lot.id === 'LOT-VEG-GRADED',
    );
    expect(Number.isSafeInteger(graded?.quantity ?? NaN)).toBe(true);
    expect(graded?.quantity).toBe(Math.round(1001 * 0.97));
    expect(() => assertStateInvariants(result.state)).not.toThrow();
  });

  test('drying writes a whole-bushel quantity and regrades high moisture', () => {
    const lot: InventoryLotState = {
      id: 'LOT-WET',
      productId: 'corn',
      quantity: 1000,
      unit: 'bu',
      moisturePct: 20,
      grade: 'high moisture',
      valueCents: 450_000,
    };
    const dried = dryGrainLot(lot, 13, 8);
    expect(Number.isSafeInteger(dried.lot.quantity)).toBe(true);
    expect(dried.lot.grade).toBe('US No. 1');
    const state = withLot(base(), dried.lot);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('a lot at the elevator receiving point is not a missing structure', () => {
    expect(ELEVATOR_RECEIVING_STRUCTURE_ID).toBe('elevator');
    const state = withLot(base(), {
      id: 'LOT-ELEV',
      productId: 'corn',
      quantity: 800,
      unit: 'bu',
      valueCents: 320_000,
      storageStructureId: 'elevator',
    });
    expect(
      state.inventory.some((lot) => lot.storageStructureId === 'elevator'),
    ).toBe(true);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('bin entry ignores unknown lots and clamps caller risk', () => {
    const state = base();
    expect(
      recordBinEntry(
        state,
        {
          lotId: 'BOGUS-LOT',
          allowed: false,
          reasons: [],
          dustFireRiskIndex: 90,
        },
        state.clock,
      ),
    ).toBe(state);
    const withKnown = withLot(state, {
      id: 'LOT-BIN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
    });
    const recorded = recordBinEntry(
      withKnown,
      {
        lotId: 'LOT-BIN',
        allowed: true,
        reasons: [],
        dustFireRiskIndex: 500,
      },
      withKnown.clock,
    );
    expect(recorded.extendedSystems?.binEntries?.[0]?.dustFireRiskIndex).toBe(
      100,
    );
    expect(() => assertStateInvariants(recorded)).not.toThrow();
  });

  test('co-op capital calls never collide on a stale scheduled-item length', async () => {
    const run = await createRun({ seed: 'v3-coop-call' });
    const state = run.state;
    const extended = state.extendedSystems as Record<string, unknown>;
    extended['coop'] = { equityCents: 1_000_000 };
    const ledger = postLedgerEntry(state.ledger, state.clock, 'Co-op equity', [
      { accountId: 'coop_equity', direction: 'debit', amountCents: 1_000_000 },
      { accountId: 'cash', direction: 'credit', amountCents: 1_000_000 },
    ]);
    (state as { ledger: unknown }).ledger = ledger;
    (state as { finance: { cashCents: number } }).finance = {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    };
    (state as { scheduled: unknown }).scheduled = [
      {
        id: `COOPCALL-${state.clock.yearIndex}-${state.clock.day}-2`,
        dueDay: state.clock.day,
        kind: 'coop_capital_call',
        amountCents: 1000,
      },
    ];
    const session = createSession(run);
    const called = await invokeTool(session, 'schedule_coop_capital_call', {
      callPct: 0.1,
    });
    expect(called.code).toBe('OK');
    expect(
      new Set(session.run.state.scheduled.map((item) => item.id)).size,
    ).toBe(session.run.state.scheduled.length);
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
  });

  test('co-op capital calls reject fractional due dates', async () => {
    const run = await createRun({ seed: 'v3-coop-call-dates' });
    (run.state.extendedSystems as Record<string, unknown>)['coop'] = {
      equityCents: 1_000_000,
    };
    const session = createSession(run);
    const rejected = await invokeTool(session, 'schedule_coop_capital_call', {
      callPct: 0.1,
      dueDay: 1.5,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
  });

  test('aerate moves moisture toward equilibrium and posts fan energy', async () => {
    const run = await createRun({ seed: 'v3-aerate' });
    const session = createSession(run);
    (session.run as { state: FarmState }).state = withLot(session.run.state, {
      id: 'LOT-AIR',
      productId: 'corn',
      quantity: 500,
      unit: 'bu',
      moisturePct: 22,
      grade: 'high moisture',
      valueCents: 200_000,
      storageStructureId: 'grain_bin_hopper',
    });
    const aerated = await invokeTool(session, 'manage_storage', {
      action: 'aerate',
      lotId: 'LOT-AIR',
      airTemperatureC: 20,
      relativeHumidityPct: 50,
      airflowHours: 24,
    });
    expect(aerated.code).toBe('OK');
    const lot = session.run.state.inventory.find(
      (item) => item.id === 'LOT-AIR',
    );
    expect(lot?.moisturePct).toBeLessThan(22);
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
  });

  test('late root storage restarts the holding clock at cellaring entry', async () => {
    const run = await createRun({ seed: 'v3-root-store' });
    const session = createSession(run);
    (session.run as { state: FarmState }).state = withLot(session.run.state, {
      id: 'LOT-ROOT-LATE',
      productId: 'potato',
      quantity: 3708,
      unit: 'cwt',
      valueCents: 1_000_000,
      storageQuality: {
        cropId: 'potato',
        storability: 0.86,
        storedYearIndex: 0,
        storedDay: 154,
        storageLossPct: 0.33,
        curingDays: 20,
      },
    });
    const entryDay = session.run.state.clock.day;
    const stored = await invokeTool(session, 'store_root_crop', {
      lotId: 'LOT-ROOT-LATE',
    });
    expect(stored.code).toBe('OK');
    const lot = session.run.state.inventory.find(
      (item) => item.id === 'LOT-ROOT-LATE',
    );
    expect(lot?.storageQuality?.storedDay).toBe(entryDay);
    expect(lot?.storageQuality?.harvestDay).toBe(154);
    expect(lot?.storageQuality?.storageLossPct).toBe(0.33);
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
  });

  test('bin spoilage economics combine prep and mixing into whole bushels', () => {
    const segregated = binSpoilageLossBu(10_000, 30, 0.001, 0.6, 0);
    const blended = binSpoilageLossBu(10_000, 30, 0.001, 0.6, 0.12);
    expect(Number.isSafeInteger(segregated)).toBe(true);
    expect(Number.isSafeInteger(blended)).toBe(true);
    expect(blended).toBeGreaterThan(segregated);
    expect(() => binSpoilageLossBu(1_000, 1, 0.01, 1, 0.5)).toThrow(RangeError);
  });

  test('grain grades age in storage and specialty labels do not', () => {
    expect(grainGradeAfterStorageDays('US No. 1', 90)).toBe('US No. 2');
    expect(grainGradeAfterStorageDays('US No. 2', 300)).toBe('sample');
    expect(grainGradeAfterStorageDays('artisan', 300)).toBe('artisan');
    const state = withLot(base(), {
      id: 'LOT-AGE',
      productId: 'corn',
      quantity: 1000,
      unit: 'bu',
      valueCents: 400_000,
      grade: 'US No. 1',
      storageQuality: {
        storability: 0.9,
        storedYearIndex: 0,
        storedDay: 1,
        storageLossPct: 0,
      },
    });
    const later = { ...state, clock: { ...state.clock, day: 100 } };
    const aged = advanceStoredCropQuality(state.inventory, later.clock);
    expect(aged.find((lot) => lot.id === 'LOT-AGE')?.grade).toBe('US No. 2');
    expect(() =>
      assertStateInvariants({ ...later, inventory: aged }),
    ).not.toThrow();
  });
});
