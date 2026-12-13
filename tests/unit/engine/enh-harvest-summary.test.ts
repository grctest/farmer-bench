/** Harvest summary persistence: one bounded record per field/crop-year, replay-safe, retained across rollover. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advancePhase,
  clockAtTick,
  type SimClock,
} from '../../../src/farmbench/engine/clock.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  createRun,
  restoreRun,
  stateHash,
} from '../../../src/farmbench/engine/facade.ts';
import {
  HARVEST_SUMMARY_RETENTION_YEARS,
  upsertHarvestSummary,
} from '../../../src/farmbench/engine/harvest-summary.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HarvestSummaryRecord,
} from '../../../src/farmbench/engine/state/types.ts';
import { harvestLogisticsToolEntries } from '../../../src/farmbench/tools/registry/harvest-logistics.ts';

const catalog = await loadCatalogBundle();

function standFor(
  cropId: string,
  yieldUnit = 'bu',
  yieldPotentialPerAcre = 180,
) {
  return {
    ...createCropStand({
      cropId,
      baseTempC: 10,
      gddTarget: 1_444,
      plantingDay: 90,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre,
      yieldUnit,
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 50,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature' as const,
    gddAccrued: 1_444,
  };
}

function orderFor(
  state: FarmState,
  fieldId: string,
  cropId: string,
): WorkOrderState {
  return {
    id: `WO-${cropId}-HARVEST`,
    operation: 'harvest',
    fieldId,
    acres: state.fields.find((field) => field.id === fieldId)?.acres ?? 0,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'harvest_crop', cropId },
  };
}

async function harvestCorn(
  options: { readonly clock?: SimClock; readonly seed?: string } = {},
) {
  const run = await createRun({
    seed: options.seed ?? 'harvest-summary',
    catalog,
  });
  const field = run.state.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const stateClock = options.clock ?? run.state.clock;
  const completedClock = options.clock ?? {
    ...run.state.clock,
    phase: 'afternoon' as const,
  };
  const state: FarmState = {
    ...run.state,
    clock: stateClock,
    fields: [{ ...field, cropStand: standFor('corn') }],
  };
  const completed = applyCropWorkOrderCompletion(
    state,
    orderFor(state, field.id, 'corn'),
    catalog.crops,
    completedClock,
    catalog.grainHandling,
    run.seed,
  );
  return { run, field, state, completed };
}

function summaryInput(record: HarvestSummaryRecord) {
  return {
    fieldId: record.fieldId,
    cropId: record.cropId,
    yearIndex: record.yearIndex,
    day: record.day,
    orderId: record.lastOrderId,
    acres: record.acres,
    bushels: record.bushels,
    quantity: record.quantity,
    unit: record.unit,
    moisturePct: record.moisturePct,
    grade: record.grade,
    ...(record.testWeightLbPerBu === undefined
      ? {}
      : { testWeightLbPerBu: record.testWeightLbPerBu }),
    revenueCents: record.revenueCents,
    costCents: record.costCents,
  };
}

function statusReadout(state: FarmState) {
  const tool = harvestLogisticsToolEntries[0]?.tool;
  if (tool === undefined) throw new Error('missing manage_harvest tool');
  const result = tool.invoke(state, { action: 'status' });
  if (result.code !== 'OK') throw new Error(`status failed: ${result.code}`);
  return result.data as {
    readonly harvestSummaries?: readonly HarvestSummaryRecord[];
    readonly harvestSummaryRetentionYears?: number;
  };
}

// @lat: [[crops#Yield and harvest#Harvest summaries]]
describe('harvest summary persistence', () => {
  test('a harvest writes exactly one bounded summary', async () => {
    const { run, field, completed } = await harvestCorn();
    // Old saves carry no key at all; the seam is additive optional state.
    expect(run.state.harvestSummaries).toBeUndefined();
    expect(() => assertStateInvariants(run.state)).not.toThrow();

    const summaries = completed.harvestSummaries ?? [];
    expect(summaries).toHaveLength(1);
    const record = summaries[0];
    if (record === undefined) throw new Error('missing summary');
    expect(record).toMatchObject({
      fieldId: field.id,
      cropId: 'corn',
      yearIndex: 0,
      day: completed.clock.day,
      acres: field.acres,
      unit: 'bu',
      completions: 1,
      lastOrderId: 'WO-corn-HARVEST',
    });
    expect(record.bushels).toBeGreaterThan(0);
    expect(record.quantity).toBeGreaterThan(0);
    expect(record.revenueCents).toBeGreaterThan(0);
    expect(record.costCents).toBeGreaterThan(0);
    expect(record.netCents).toBe(record.revenueCents - record.costCents);
    expect(() => assertStateInvariants(completed)).not.toThrow();
  });

  test('a replay does not duplicate the row', async () => {
    const { completed } = await harvestCorn();
    const summaries = completed.harvestSummaries ?? [];
    const record = summaries[0];
    if (record === undefined) throw new Error('missing summary');
    const replayed = upsertHarvestSummary(summaries, summaryInput(record));
    expect(replayed).toBe(summaries);
    expect(replayed).toHaveLength(1);

    // A different completion for the same crop-year aggregates into the row.
    const nextCut = upsertHarvestSummary(summaries, {
      ...summaryInput(record),
      orderId: 'WO-corn-HARVEST-2',
      day: record.day + 10,
      bushels: 5,
      quantity: 5,
      revenueCents: 100,
      costCents: 20,
    });
    expect(nextCut).toHaveLength(1);
    expect(nextCut[0]?.completions).toBe(2);
    expect(nextCut[0]?.lastOrderId).toBe('WO-corn-HARVEST-2');
  });

  test('save and restore read the summary identically', async () => {
    const { run, completed } = await harvestCorn({ seed: 'harvest-restore' });
    const restored = await restoreRun({
      seed: run.seed,
      state: completed,
      catalogHash: run.catalogHash,
      catalog,
    });
    expect(restored.state.harvestSummaries).toEqual(completed.harvestSummaries);
    expect(stateHash(restored.state)).toBe(stateHash(completed));
    expect(statusReadout(restored.state).harvestSummaries).toEqual(
      completed.harvestSummaries,
    );
  });

  test('a December harvest is retained after rollover', async () => {
    // Day 365 afternoon of crop year 0: the last interactive harvest window.
    const decemberClock = clockAtTick(365 * 4 - 3);
    expect(decemberClock).toMatchObject({
      yearIndex: 0,
      day: 365,
      phase: 'afternoon',
    });
    const { completed } = await harvestCorn({ clock: decemberClock });
    const december = completed.harvestSummaries?.[0];
    expect(december?.yearIndex).toBe(0);
    expect(december?.day).toBe(365);

    let rolled = completed;
    while (rolled.clock.yearIndex === 0) {
      rolled = { ...rolled, clock: advancePhase(rolled.clock) };
    }
    expect(rolled.clock).toMatchObject({
      yearIndex: 1,
      day: 1,
      phase: 'morning',
    });
    expect(() => assertStateInvariants(rolled)).not.toThrow();
    const recap = statusReadout(rolled);
    expect(recap.harvestSummaries?.map((record) => record.yearIndex)).toEqual([
      0,
    ]);
    expect(recap.harvestSummaryRetentionYears).toBe(
      HARVEST_SUMMARY_RETENTION_YEARS,
    );
  });

  test('retention keeps only the most recent four crop years', async () => {
    const { completed } = await harvestCorn();
    const record = completed.harvestSummaries?.[0];
    if (record === undefined) throw new Error('missing summary');
    let series = completed.harvestSummaries ?? [];
    for (let year = 1; year <= HARVEST_SUMMARY_RETENTION_YEARS; year += 1) {
      series = upsertHarvestSummary(series, {
        ...summaryInput(record),
        yearIndex: year,
        orderId: `WO-year-${year}`,
      });
    }
    expect(series.map((entry) => entry.yearIndex)).toEqual([1, 2, 3, 4]);
  });

  test('the invariant rejects a corrupt record', async () => {
    const { completed } = await harvestCorn();
    const record = completed.harvestSummaries?.[0];
    if (record === undefined) throw new Error('missing summary');

    const negativeRevenue: FarmState = {
      ...completed,
      harvestSummaries: [
        {
          ...record,
          revenueCents: -1,
          netCents: -1 - record.costCents,
        },
      ],
    };
    expect(() => assertStateInvariants(negativeRevenue)).toThrow(
      /harvest summary/,
    );

    const duplicated: FarmState = {
      ...completed,
      harvestSummaries: [record, record],
    };
    expect(() => assertStateInvariants(duplicated)).toThrow(
      /harvest summary.*duplicated/,
    );
  });
});
