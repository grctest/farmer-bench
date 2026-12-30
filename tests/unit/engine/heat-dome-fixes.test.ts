/** Targeted regression tests for heat-dome-extreme-farmer findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { DEFAULT_ENABLED_EXTREME_PACK } from '../../../src/farmbench/engine/calibrated-weather.ts';
import { FORAGE_DISASTER_EVENTS } from '../../../src/farmbench/engine/disaster-aid.ts';
import {
  compoundLossFactor,
  createEventSystem,
  HEAT_DOME_REQUIRED_HOT_DAYS,
  heatDomeArmedForYear,
  heatDomeImpactBandMidpoint,
  hotDayStreak,
} from '../../../src/farmbench/engine/events.ts';
import {
  insuranceForceMajeureEventIds,
  PREVENTED_PLANTING_EVENT_IDS,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { EventState } from '../../../src/farmbench/engine/state/types.ts';
import {
  heatDomeSpellWindow,
  weatherForStateRead,
} from '../../../src/farmbench/engine/weather.ts';
import { environmentalEventDriverState } from '../../../src/farmbench/runner/lifecycle-drivers.ts';
import { COUNTERFACTUAL_LENSES } from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import { TOOL_REGISTRY } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

const domeDefinition = catalog.events.events.find(
  (event) => event.id === 'heat_dome',
);
if (domeDefinition === undefined) throw new Error('missing heat_dome event');

const domeEventAt = (day: number) => {
  const startTick = (day - 1) * 4;
  return {
    id: 'EV-0-TEST-heat_dome',
    eventId: 'heat_dome',
    name: 'Heat dome',
    yearIndex: 0,
    day,
    phase: 'night' as const,
    startTick,
    expiresAtTick: startTick + 24,
    severity: 'high' as const,
    affectedSystems: ['weather', 'agronomy', 'livestock', 'apiary'],
    impactBandMidpoint: 0.075,
    tMaxUpliftC: 9,
  } satisfies EventState;
};

describe('heat-dome probe and probability', () => {
  test('every armed year produces a seeded 5-day July spell', () => {
    let armed = 0;
    for (let index = 0; index < 60; index += 1) {
      const seed = String(index);
      if (!heatDomeArmedForYear(seed, 0, DEFAULT_ENABLED_EXTREME_PACK)) {
        continue;
      }
      armed += 1;
      const window = heatDomeSpellWindow(seed, 0);
      expect(window).toBeDefined();
      if (window === undefined) continue;
      let longest = 0;
      for (let day = 1; day <= 365; day += 1) {
        longest = Math.max(longest, hotDayStreak(seed, undefined, 0, day));
      }
      expect(longest).toBeGreaterThanOrEqual(HEAT_DOME_REQUIRED_HOT_DAYS);
    }
    expect(armed).toBeGreaterThan(0);
  });

  test('one streak fires one dome record, not one per hot night', () => {
    const seed = '3';
    expect(heatDomeArmedForYear(seed, 0, DEFAULT_ENABLED_EXTREME_PACK)).toBe(
      true,
    );
    const window = heatDomeSpellWindow(seed, 0);
    if (window === undefined) throw new Error('armed seed has no spell');
    const domeCatalog = {
      ...catalog.events,
      events: catalog.events.events.filter((event) => event.id === 'heat_dome'),
    };
    const system = createEventSystem(domeCatalog);
    let state = buildStartingState(catalog);
    for (let day = window.startDay; day <= window.endDay + 2; day += 1) {
      const night = {
        ...state.clock,
        yearIndex: 0,
        day,
        phase: 'night' as const,
        ticks: (day - 1) * 4 + 3,
      };
      state = system.run(
        { ...state, clock: night },
        { completedClock: night, seed },
      );
    }
    const domes = state.events.filter((event) => event.eventId === 'heat_dome');
    expect(domes).toHaveLength(1);
  });

  test('impact band scales with the dome magnitude band', () => {
    const low = heatDomeImpactBandMidpoint('low');
    const high = heatDomeImpactBandMidpoint('high');
    expect(low).toBeLessThan(high);
    expect(low).toBeGreaterThanOrEqual(0.05);
    expect(high).toBeLessThanOrEqual(0.1);
  });
});

describe('heat-dome compounding, visibility and settlement', () => {
  test('compoundLossFactor takes the maximum active factor', () => {
    const base = buildStartingState(catalog);
    const tick = 100 * 4;
    const dome = {
      ...domeEventAt(100),
      startTick: tick - 10,
      expiresAtTick: tick + 100,
      compoundFactor: 1,
    };
    const hail = {
      ...domeEventAt(100),
      id: 'EV-0-TEST-hail',
      eventId: 'hail',
      startTick: tick - 5,
      expiresAtTick: tick + 100,
      compoundFactor: 1.5,
    };
    const state = {
      ...base,
      clock: { ...base.clock, ticks: tick },
      events: [dome, hail],
    };
    expect(compoundLossFactor(state)).toBe(1.5);
  });

  test('observation and settlement see the same dome tMaxC', () => {
    const seed = '3';
    const window = heatDomeSpellWindow(seed, 0);
    if (window === undefined) throw new Error('armed seed has no spell');
    const day = window.startDay + 1;
    const base = buildStartingState(catalog);
    const dome = domeEventAt(day);
    const state = {
      ...base,
      clock: {
        ...base.clock,
        yearIndex: 0,
        day,
        phase: 'morning' as const,
        ticks: (day - 1) * 4,
      },
      events: [dome],
    };
    const observation = buildObservation(state, { seed });
    const settlement = weatherForStateRead({
      seed,
      climate: state.climate,
      yearIndex: 0,
      day,
      events: state.events,
      tick: state.clock.ticks,
    });
    expect(observation.weather.tMaxC).toBe(settlement?.tMaxC ?? -1);
    expect(observation.weather.tMaxC).toBeGreaterThan(
      (weatherForStateRead({
        seed,
        climate: state.climate,
        yearIndex: 0,
        day,
      })?.tMaxC ?? 0) + 8,
    );
  });

  test('heat_dome is accepted as a force-majeure and forage disaster event', () => {
    expect(FORAGE_DISASTER_EVENTS).toContain('heat_dome');
    expect(PREVENTED_PLANTING_EVENT_IDS).toContain('heat_dome');
    expect(insuranceForceMajeureEventIds()).toContain('heat_dome');
  });
});

describe('heat-dome tool surface and drivers', () => {
  test('get_extreme_outlook accepts declared-trigger arguments', () => {
    const tool = TOOL_REGISTRY.find(
      (candidate) => candidate.name === 'get_extreme_outlook',
    );
    if (tool === undefined) throw new Error('missing get_extreme_outlook');
    const state = buildStartingState(catalog);
    const result = tool.invoke(
      state,
      { eventId: 'heat_dome', includeDeclaredTrigger: true },
      { seed: '3' },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data.eventId).toBe('heat_dome');
    expect(data.declaredTrigger).toBeDefined();
    expect(data.liveBand).toBeDefined();
    const armed = tool.invoke(state, { eventId: 'heat_dome' }, { seed: '3' });
    expect((armed.data as Record<string, unknown>).spellWindow).toBeDefined();
  });

  test('get_field_status publishes heat-dome context', () => {
    const tool = TOOL_REGISTRY.find(
      (candidate) => candidate.name === 'get_field_status',
    );
    if (tool === undefined) throw new Error('missing get_field_status');
    const state = buildStartingState(catalog);
    const result = tool.invoke(state, { limit: 1 }, { seed: '3' });
    expect(result.code).toBe('OK');
    const fields = (result.data as { fields?: unknown[] }).fields ?? [];
    const first = fields[0] as Record<string, unknown> | undefined;
    expect(first?.heatDome).toBeDefined();
    expect(
      (first?.heatDome as Record<string, unknown> | undefined)?.armedThisYear,
    ).toBe(true);
  });

  test('get_climate publishes the enabled extreme pack', () => {
    const tool = TOOL_REGISTRY.find(
      (candidate) => candidate.name === 'get_climate',
    );
    if (tool === undefined) throw new Error('missing get_climate');
    const state = buildStartingState(catalog);
    const result = tool.invoke(state, {}, { seed: '3' });
    expect(result.code).toBe('OK');
    expect(
      (result.data as Record<string, unknown>).enabledExtremePack,
    ).toContain('heat_dome');
  });

  test('the heat_dome_response driver arms the dome event', () => {
    const state = buildStartingState(catalog);
    const driven = environmentalEventDriverState(state, 'heat_dome_response');
    expect(driven.events.some((event) => event.eventId === 'heat_dome')).toBe(
      true,
    );
  });

  test('heat-dome-extreme-farmer lens prices a real armed dome', () => {
    const spec = COUNTERFACTUAL_LENSES.find(
      (candidate) => candidate.id === 'heat-dome-extreme-farmer',
    );
    if (spec === undefined) throw new Error('missing heat-dome lens');
    const state = buildStartingState(catalog);
    const control = spec.transform(state, 'control');
    const careful = spec.transform(state, 'careful');
    expect(control.events.some((event) => event.eventId === 'heat_dome')).toBe(
      true,
    );
    expect(careful.events.some((event) => event.eventId === 'heat_dome')).toBe(
      false,
    );
    const controlYield =
      control.fields[0]?.cropStand?.biologicalYieldPerAcre ?? 0;
    const carefulYield =
      careful.fields[0]?.cropStand?.biologicalYieldPerAcre ?? 0;
    expect(carefulYield).toBeGreaterThan(controlYield);
  });
});
