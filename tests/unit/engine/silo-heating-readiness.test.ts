import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clearWetClockIfDry } from '../../../src/farmbench/engine/drying.ts';
import { createEventSystem } from '../../../src/farmbench/engine/events.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { applyStorageCombustionNight } from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  SILO_HEATING_LOSS_RATE_PER_DAY,
  siloHeatingLossBu,
  siloHeatingRiskLots,
} from '../../../src/farmbench/engine/storage-logistics.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed });

function makeLot(id: string, overrides: Record<string, unknown>) {
  return {
    id,
    productId: 'corn',
    quantity: 1000,
    unit: 'bu',
    valueCents: 500_000,
    moisturePct: 22,
    grade: 'US No. 1',
    storageStructureId: 'BIN-SILO-66',
    storageQuality: {
      cropId: 'corn',
      handlingClass: 'grain',
      moisturePct: 22,
      storedYearIndex: 0,
      storedDay: 1,
      storageLossPct: 0,
    },
    ...overrides,
  } as FarmState['inventory'][number];
}

function stateWith(
  lots: FarmState['inventory'],
  overrides: Partial<FarmState> = {},
): FarmState {
  return {
    ...run.state,
    clock: { ...run.state.clock, day: 1, phase: 'morning', ticks: 0 },
    structures: [
      ...run.state.structures,
      {
        id: 'BIN-SILO-66',
        name: 'Silo heating readiness bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 95,
        resaleValueCents: 50_000,
      },
    ],
    inventory: lots,
    ...overrides,
  };
}

const wetLot = () =>
  makeLot('L-WET', {
    moisturePct: 22,
    grainTemperatureC: 25,
    wetHoldingHours: 30,
    wetHoldingLimitHours: 72,
  });

const coldWetLot = () =>
  makeLot('L-COLD-WET', {
    moisturePct: 22,
    grainTemperatureC: 10,
    wetHoldingHours: 30,
    wetHoldingLimitHours: 72,
  });

const wetNeighbour = () =>
  makeLot('L-WET-NEIGHBOUR', {
    moisturePct: 22,
    grainTemperatureC: 10,
    wetHoldingHours: 30,
    wetHoldingLimitHours: 72,
  });

describe('silo-heating readiness fixes', () => {
  test('F-01 drying a wet lot through the dispatcher clears the clock without explicit undefined', async () => {
    const direct = clearWetClockIfDry(wetLot(), 14);
    expect(Object.hasOwn(direct, 'wetHoldingHours')).toBe(false);
    expect(Object.hasOwn(direct, 'wetHoldingLimitHours')).toBe(false);

    const session = createSession({ ...run, state: stateWith([wetLot()]) });
    const result = await invokeTool(session, 'manage_storage', {
      action: 'dry',
      lotId: 'L-WET',
      targetMoisturePct: 15,
    });
    expect(result.code).toBe('OK');
    const lot = session.run.state.inventory.find(
      (entry) => entry.id === 'L-WET',
    );
    expect(lot).toBeDefined();
    expect(Object.hasOwn(lot as object, 'wetHoldingHours')).toBe(false);
    expect(Object.hasOwn(lot as object, 'wetHoldingLimitHours')).toBe(false);
  });

  test('F-02 cold wet lot does not contaminate and contagion writes only complete wet clocks', () => {
    const coldState = stateWith([
      coldWetLot(),
      makeLot('L-DRY', { moisturePct: 14 }),
    ]);
    const coldAfter = applyStorageCombustionNight(
      coldState,
      coldState.clock,
      seed,
    );
    expect(
      coldAfter.notices.some(
        (notice) => notice.code === 'STORAGE_HEATING_CONTAGION',
      ),
    ).toBe(false);
    expect(() => assertStateInvariants(coldAfter)).not.toThrow();

    const warmState = stateWith([wetLot(), wetNeighbour()]);
    const warmAfter = applyStorageCombustionNight(
      warmState,
      warmState.clock,
      seed,
    );
    const bumped = warmAfter.inventory.find(
      (lot) => lot.id === 'L-WET-NEIGHBOUR',
    );
    expect(bumped?.wetHoldingHours).toBe(36);
    expect(bumped?.wetHoldingLimitHours).toBe(72);
    expect(() => assertStateInvariants(warmAfter)).not.toThrow();
  });

  test('F-07 siloHeatingRiskLots uses each lot temperature and a shared fallback', () => {
    const lots = [
      coldWetLot(),
      wetLot(),
      makeLot('L-UNMEASURED', {
        wetHoldingHours: 30,
        wetHoldingLimitHours: 72,
      }),
    ];
    expect(siloHeatingRiskLots(lots, 25)).toEqual(['L-WET', 'L-UNMEASURED']);
    expect(siloHeatingRiskLots(lots, 15)).toEqual(['L-WET']);
  });

  test('F-04 silo_heating event rolls deterministically per at-risk lot', () => {
    const state = stateWith([wetLot(), coldWetLot()], {
      clock: { ...run.state.clock, day: 1, phase: 'night', ticks: 3 },
    });
    const next = createEventSystem(catalog.events).run(state, {
      completedClock: state.clock,
      seed,
    });
    const siloEvents = next.events.filter(
      (event) => event.eventId === 'silo_heating',
    );
    expect(siloEvents).toHaveLength(1);
    expect(siloEvents[0]?.id).toContain('L-WET');
    expect(siloEvents[0]?.affectedSystems).toEqual(['storage']);

    const repeated = createEventSystem(catalog.events).run(next, {
      completedClock: state.clock,
      seed,
    });
    expect(
      repeated.events.filter((event) => event.eventId === 'silo_heating'),
    ).toHaveLength(1);
  });

  test('F-05 observation labels an unmeasured lot provisional temperature', async () => {
    const state = stateWith([
      makeLot('L-UNMEASURED', {
        wetHoldingHours: 30,
        wetHoldingLimitHours: 72,
      }),
      wetLot(),
    ]);
    const session = createSession({ ...run, state });
    const observation = await invokeTool(session, 'get_observation', {});
    const lots = ((
      observation.data as {
        storage?: {
          lots?: readonly {
            lotId: string;
            grainTemperatureC?: number;
            grainTemperatureSource?: string;
            grainTemperatureIsEstimate?: boolean;
          }[];
        };
      }
    ).storage?.lots ?? []) as readonly {
      lotId: string;
      grainTemperatureC?: number;
      grainTemperatureSource?: string;
      grainTemperatureIsEstimate?: boolean;
    }[];
    const unmeasured = lots.find((lot) => lot.lotId === 'L-UNMEASURED');
    expect(unmeasured?.grainTemperatureC).toBe(20);
    expect(unmeasured?.grainTemperatureSource).toBe('provisional_assumption');
    expect(unmeasured?.grainTemperatureIsEstimate).toBe(true);
    const measured = lots.find((lot) => lot.lotId === 'L-WET');
    expect(measured?.grainTemperatureC).toBe(25);
    expect(measured?.grainTemperatureSource).toBe('lot_reading');
    expect(measured?.grainTemperatureIsEstimate).toBe(false);
  });

  test('F-06 exhausted lot with zero rounded heating loss emits no SILO_HEATING notice', () => {
    expect(siloHeatingLossBu(1, 1, SILO_HEATING_LOSS_RATE_PER_DAY)).toBe(0);
    const tiny = makeLot('L-TINY', {
      quantity: 1,
      moisturePct: 22,
      grainTemperatureC: 25,
      wetHoldingHours: 30,
      wetHoldingLimitHours: 72,
    });
    const market = [createMarketSystem(catalog.grainHandling)];
    const state = stateWith([tiny], {
      clock: { ...run.state.clock, day: 1, phase: 'night', ticks: 3 },
    });
    const after = runTick(state, market, { seed }, undefined, {
      allowPartialSystems: true,
      validate: false,
    });
    expect(after.notices.some((notice) => notice.code === 'SILO_HEATING')).toBe(
      false,
    );
  });

  test('F-08 aeration never overwrites the recorded grain temperature', async () => {
    const session = createSession({ ...run, state: stateWith([wetLot()]) });
    const result = await invokeTool(session, 'manage_storage', {
      action: 'aerate',
      lotId: 'L-WET',
      airflowHours: 24,
    });
    expect(result.code).toBe('OK');
    const lot = session.run.state.inventory.find(
      (entry) => entry.id === 'L-WET',
    );
    expect(lot?.grainTemperatureC).toBe(25);
    expect(
      (result.data as Record<string, unknown>).grainTemperatureSource,
    ).toBe('lot_reading');
  });
});
