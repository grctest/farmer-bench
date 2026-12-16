/** Acceptance regressions for baler_hay_equipment findings (BALER-001..019). */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { machineryLeaseNight } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import {
  advanceForageNight,
  applyForageWorkOrderCompletion,
  FORAGE_CROPS,
  FORAGE_STORAGE_CAPACITY_KG,
  forageAlerts,
  forageBaleBlockedNotice,
  forageBaleQualityFactor,
  forageCutWindow,
  isForageBaleBlockedResult,
} from '../../../src/farmbench/engine/forage.ts';
import {
  GROUNDED_CONDITION,
  machineWorkRateFactor,
  withRecomputedResale,
} from '../../../src/farmbench/engine/machinery.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createSchedulerSystem } from '../../../src/farmbench/engine/scheduler/index.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-baler-hay-equipment]]
const catalog = await loadCatalogBundle();
const SEED = 'baler-test';
const catalogView = { machines: catalog.equipment.machines };

/** Opening farm state. */
function baseState(): FarmState {
  return buildStartingState(catalog);
}

/** Tool result payload. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Source text for static regressions on published-intent fixes. */
function source(relativePath: string): string {
  return readFileSync(
    new URL(`../../../src/farmbench/${relativePath}`, import.meta.url),
    'utf8',
  );
}

/** State with one windrow on the first field. */
function withWindrow(
  state: FarmState,
  moisturePct: number,
  status: 'curing' | 'ready' = 'ready',
): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      forage: {
        fields: [
          {
            fieldId: field.id,
            cropId: 'alfalfa',
            cutYearIndex: state.clock.yearIndex,
            cutDay: Math.max(0, state.clock.day - 5),
            moisturePct,
            qualityPct: 90,
            rainHits: 0,
            status,
          },
        ],
        lots: [],
        tests: [],
      },
    },
  };
}

/** Completed forage work order used to drive the completion handler directly. */
function forageOrder(state: FarmState, storageId = 'barn'): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    id: 'WO-BALER-TEST',
    operation: 'bale_forage',
    fieldId: field.id,
    acres: 2,
    machineId: 'M-BALER',
    operatorId: 'W-owner',
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 1,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'forage_field',
      operation: 'bale_forage',
      cropId: 'alfalfa',
      storageId,
    },
  };
}

/** Bales a windrow through the engine completion path. */
function bale(state: FarmState, storageId = 'barn'): FarmState {
  return applyForageWorkOrderCompletion(
    state,
    forageOrder(state, storageId),
    {
      kind: 'forage_field',
      operation: 'bale_forage',
      cropId: 'alfalfa',
      storageId,
    },
    state.clock,
    SEED,
  );
}

/** Removes stamped tank fields so a machine has no on-board fuel capacity. */
function withoutTank(machine: MachineState): MachineState {
  const copy = { ...machine } as Record<string, unknown>;
  delete copy['fuelCapacityL'];
  delete copy['fuelTankL'];
  return copy as unknown as MachineState;
}

describe('BALER-001 bale binding requires the baler and its power floor', () => {
  const balerOrder = (state: FarmState): WorkOrderState => ({
    ...forageOrder(state),
    operation: 'bale_forage',
  });

  test('positive: tractor plus the 75-hp baler attachment is legal', () => {
    const state = baseState();
    const tractor = state.machinery.machines.find(
      (m) => m.equipmentId === 'utility_tractor_75',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const verdict = machineCapabilityVerdict(
      state,
      balerOrder(state),
      { ...tractor, attachmentId: 'baler_hay_equipment' },
      catalogView,
    );
    expect(verdict.ok).toBe(true);
  });

  test('negative: a tractor without the baler cannot bale', () => {
    const state = baseState();
    const tractor = state.machinery.machines.find(
      (m) => m.equipmentId === 'utility_tractor_75',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const verdict = machineCapabilityVerdict(
      state,
      balerOrder(state),
      withoutTank(tractor),
      catalogView,
    );
    expect(verdict.ok).toBe(false);
  });
});

describe('BALER-003 wet bales carry a real nightly combustion consequence', () => {
  test('positive: a wet lot loses quantity with a balanced loss posting and alert', () => {
    const base = withWindrow(baseState(), 21);
    const baled = bale(base);
    const lot = baled.extendedSystems?.forage?.lots[0];
    expect(lot?.combustionRiskPct).toBeGreaterThan(0);
    expect(forageAlerts(baled).some((a) => a.id.includes('combustion'))).toBe(
      true,
    );

    const night: FarmState = {
      ...baled,
      notices: [],
      extendedSystems: {
        ...baled.extendedSystems,
        forage: {
          fields: baled.extendedSystems?.forage?.fields ?? [],
          lots: (baled.extendedSystems?.forage?.lots ?? []).map((item) =>
            item.id === lot?.id
              ? { ...item, moisturePct: 26, combustionRiskPct: 100 }
              : item,
          ),
          tests: baled.extendedSystems?.forage?.tests ?? [],
        },
      },
      clock: { ...baled.clock, day: baled.clock.day + 1 },
    };
    const after = advanceForageNight(night, night.clock, SEED);
    const held = after.inventory.find((i) => i.id === lot?.inventoryLotId);
    expect(held?.quantity ?? 0).toBeLessThan(lot?.quantityKg ?? 0);
    const lossPostings = after.ledger.postings.filter((p) =>
      p.memo.includes('combustion loss'),
    );
    expect(lossPostings).toHaveLength(1);
    expect(lossPostings[0]?.entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ accountId: 'losses', direction: 'debit' }),
        expect.objectContaining({
          accountId: 'inventory',
          direction: 'credit',
        }),
      ]),
    );
    const notice = after.notices.find((n) => n.code === 'FORAGE_COMBUSTION');
    expect(notice?.message).toContain('manage_forage');
    expect(notice?.message).toContain('sell_forage');
  });

  test('negative: a dry lot has zero risk, no loss posting and no combustion notice', () => {
    const base = withWindrow(baseState(), 18);
    const baled = bale(base);
    expect(baled.extendedSystems?.forage?.lots[0]?.combustionRiskPct).toBe(0);
    const night: FarmState = {
      ...baled,
      notices: [],
      clock: { ...baled.clock, day: baled.clock.day + 1 },
    };
    const after = advanceForageNight(night, night.clock, SEED);
    expect(
      after.ledger.postings.some((p) => p.memo.includes('combustion loss')),
    ).toBe(false);
    expect(after.notices.some((n) => n.code === 'FORAGE_COMBUSTION')).toBe(
      false,
    );
  });
});

describe('BALER-010 bale intake is capacity-gated', () => {
  test('negative: a full barn refuses with no lot, no windrow consumption and no debit', () => {
    const base = withWindrow(baseState(), 18);
    const fieldId = base.fields[0]?.id ?? '';
    const full: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        forage: {
          fields: base.extendedSystems?.forage?.fields ?? [],
          lots: [
            {
              id: 'FORAGE-FULL',
              inventoryLotId: 'L-FORAGE-FULL',
              fieldId,
              cropId: 'alfalfa',
              storageId: 'barn',
              harvestedYearIndex: base.clock.yearIndex,
              harvestedDay: base.clock.day,
              moisturePct: 18,
              qualityPct: 90,
              quantityKg: FORAGE_STORAGE_CAPACITY_KG.barn,
              valueCentsPerKg: 18,
              depleted: false,
            },
          ],
          tests: [],
        },
      },
    };
    const after = bale(full);
    expect(after.extendedSystems?.forage?.lots).toHaveLength(1);
    expect(after.extendedSystems?.forage?.fields[0]?.status).toBe('ready');
    expect(after.ledger.postings).toHaveLength(full.ledger.postings.length);
    expect(after.notices.some((n) => n.code === 'FORAGE_BALE_BLOCKED')).toBe(
      true,
    );
    expect(after.notices.some((n) => n.message.includes('STORAGE_FULL'))).toBe(
      true,
    );
    expect(after.notices.some((n) => n.message.includes('field'))).toBe(true);
  });

  test('positive: a barn with room mints the lot and consumes capacity', () => {
    const base = withWindrow(baseState(), 18);
    const after = bale(base);
    expect(after.extendedSystems?.forage?.lots).toHaveLength(1);
    expect(after.extendedSystems?.forage?.fields[0]?.status).toBe('baled');
    expect(after.inventory.some((i) => i.id.startsWith('L-FORAGE-'))).toBe(
      true,
    );
  });
});

describe('BALER-011 the cut-window helper has a live status consumer', () => {
  test('positive: three dry forecast days advise cutting with an enabling tool', () => {
    const state = baseState();
    const forecast = [15, 16, 17].map((day) => dailyWeather(SEED, day));
    expect(forageCutWindow(forecast).canCut).toBe(true);
    const tool = findTool('manage_forage');
    if (tool === undefined) throw new Error('manage_forage missing');
    const staged = withWindrow(state, 24);
    const result = tool.invoke(
      { ...staged, clock: { ...staged.clock, day: 15 } },
      { action: 'status' },
      { seed: SEED, catalog },
    );
    expect(dataOf(result)['cutWindow']).toMatchObject({
      canCut: true,
      enablingTool: 'manage_forage',
      operation: 'mow_forage',
    });
  });

  test('negative: rain in the window defers mowing; no windrow emits no advice', () => {
    const forecast = [1, 2, 3].map((day) => dailyWeather(SEED, day));
    expect(forageCutWindow(forecast).canCut).toBe(false);
    const tool = findTool('manage_forage');
    if (tool === undefined) throw new Error('manage_forage missing');
    const staged = withWindrow(baseState(), 24);
    const rainy = tool.invoke(
      { ...staged, clock: { ...staged.clock, day: 1 } },
      { action: 'status' },
      { seed: SEED, catalog },
    );
    expect(dataOf(rainy)['cutWindow']).toMatchObject({ deferred: true });
    const empty = tool.invoke(
      baseState(),
      { action: 'status' },
      { seed: SEED },
    );
    expect(dataOf(empty)['cutWindow']).toBeUndefined();
  });
});

describe('BALER-012 generic bale work orders need the forage enabling tool', () => {
  test('negative: start_work_order cannot create a forage-less bale order', () => {
    const tool = findTool('start_work_order');
    if (tool === undefined) throw new Error('start_work_order missing');
    const state = baseState();
    const result = tool.invoke(
      state,
      { operation: 'bale_forage', fieldId: state.fields[0]?.id ?? '' },
      { catalog },
    );
    expect(result.code).toBe('ENABLING_TOOL_REQUIRED');
    expect(dataOf(result)['enablingTool']).toBe('manage_forage');
    expect(result.state.workOrders).toHaveLength(0);
  });

  test('positive: manage_forage schedule supplies the forage_field plan', () => {
    const tool = findTool('manage_forage');
    if (tool === undefined) throw new Error('manage_forage missing');
    const state = baseState();
    const result = tool.invoke(
      state,
      {
        action: 'schedule',
        operation: 'bale_forage',
        fieldId: state.fields[0]?.id ?? '',
        storageId: 'barn',
      },
      { catalog },
    );
    expect(result.code).toBe('OK');
    expect(result.state.workOrders[0]?.effectData?.kind).toBe('forage_field');
  });
});

describe('BALER-014 implements have no phantom fuel tank', () => {
  test('negative: refuel refuses a baler with no on-board tank', () => {
    const tool = findTool('refuel');
    if (tool === undefined) throw new Error('refuel missing');
    const state = baseState();
    const tractor = state.machinery.machines.find(
      (m) => m.equipmentId === 'utility_tractor_75',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const baler: MachineState = {
      ...withoutTank(tractor),
      machineId: 'M-BALER',
      equipmentId: 'baler_hay_equipment',
    };
    const staged: FarmState = {
      ...state,
      machinery: { machines: [...state.machinery.machines, baler] },
    };
    const result = tool.invoke(
      staged,
      { machineId: 'M-BALER', litres: 50 },
      { catalog },
    );
    expect(result.code).toBe('POWER_UNIT_REQUIRED');
    expect(result.state).toBe(staged);
    expect(
      result.state.machinery.machines.find((m) => m.machineId === 'M-BALER')
        ?.fuelCapacityL,
    ).toBeUndefined();
  });

  test('positive: the tractor power unit still refuels', () => {
    const tool = findTool('refuel');
    if (tool === undefined) throw new Error('refuel missing');
    const state = baseState();
    const tractor = state.machinery.machines.find(
      (m) => m.equipmentId === 'utility_tractor_75',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const drained: FarmState = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((m) =>
          m.machineId === tractor.machineId ? { ...m, fuelTankL: 0 } : m,
        ),
      },
    };
    const result = tool.invoke(
      drained,
      { machineId: tractor.machineId, litres: 50, source: 'pump' },
      { catalog },
    );
    expect(result.code).toBe('OK');
  });
});

describe('BALER-015 published moisture bands match the status readout', () => {
  test('positive/negative: catalog bands drive band-specific cure advice', () => {
    expect([...FORAGE_CROPS.alfalfa.safeMoistureBandPct]).toEqual([15, 18]);
    expect([...FORAGE_CROPS.alfalfa.cutMoistureBandPct]).toEqual([20, 30]);
    const tool = findTool('manage_forage');
    if (tool === undefined) throw new Error('manage_forage missing');
    const result = tool.invoke(
      withWindrow(baseState(), 19),
      { action: 'status' },
      { catalog },
    );
    const windrow = (
      dataOf(result)['windrows'] as Record<string, unknown>[]
    )[0];
    expect([
      ...((windrow?.['safeMoistureBandPct'] as number[] | undefined) ?? []),
    ]).toEqual([15, 18]);
    expect(String(windrow?.['moistureBandReason'])).toContain('above');
    expect(String(windrow?.['cureAdvice'])).toContain('15-18%');
  });
});

describe('BALER-016/017/018 published schemas and intents', () => {
  test('buy_machine and lease_machine accept documented option aliases', () => {
    const fallbacks = JSON.parse(
      readFileSync(
        new URL(
          '../../../src/farmbench/tools/input-schema-fallbacks.json',
          import.meta.url,
        ),
        'utf8',
      ),
    ) as { readonly tools: Record<string, readonly string[]> };
    for (const name of ['buy_machine', 'lease_machine']) {
      const keys = fallbacks.tools[name] ?? [];
      expect(keys).toContain('options');
      expect(keys).toContain('optionIds');
      expect(keys).toContain('option_ids');
    }
  });

  test('work rate is zero below the grounded threshold; grounded gate binds', () => {
    expect(machineWorkRateFactor(70)).toBe(1);
    expect(machineWorkRateFactor(GROUNDED_CONDITION)).toBe(0.8);
    expect(machineWorkRateFactor(GROUNDED_CONDITION - 1)).toBe(0);
    expect(source('engine/machinery.ts')).toContain(
      'has rate 0 — it cannot progress at all',
    );
  });

  test('the auction relist fee timing is published in the tool description', () => {
    expect(source('tools/registry/machinery-auction.ts')).toContain(
      'was already posted by settle_machine_auction',
    );
  });
});

describe('BALER-004/005/006/007/008 already-applied fixes stay covered', () => {
  test('004: catalog width beats a caller-supplied baler width override', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const residue: FarmState = {
      ...state,
      fields: state.fields.map((item) =>
        item.id === field.id ? { ...item, residueKgHa: 3_000 } : item,
      ),
    };
    const args = {
      fieldId: field.id,
      attachmentId: 'baler_hay_equipment',
      implementWidthM: 1000,
      speedKmh: 1000,
    };
    const ignored = createOperationWorkOrder(
      residue,
      'bale_straw',
      args,
      undefined,
      { equipment: catalog.equipment },
    );
    const clean = createOperationWorkOrder(
      residue,
      'bale_straw',
      { fieldId: field.id, attachmentId: 'baler_hay_equipment' },
      undefined,
      { equipment: catalog.equipment },
    );
    expect(ignored.code).toBe('OK');
    expect(dataOf(ignored)['ignoredArgs']).toEqual(
      expect.arrayContaining(['implementWidthM', 'speedKmh']),
    );
    expect(Number(dataOf(ignored)['areaRateAcH'])).toBe(
      Number(dataOf(clean)['areaRateAcH']),
    );
  });

  test('005: a docked bale sells at its stored value, not the catalog price', () => {
    const tool = findTool('sell_forage');
    if (tool === undefined) throw new Error('sell_forage missing');
    const state = baseState();
    const staged: FarmState = {
      ...state,
      market: {
        ...(state.market as NonNullable<FarmState['market']>),
        pricesCents: {
          ...(state.market?.pricesCents ?? {}),
          hay: 18,
        },
      },
      inventory: [
        {
          id: 'L-HAY-DOCKED',
          productId: 'hay',
          quantity: 100,
          unit: 'kg',
          valueCents: 900,
        },
      ],
    };
    const cheap = tool.invoke(
      staged,
      { product: 'hay', lotId: 'L-HAY-DOCKED', quantityKg: 100 },
      { catalog },
    );
    expect(cheap.code).toBe('OK');
    expect(Number(dataOf(cheap)['priceCentsPerKg'])).toBeLessThan(18);
    const labelled = tool.invoke(
      staged,
      {
        product: 'hay',
        lotId: 'L-HAY-DOCKED',
        quantityKg: 100,
        price: 99_999,
      },
      { catalog },
    );
    expect(Number(dataOf(labelled)['priceCentsPerKg'])).toBe(
      Number(dataOf(cheap)['priceCentsPerKg']),
    );
  });

  test('006: resale recomputes from the full-condition basis on every write', () => {
    const state = baseState();
    const tractor = state.machinery.machines.find(
      (m) => m.equipmentId === 'utility_tractor_75',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const worn = withRecomputedResale(tractor, tractor.condition - 10);
    expect(worn.resaleValueCents).toBeLessThan(tractor.resaleValueCents);
    expect(worn.fullConditionValueCents).toBe(tractor.fullConditionValueCents);
    expect(source('engine/machinery-system.ts')).toContain(
      '...withRecomputedResale(machine, condition)',
    );
  });

  test('007: a leased machine leaves the fleet on its expiry day', () => {
    const state = baseState();
    const tractor = state.machinery.machines.find(
      (m) => m.equipmentId === 'utility_tractor_75',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const leased: MachineState = {
      ...tractor,
      machineId: 'M-LEASE-EXPIRED',
      leased: true,
      leaseExpiryYearIndex: state.clock.yearIndex,
      leaseExpiryDay: state.clock.day,
    };
    const staged: FarmState = {
      ...state,
      machinery: { machines: [...state.machinery.machines, leased] },
    };
    const returned = machineryLeaseNight(staged, {
      clock: staged.clock,
      seed: SEED,
      inspectionProbability: 0,
    });
    expect(
      returned.machinery.machines.some(
        (m) => m.machineId === 'M-LEASE-EXPIRED',
      ),
    ).toBe(false);
    expect(returned.notices.some((n) => n.code === 'LEASE_RETURN')).toBe(true);
  });

  test('008: a yard repair cannot skip the worker-skill gate', () => {
    const text = source('tools/registry/machinery-repair.ts');
    expect(text).toContain("else if (vendor === 'yard')");
    expect(text).toContain('skill < 0.5');
    expect(text).toContain('REPAIR_YARD_LABOUR_HOURS');
  });
});

describe('BALER-002 hired baling mints one lot through the forage writer', () => {
  test('positive: a hired bale on a ready windrow mints a lot and consumes the windrow', () => {
    const seeded = withWindrow(baseState(), 18);
    const field = seeded.fields[0];
    if (field === undefined) throw new Error('missing field');
    const base: FarmState = {
      ...seeded,
      fields: seeded.fields.map((item) =>
        item.id === field.id ? { ...item, acres: 2 } : item,
      ),
    };
    const tool = findTool('hire_contractor');
    if (tool === undefined) throw new Error('hire_contractor missing');
    const hired = tool.invoke(
      base,
      { service: 'baling', fieldId: field.id, acres: 2 },
      { seed: SEED, catalog },
    );
    expect(hired.code).toBe('OK');
    const lots = hired.state.extendedSystems?.forage?.lots ?? [];
    expect(lots).toHaveLength(1);
    expect(hired.state.extendedSystems?.forage?.fields[0]?.status).toBe(
      'baled',
    );
    expect(dataOf(hired)['baleLotId']).toBe(lots[0]?.id);
    expect(
      hired.state.inventory.some((item) => item.id === lots[0]?.inventoryLotId),
    ).toBe(true);
    expect(hired.state.machinery.machines).toEqual(base.machinery.machines);
    const fresh = hired.state.ledger.postings.slice(
      base.ledger.postings.length,
    );
    expect(
      fresh.every(
        (posting) =>
          !posting.entries.some((entry) => entry.accountId === 'other_income'),
      ),
    ).toBe(true);
    expect(hired.state.finance.cashCents).toBeLessThan(base.finance.cashCents);
  });

  test('negative: a hire with no windrow stays recorded-only', () => {
    const base = baseState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const tool = findTool('hire_contractor');
    if (tool === undefined) throw new Error('hire_contractor missing');
    const hired = tool.invoke(
      base,
      { service: 'baling', fieldId: field.id, acres: 2 },
      { seed: SEED, catalog },
    );
    expect(hired.code).toBe('OK');
    expect(hired.state.extendedSystems?.forage?.lots ?? []).toHaveLength(0);
    expect(dataOf(hired)['effect']).toBe('recorded');
    expect(dataOf(hired)['baleLotId']).toBeUndefined();
  });
});

describe('BALER-013 settled bale quality is bounded and state-derived', () => {
  test('positive: worn, partial work discounts the lot without inflating it', () => {
    const base = withWindrow(baseState(), 18);
    const fresh = bale(base);
    const settled = applyForageWorkOrderCompletion(
      base,
      forageOrder(base),
      {
        kind: 'forage_field',
        operation: 'bale_forage',
        cropId: 'alfalfa',
        storageId: 'barn',
      },
      base.clock,
      SEED,
      { machineConditionPct: 55, completedFraction: 0.8 },
    );
    const freshLot = fresh.extendedSystems?.forage?.lots[0];
    const settledLot = settled.extendedSystems?.forage?.lots[0];
    expect(settledLot?.qualityPct).toBeLessThan(freshLot?.qualityPct ?? 0);
    expect(settledLot?.valueCentsPerKg).toBeLessThan(
      freshLot?.valueCentsPerKg ?? 0,
    );
    expect(settledLot?.quantityKg).toBeLessThan(freshLot?.quantityKg ?? 0);
    expect(forageBaleQualityFactor()).toBe(1);
    expect(
      forageBaleQualityFactor({ machineConditionPct: 0, completedFraction: 0 }),
    ).toBeGreaterThanOrEqual(0.6);
    expect(
      forageBaleQualityFactor({
        machineConditionPct: 100,
        completedFraction: 1,
      }),
    ).toBe(1);
    expect(
      forageBaleQualityFactor({
        machineConditionPct: 500,
        completedFraction: 9,
      }),
    ).toBe(1);
  });
});

describe('BALER-019 a blocked bale returns to resumable with one cost reversal', () => {
  test('positive: the notice is structured and the scheduler requeues the order', () => {
    const base = withWindrow(baseState(), 18);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const notice = forageBaleBlockedNotice(
      forageOrder(base),
      'STORAGE_FULL',
      base.clock,
      base.notices,
      'sell_forage',
      'sell_forage',
    );
    expect(notice).toMatchObject({
      code: 'FORAGE_BALE_BLOCKED',
      blockedOrderId: 'WO-BALER-TEST',
      blockedCode: 'STORAGE_FULL',
      resumable: true,
      enablingTool: 'sell_forage',
    });
    expect(isForageBaleBlockedResult(notice)).toBe(true);

    const full: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        forage: {
          fields: (base.extendedSystems?.forage?.fields ?? []).map(
            (windrow) => ({
              ...windrow,
              cutDay: 1,
            }),
          ),
          lots: [
            {
              id: 'FORAGE-FULL',
              inventoryLotId: 'L-FORAGE-FULL',
              fieldId: field.id,
              cropId: 'alfalfa',
              storageId: 'barn',
              harvestedYearIndex: base.clock.yearIndex,
              harvestedDay: base.clock.day,
              moisturePct: 18,
              qualityPct: 90,
              quantityKg: FORAGE_STORAGE_CAPACITY_KG.barn,
              valueCentsPerKg: 18,
              depleted: false,
            },
          ],
          tests: [],
        },
      },
    };
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const order = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-BALER-BLOCK',
          operation: 'bale_forage',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: base.clock.ticks,
          effectData: {
            kind: 'forage_field',
            operation: 'bale_forage',
            cropId: 'alfalfa',
            storageId: 'barn',
          },
        }),
        base.machinery.machines[0]?.machineId ?? 'M-1',
        'W-owner',
      ),
      base.clock.ticks,
    );
    const scheduler = createSchedulerSystem({
      resources: { crew: 1, machines: 1, trucks: 0 },
      crops: catalog.crops,
      grainHandling: catalog.grainHandling,
    });
    let current: FarmState = { ...full, workOrders: [order] };
    for (let tickIndex = 0; tickIndex < 4; tickIndex += 1) {
      current = runTick(current, [scheduler], { seed: SEED });
      const settled = current.workOrders.find(
        (candidate) => candidate.id === order.id,
      );
      if (settled?.status === 'queued') break;
    }
    expect(
      current.workOrders.find((candidate) => candidate.id === order.id)?.status,
    ).toBe('queued');
    expect(
      current.notices.some(
        (entry) =>
          isForageBaleBlockedResult(entry) && entry.blockedOrderId === order.id,
      ),
    ).toBe(true);
    expect(
      current.extendedSystems?.forage?.fields[0]?.status === 'ready' ||
        current.extendedSystems?.forage?.fields[0]?.status === 'curing',
    ).toBe(true);
    const reversals = current.ledger.postings.filter(
      (posting) => posting.memo === `${order.id} costs reversed`,
    );
    expect(reversals).toHaveLength(1);
    const originals = current.ledger.postings.filter(
      (posting) => posting.memo === `${order.id} costs`,
    );
    expect(originals.length).toBeGreaterThan(0);
    expect(reversals[0]?.entries).toEqual(
      originals[0]?.entries.map((entry) => ({
        accountId: entry.accountId,
        direction: entry.direction === 'debit' ? 'credit' : 'debit',
        amountCents: entry.amountCents,
      })),
    );
  });
});
