/** Automation Night effects honour the model they automate (WP-I03). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import {
  AUTO_FEED_KG_PER_HEAD,
  applyAutomationEffect,
} from '../../../src/farmbench/engine/automation-effects.ts';
import { disposeContaminatedEggs } from '../../../src/farmbench/engine/food-safety.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertManureStorageMassConservation } from '../../../src/farmbench/engine/state/manure-invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#automation-effects-model]]
const catalog = await loadCatalogBundle();

function opening(): FarmState {
  return buildStartingState(catalog);
}

function firstHerd(state: FarmState): FarmState['livestock'][number] {
  const herd = state.livestock[0];
  if (herd === undefined) throw new TypeError('opening has no herd');
  return herd;
}

function withHerd(
  state: FarmState,
  patch: Partial<FarmState['livestock'][number]>,
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd, index) =>
      index === 0 ? { ...herd, ...patch } : herd,
    ),
  };
}

function nightClock(state: FarmState, day: number): FarmState['clock'] {
  return {
    ...state.clock,
    phase: 'night' as const,
    day,
    ticks: day * 4,
  };
}

describe('automation effects honour their model', () => {
  test('scraped manure is credited to storage instead of destroyed', () => {
    const base = withHerd(opening(), { manureKg: 100 });
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        manureStorageLastHerdKg: 100,
        manureStorage: {
          facilities: [
            {
              id: 'MF-TEST',
              kind: 'pit',
              capacityKg: 1_000,
              levelKg: 0,
              conditionPct: 100,
            },
          ],
          windrows: [],
          hauls: [],
          massLedger: {
            filledKg: 0,
            appliedKg: 0,
            hauledKg: 0,
            windrowFeedKg: 0,
            clampLossKg: 0,
          },
        },
      },
    };
    const result = applyAutomationEffect(state, 'auto_scraper', state.clock);
    const herdKg = result.state.livestock[0]?.manureKg ?? 0;
    const storage = result.state.extendedSystems?.manureStorage;
    const storedKg = storage?.facilities[0]?.levelKg ?? 0;
    expect(herdKg).toBe(60);
    expect(storedKg).toBe(40);
    expect(herdKg + storedKg).toBe(100);
    const ledger = storage?.massLedger;
    expect(ledger?.filledKg).toBe(40);
    expect(
      (ledger?.filledKg ?? 0) -
        (ledger?.appliedKg ?? 0) -
        (ledger?.hauledKg ?? 0) -
        (ledger?.windrowFeedKg ?? 0) -
        (ledger?.clampLossKg ?? 0),
    ).toBe(storedKg);
    expect(() =>
      assertManureStorageMassConservation(result.state),
    ).not.toThrow();
  });

  test('with no storage headroom the scraper leaves the pool and names a tool', () => {
    const state = withHerd(opening(), { manureKg: 100 });
    const result = applyAutomationEffect(state, 'auto_scraper', state.clock);
    expect(result.state.livestock[0]?.manureKg).toBe(100);
    expect(result.notes[0]?.code).toBe('AUTOMATION_NO_MANURE_STORAGE');
    expect(result.notes[0]?.enablingTool).toBe('manage_manure');
  });

  test('a held or contaminated feed lot is never drawn by the feeder', () => {
    const base = opening();
    const herd = firstHerd(base);
    const state: FarmState = {
      ...withHerd(base, { head: 20 }),
      inventory: [
        ...base.inventory.filter(
          (lot) =>
            ![
              'tmr-ration',
              'cattle-grain',
              'layer-ration',
              'hay',
              'silage',
              'soy-meal',
            ].includes(lot.productId),
        ),
        {
          id: 'FEED-HELD',
          productId: 'tmr-ration',
          quantity: 100,
          unit: 'kg',
          valueCents: 1_000,
          quarantined: true,
        },
        {
          id: 'FEED-CONTAMINATED',
          productId: 'cattle-grain',
          quantity: 100,
          unit: 'kg',
          valueCents: 1_000,
          hazardAssay: 'contaminated',
        } as FarmState['inventory'][number],
        {
          id: 'FEED-SAFE',
          productId: 'hay',
          quantity: 500,
          unit: 'kg',
          valueCents: 5_000,
        },
      ],
    };
    const result = applyAutomationEffect(
      state,
      'auto_feeder',
      state.clock,
      herd.id,
    );
    const quantityOf = (id: string): number | undefined =>
      result.state.inventory.find((lot) => lot.id === id)?.quantity;
    expect(quantityOf('FEED-HELD')).toBe(100);
    expect(quantityOf('FEED-CONTAMINATED')).toBe(100);
    expect(quantityOf('FEED-SAFE')).toBe(500 - 20 * AUTO_FEED_KG_PER_HEAD);
    const held = result.notes.find(
      (note) => note.code === 'AUTOMATION_FEED_HELD',
    );
    expect(held?.enablingTool).toBe('manage_livestock');
    expect(held?.message).toContain('FEED-HELD');
    expect(held?.message).toContain('FEED-CONTAMINATED');
  });

  test('the frost heater runs on a frost Night and never on a warm one', () => {
    const base = withHerd(opening(), { healthPct: 80, housing: 'confined' });
    const asset = {
      id: 'AUTO-HEATER',
      kind: 'ventilation_controller' as const,
      installedYearIndex: 0,
      installedDay: 1,
      conditionPct: 100,
    };
    const rule = {
      id: 'AUTO-FROST',
      kind: 'frost_heater' as const,
      assetId: asset.id,
      enabled: true,
      createdYearIndex: 0,
      createdDay: 1,
    };
    const staged = (day: number): FarmState => ({
      ...base,
      clock: nightClock(base, day),
      automation: { rules: [rule] },
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: { assets: [asset] },
      },
    });
    const warm = staged(100);
    const warmResult = runNightAutomations(warm, warm.clock, 'farmbench');
    expect(warmResult.state.livestock[0]?.healthPct).toBe(80);
    expect(
      warmResult.state.extendedSystems?.automationAssets?.assets[0]
        ?.conditionPct,
    ).toBe(100);
    expect(warmResult.executions.some((execution) => execution.applied)).toBe(
      false,
    );

    const frost = staged(320);
    const frostResult = runNightAutomations(frost, frost.clock, 'farmbench');
    expect(frostResult.state.livestock[0]?.healthPct).toBe(80.5);
    expect(
      frostResult.state.extendedSystems?.automationAssets?.assets[0]
        ?.conditionPct,
    ).toBeCloseTo(100 - 100 / 365, 6);
  });

  test('three wet lots share one Night of dryer capacity', () => {
    const base = opening();
    const wetLot = (id: string) => ({
      id,
      productId: 'corn',
      quantity: 2_000,
      unit: 'bu',
      valueCents: 1_000_000,
      moisturePct: 20,
      grade: 'high moisture',
    });
    const state: FarmState = {
      ...base,
      dryer: {
        id: 'DRYER-TEST',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        airTemperatureC: 60,
      },
      inventory: [
        ...base.inventory,
        wetLot('L-WET-1'),
        wetLot('L-WET-2'),
        wetLot('L-WET-3'),
      ],
    };
    const result = applyAutomationEffect(
      state,
      'grain_dryer_controller',
      state.clock,
    );
    const note = result.notes[0]?.message ?? '';
    const accepted = Number(/accepted (\d+) bu/.exec(note)?.[1]);
    expect(accepted).toBeGreaterThan(4_000);
    expect(accepted).toBeLessThanOrEqual(4_500);
    const lotOf = (id: string) =>
      result.state.inventory.find((lot) => lot.id === id);
    const first = lotOf('L-WET-1');
    const second = lotOf('L-WET-2');
    const third = lotOf('L-WET-3');
    expect(first?.moisturePct).toBe(second?.moisturePct);
    expect(third?.moisturePct ?? 0).toBeGreaterThan(first?.moisturePct ?? 0);
  });

  test('irrigation auto-activation binds a real pivot or stays proposed', () => {
    const base = opening();
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('opening has no field');
    const rule = {
      id: 'AUTO-IRR',
      kind: 'irrigation_timer' as const,
      fieldId: field.id,
      assetId: 'AUTO-IRR-CTRL',
      enabled: true,
      triggerPct: 40,
      amount: 6,
      createdYearIndex: 0,
      createdDay: 1,
    };
    const state: FarmState = {
      ...base,
      clock: nightClock(base, 200),
      runConfig: { autoActivateIrrigationEnabled: true },
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              soil: {
                ...candidate.soil,
                waterMm: candidate.soil.wiltingPointMm,
              },
            }
          : candidate,
      ),
      automation: { rules: [rule] },
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-IRR-CTRL',
              kind: 'irrigation_controller',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    const orderOf = (orders: FarmState['workOrders']) =>
      orders.find((order) => order.id.startsWith('WO-AUTO-AUTO-IRR'));

    const noPivot = runNightAutomations(state, state.clock, 'irrigation-test');
    const proposed = orderOf(noPivot.state.workOrders);
    expect(proposed?.status).toBe('proposed');
    expect(proposed?.machineId).toBeNull();
    expect(proposed?.operatorId).toBeNull();

    const pivotState: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: [
          ...state.machinery.machines,
          {
            machineId: 'M-PIVOT',
            equipmentId: 'irrigation_pivot',
            condition: 100,
            engineHours: 0,
            resaleValueCents: 1_000_000,
          },
        ],
      },
    };
    const withPivot = runNightAutomations(
      pivotState,
      pivotState.clock,
      'irrigation-test',
    );
    const active = orderOf(withPivot.state.workOrders);
    expect(active?.status).toBe('active');
    expect(active?.machineId).toBe('M-PIVOT');
    expect(active?.operatorId).toBe('W-owner');
  });

  test('the milker skips dry and zero-head herds and is a no-op when unchanged', () => {
    const base = opening();
    const template = firstHerd(base);
    const state: FarmState = {
      ...base,
      livestock: [
        {
          ...template,
          id: 'H-DRY',
          speciesId: 'dairy_cow',
          head: 10,
          lactationDay: 260,
          missedMilkings: 2,
        },
        {
          ...template,
          id: 'H-ZERO',
          speciesId: 'dairy_cow',
          head: 0,
          missedMilkings: 2,
        },
        {
          ...template,
          id: 'H-MILK',
          speciesId: 'dairy_cow',
          head: 10,
          lactationDay: 50,
          missedMilkings: 2,
        },
      ],
    };
    const result = applyAutomationEffect(state, 'robotic_milker', state.clock);
    const herdOf = (id: string) =>
      result.state.livestock.find((herd) => herd.id === id);
    expect(herdOf('H-DRY')?.missedMilkings).toBe(2);
    expect(herdOf('H-ZERO')?.missedMilkings).toBe(2);
    expect(herdOf('H-MILK')?.missedMilkings).toBe(0);
    const again = applyAutomationEffect(
      result.state,
      'robotic_milker',
      state.clock,
    );
    expect(again.state).toBe(result.state);
    expect(again.notes).toHaveLength(0);
  });

  test('a contaminated egg lot carries the stamp its disposal tool reads', () => {
    const base = withHerd(opening(), {
      speciesId: 'layer',
      head: 100,
      productUnits: 60,
      floorEggContaminationPct: 5,
    });
    const result = applyAutomationEffect(base, 'egg_collector', base.clock);
    const lot = result.state.inventory.find((candidate) =>
      candidate.id.startsWith('AUTO-EGG-'),
    );
    expect(lot).toBeDefined();
    if (lot === undefined) throw new TypeError('no egg lot collected');
    expect(
      (lot as { readonly eggContaminationPct?: number }).eggContaminationPct,
    ).toBeCloseTo(0.05);
    expect(
      (
        lot.storageQuality as
          | { readonly eggContaminationPct?: number }
          | undefined
      )?.eggContaminationPct,
    ).toBeCloseTo(0.05);
    const disposed = disposeContaminatedEggs(
      result.state,
      lot.id,
      result.state.clock,
    );
    expect(disposed.ok).toBe(true);
  });
});
