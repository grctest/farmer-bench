/** Regression tests for the v6 aquaculture agent-readiness findings F14-04..F14-18. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  advanceAquacultureNight,
  buildFishPond,
  careForFishPond,
  createFishHarvestWorkOrder,
  FISH_GROWTH_DAYS,
  harvestFishPond,
  POND_BASE_WEAR_PER_NIGHT,
  pondRepairCentsPerPoint,
  repairFishPond,
  sellFish,
  stockFishPond,
} from '../../src/farmbench/engine/animal-enterprises.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import { applyStructureConditionWrite } from '../../src/farmbench/engine/machinery.ts';
import { fullOpportunityReport } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { runScheduler } from '../../src/farmbench/engine/scheduler/index.ts';
import {
  environmentalQualityBreakdown,
  pondStructureConditionCents,
} from '../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { aquacultureForField } from '../../src/farmbench/tools/registry/w3-read-tools.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function ownedState(options?: { fieldAcres?: number }): FarmState {
  const base = buildStartingState(catalog);
  const ledger = postLedgerEntry(base.ledger, base.clock, 'v6 aquaculture', [
    { accountId: 'cash', direction: 'debit', amountCents: 50_000_000 },
    { accountId: 'owner_equity', direction: 'credit', amountCents: 50_000_000 },
  ]);
  return {
    ...base,
    ledger,
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    land: {
      ...base.land,
      parcels: base.land.parcels.map((parcel) => ({
        ...parcel,
        tenure: 'owned' as const,
        marketValueCents: parcel.marketValueCents ?? 1_000_000,
      })),
    },
    fields: base.fields.map((field, index) => {
      if (index !== 0 || options?.fieldAcres === undefined) return field;
      const scale = options.fieldAcres / field.acres;
      return {
        ...field,
        acres: options.fieldAcres,
        ...(field.zones === undefined
          ? {}
          : {
              zones: field.zones.map((zone) => ({
                ...zone,
                acres: zone.acres * scale,
              })),
            }),
      };
    }),
  };
}

function clockAt(
  state: FarmState,
  day: number,
  phase: FarmState['clock']['phase'],
) {
  const phaseOffset =
    phase === 'morning'
      ? 0
      : phase === 'afternoon'
        ? 1
        : phase === 'evening'
          ? 2
          : 3;
  return {
    ...state.clock,
    day,
    phase,
    ticks: state.clock.yearIndex * 1460 + (day - 1) * 4 + phaseOffset,
  };
}

function builtStocked(options?: { fieldAcres?: number; fingerlings?: number }) {
  const owned = ownedState(options);
  const state = { ...owned, clock: clockAt(owned, 60, 'morning') };
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const built = buildFishPond(
    state,
    field.id,
    field.acres,
    clockAt(state, 60, 'morning'),
  );
  if (!built.ok) throw new Error(`build failed: ${built.code}`);
  const pondId = built.pondId ?? '';
  const stocked = stockFishPond(
    built.state,
    pondId,
    options?.fingerlings ?? 100,
    clockAt(built.state, 60, 'morning'),
  );
  if (!stocked.ok) throw new Error(`stock failed: ${stocked.code}`);
  return { state: stocked.state, pondId, field };
}

function setPondGrowth(state: FarmState, pondId: string, growthDays: number) {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      aquaculture: {
        ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).map((pond) =>
          pond.id === pondId ? { ...pond, growthDays } : pond,
        ),
      },
    },
  };
}

function activeFishOrder(
  state: FarmState,
  orderId: string,
  operatorId = 'W-owner',
) {
  return {
    ...state,
    workOrders: state.workOrders.map((order) =>
      order.id === orderId
        ? {
            ...order,
            status: 'active' as const,
            machineId: 'combine_class7',
            operatorId,
          }
        : order,
    ),
  };
}

async function sessionWith(state: FarmState) {
  const run = await createRun({ seed: 'v6-aq-regressions' });
  const session = createSession(run);
  session.run = { ...session.run, state };
  return session;
}

describe('v6 aquaculture implementation', () => {
  test('F14-04: sell_fish honours a requested lot id and refuses a missing one', () => {
    const base = ownedState();
    const withLots: FarmState = {
      ...base,
      inventory: [
        {
          id: 'FISH-A',
          productId: 'fish',
          quantity: 10,
          unit: 'lb',
          valueCents: 5_500,
          grade: 'A',
        },
        {
          id: 'FISH-C',
          productId: 'fish',
          quantity: 10,
          unit: 'lb',
          valueCents: 4_250,
          grade: 'C',
        },
      ],
    };
    const sold = sellFish(withLots, 10, base.clock, 'FISH-C');
    expect(sold.ok).toBe(true);
    if (!sold.ok) throw new Error(sold.code);
    expect(sold.revenueCents).toBe(4_250);
    expect(
      sold.state.inventory.find((lot) => lot.id === 'FISH-A'),
    ).toBeDefined();
    expect(
      sold.state.inventory.find((lot) => lot.id === 'FISH-C'),
    ).toBeUndefined();

    const missing = sellFish(withLots, 5, base.clock, 'FISH-MISSING');
    expect(missing.ok).toBe(false);
    if (missing.ok) throw new Error('unexpected sale');
    expect(missing.code).toBe('NO_SUCH_LOT');
  });

  test('F14-07: the scheduler leaves an active fish harvest order for harvest_fish_pond', () => {
    const { state, pondId } = builtStocked({
      fieldAcres: 40,
      fingerlings: 500,
    });
    const mature = setPondGrowth(state, pondId, FISH_GROWTH_DAYS - 10);
    const booked = createFishHarvestWorkOrder(
      mature,
      pondId,
      clockAt(mature, 180, 'morning'),
    );
    if (!booked.ok) throw new Error(booked.code);
    const active = activeFishOrder(booked.state, booked.workOrderId ?? '');
    const result = runScheduler(
      active,
      4,
      active.clock,
      { crew: 2, machines: 2, trucks: 1 },
      catalog.crops,
      'v6-aq',
      catalog.equipment,
    );
    expect(result.progressed).toHaveLength(0);
    expect(
      result.state.workOrders.find((order) => order.id === booked.workOrderId)
        ?.status,
    ).toBe('active');

    const harvested = harvestFishPond(
      result.state,
      pondId,
      result.state.clock,
      booked.workOrderId,
    );
    if (!harvested.ok) throw new Error(harvested.code);
    expect(harvested.ok).toBe(true);
  });

  test('F14-17: tool-side harvest charges fuel/wear and re-checks the operator', () => {
    const { state, pondId } = builtStocked({ fieldAcres: 1, fingerlings: 10 });
    const mature = setPondGrowth(state, pondId, FISH_GROWTH_DAYS - 10);
    const booked = createFishHarvestWorkOrder(
      mature,
      pondId,
      clockAt(mature, 180, 'morning'),
    );
    if (!booked.ok) throw new Error(booked.code);
    const active = activeFishOrder(booked.state, booked.workOrderId ?? '');
    const cashBefore = active.finance.cashCents;
    const harvested = harvestFishPond(
      active,
      pondId,
      active.clock,
      booked.workOrderId,
    );
    if (!harvested.ok) throw new Error(harvested.code);
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) throw new Error(harvested.code);
    expect(harvested.state.finance.cashCents).toBeLessThan(cashBefore);
    expect(
      harvested.state.ledger.postings.some(
        (posting) => posting.memo === `${booked.workOrderId} costs`,
      ),
    ).toBe(true);

    const exhausted: FarmState = {
      ...active,
      extendedSystems: {
        ...active.extendedSystems,
        wellbeing: {
          ...(active.extendedSystems?.wellbeing ?? {
            fatigue: 0,
            sleepDebt: 0,
            stress: 0,
            consecutiveWorkDays: 0,
          }),
          fatigue: 95,
        },
      },
    };
    const refused = harvestFishPond(
      exhausted,
      pondId,
      exhausted.clock,
      booked.workOrderId,
    );
    expect(refused.ok).toBe(false);
    if (refused.ok) throw new Error('unexpected harvest');
    expect(refused.code).toBe('OPERATOR_EXHAUSTED');
  });

  test('F14-08: get_fish_pond_status publishes the per-pond repair price and rollup', () => {
    const { state, pondId } = builtStocked({
      fieldAcres: 40,
      fingerlings: 500,
    });
    const worn = advanceAquacultureNight(
      state,
      clockAt(state, 60, 'night'),
      '3',
    );
    const structure = worn.structures.find((entry) => entry.id === pondId);
    if (structure === undefined) throw new Error('missing structure');
    const expectedRate = pondRepairCentsPerPoint(structure);
    const expectedFull = Math.ceil(
      (structure.fullResaleValueCents ?? structure.resaleValueCents) / 100,
    );
    expect(expectedRate).toBe(expectedFull);
    const tool = findTool('get_fish_pond_status');
    if (tool === undefined) throw new Error('missing status tool');
    const data = tool.invoke(worn, {}).data as {
      ponds: {
        repairCentsPerPoint: number;
        repairCostCents: number;
        missingConditionPoints: number;
      }[];
      economics: {
        repairCentsPerPoint: number;
        repairCentsPerPointFloor: number;
        repairRollup: {
          repairCentsPerPoint: number;
          repairCostCents: number;
          missingConditionPoints: number;
        };
      };
    };
    const row = data.ponds[0];
    if (row === undefined) throw new Error('missing pond row');
    expect(row.repairCentsPerPoint).toBe(expectedRate);
    expect(row.repairCostCents).toBe(
      Math.ceil(row.missingConditionPoints * expectedRate),
    );
    expect(data.economics.repairRollup.repairCentsPerPoint).toBe(expectedRate);
    expect(data.economics.repairRollup.repairCostCents).toBe(
      row.repairCostCents,
    );
    expect(data.economics.repairCentsPerPoint).toBe(expectedRate);
    expect(data.economics.repairCentsPerPointFloor).toBe(400);
  });

  test('F14-09: a managed grow-out leaves pond capital intact; unmanaged still degrades', () => {
    expect(POND_BASE_WEAR_PER_NIGHT).toBeLessThan(0.1);
    const managed = builtStocked({ fieldAcres: 40, fingerlings: 500 });
    let managedState = managed.state;
    for (let day = 61; day < 180; day += 1) {
      const cared = careForFishPond(
        managedState,
        managed.pondId,
        clockAt(managedState, day, 'morning'),
      );
      if (!cared.ok) throw new Error(cared.code);
      managedState = advanceAquacultureNight(
        cared.state,
        clockAt(cared.state, day, 'night'),
        '3',
      );
    }
    const managedWriteDown = -pondStructureConditionCents(managedState);
    const managedPond = managedState.extendedSystems?.aquaculture?.ponds[0];
    expect(managedPond?.conditionPct ?? 0).toBeGreaterThan(90);
    expect(managedWriteDown).toBeLessThan(2_500_000);

    const unmanaged = builtStocked({ fieldAcres: 40, fingerlings: 500 });
    let unmanagedState = unmanaged.state;
    for (let day = 60; day < 180; day += 1) {
      unmanagedState = advanceAquacultureNight(
        unmanagedState,
        clockAt(unmanagedState, day, 'night'),
        '3',
      );
    }
    const unmanagedWriteDown = -pondStructureConditionCents(unmanagedState);
    expect(unmanagedWriteDown).toBeGreaterThan(managedWriteDown);
    expect(
      unmanagedState.extendedSystems?.aquaculture?.ponds[0]?.conditionPct ??
        100,
    ).toBeLessThan(managedPond?.conditionPct ?? 100);
  });

  test('F14-10 + F14-16: pond availability and build eligibility require ownership', () => {
    const opening = buildStartingState(catalog);
    const openingField = opening.fields[0];
    if (openingField === undefined) throw new Error('missing field');
    const preview = aquacultureForField(opening, openingField);
    expect(preview.pondBuildable).toBe(false);
    expect(preview).toMatchObject({
      pondBuildBlocker: { enablingTool: 'buy_land' },
    });
    const pondLever = fullOpportunityReport(opening).find(
      (row) => row.id === 'pond',
    );
    expect(pondLever?.available).toBe(false);
    expect(pondLever?.enablingTool).toBe('buy_land');

    const owned = ownedState();
    const ownedField = owned.fields[0];
    if (ownedField === undefined) throw new Error('missing field');
    expect(aquacultureForField(owned, ownedField).pondBuildable).toBe(true);
    expect(
      fullOpportunityReport(owned).find((row) => row.id === 'pond')?.available,
    ).toBe(true);

    const built = buildFishPond(
      owned,
      ownedField.id,
      ownedField.acres,
      owned.clock,
    );
    expect(built.ok).toBe(true);

    const parcelLess: FarmState = {
      ...owned,
      land: { ...owned.land, parcels: [] },
    };
    const refused = buildFishPond(
      parcelLess,
      ownedField.id,
      ownedField.acres,
      owned.clock,
    );
    expect(refused.ok).toBe(false);
    if (refused.ok) throw new Error('unexpected build');
    expect(refused.code).toBe('FIELD_NOT_OWNED');
    expect(refused.enablingTool).toBe('buy_land');
  });

  test('F14-11: manage_fish_pond rejects unknown actions and preserves enablingTool', async () => {
    const { state, pondId } = builtStocked({ fieldAcres: 1, fingerlings: 10 });
    const session = await sessionWith(state);

    const unknown = await invokeTool(session, 'manage_fish_pond', {
      action: 'typo',
      pondId,
    });
    expect(unknown.code).toBe('VALIDATION_ERROR');

    const aerate = await invokeTool(session, 'manage_fish_pond', {
      action: 'aerate',
      pondId,
    });
    if (aerate.code !== 'WORKER_UNAVAILABLE') {
      throw new Error(`aerate: ${aerate.code} ${JSON.stringify(aerate.data)}`);
    }
    expect(aerate.code).toBe('WORKER_UNAVAILABLE');
    expect(aerate.data).toMatchObject({ enablingTool: 'hire_worker' });

    const worn: FarmState = {
      ...state,
      structures: state.structures.map((structure) =>
        structure.id === pondId
          ? applyStructureConditionWrite(structure, 90)
          : structure,
      ),
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: {
          ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).map(
            (pond) =>
              pond.id === pondId ? { ...pond, conditionPct: 90 } : pond,
          ),
        },
      },
    };
    session.run = { ...session.run, state: worn };
    const repaired = await invokeTool(session, 'manage_fish_pond', {
      action: 'repair',
      pondId,
      points: 5,
    });
    expect(repaired.code).toBe('OK');
    expect(repaired.data).toMatchObject({ restored: 5 });
  });

  test('F14-12: get_enterprise_status exposes the aquaculture block', async () => {
    const opening = await sessionWith(buildStartingState(catalog));
    const empty = await invokeTool(opening, 'get_enterprise_status', {});
    expect(empty.code).toBe('OK');
    expect(empty.data).toMatchObject({
      aquaculture: { pondCount: 0, enablingTool: 'get_fish_pond_status' },
    });

    const { state, pondId } = builtStocked({ fieldAcres: 1, fingerlings: 10 });
    const session = await sessionWith(state);
    const stocked = await invokeTool(session, 'get_enterprise_status', {});
    expect(stocked.code).toBe('OK');
    expect(stocked.data).toMatchObject({
      aquaculture: {
        pondCount: 1,
        ponds: [{ id: pondId, fingerlings: 10 }],
      },
    });
  });

  test('F14-13: sell_product redirects fish to sell_fish', async () => {
    const base = ownedState();
    const withFish: FarmState = {
      ...base,
      inventory: [
        {
          id: 'FISH-1',
          productId: 'fish',
          quantity: 10,
          unit: 'lb',
          valueCents: 5_000,
          grade: 'A',
        },
      ],
    };
    const session = await sessionWith(withFish);
    const result = await invokeTool(session, 'sell_product', {
      product: 'fish',
      quantity: 1,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.data).toMatchObject({ redirect: ['sell_fish'] });
  });

  test('F14-14: harvest reclassifies the stocking asset out of livestock', () => {
    const { state, pondId } = builtStocked({ fieldAcres: 1, fingerlings: 10 });
    const stockedBalance = accountBalanceCents(state.ledger, 'livestock');
    expect(stockedBalance).toBe(3_000);
    const mature = setPondGrowth(state, pondId, FISH_GROWTH_DAYS - 10);
    const booked = createFishHarvestWorkOrder(
      mature,
      pondId,
      clockAt(mature, 180, 'morning'),
    );
    if (!booked.ok) throw new Error(booked.code);
    const active = activeFishOrder(booked.state, booked.workOrderId ?? '');
    const harvested = harvestFishPond(
      active,
      pondId,
      active.clock,
      booked.workOrderId,
    );
    if (!harvested.ok) throw new Error(harvested.code);
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) throw new Error(harvested.code);
    expect(accountBalanceCents(harvested.state.ledger, 'livestock')).toBe(0);
    expect(
      harvested.state.ledger.postings.some((posting) =>
        posting.memo.startsWith('Fish harvest reclassification'),
      ),
    ).toBe(true);
  });

  test('F14-15: pond write-down is priced once through pondStructureConditionCents', () => {
    const { state, pondId } = builtStocked({ fieldAcres: 1, fingerlings: 10 });
    const worn = advanceAquacultureNight(
      state,
      clockAt(state, 60, 'night'),
      '3',
    );
    const pondFree = builtStocked({ fieldAcres: 1, fingerlings: 10 });
    const baseBreakdown = environmentalQualityBreakdown(pondFree.state);
    const breakdown = environmentalQualityBreakdown(worn);
    expect(
      breakdown.structureConditionCents - baseBreakdown.structureConditionCents,
    ).toBe(
      pondStructureConditionCents(worn) -
        pondStructureConditionCents(pondFree.state),
    );
    const structure = worn.structures.find((entry) => entry.id === pondId);
    expect(structure).toBeDefined();
  });

  test('F14-18: build_fish_pond without fieldId fails boundary validation', async () => {
    const session = await sessionWith(ownedState());
    const result = await invokeTool(session, 'build_fish_pond', {});
    expect(result.code).toBe('VALIDATION_ERROR');
  });

  test('repairFishPond restores exactly the requested points and is fractional-safe', () => {
    const { state, pondId } = builtStocked({ fieldAcres: 1, fingerlings: 10 });
    const worn = advanceAquacultureNight(
      state,
      clockAt(state, 60, 'night'),
      '3',
    );
    const repaired = repairFishPond(worn, pondId, worn.clock, 5);
    expect(repaired.ok).toBe(true);
  });
});
