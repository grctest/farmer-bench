/** Tick orchestrator. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createStandardSystems } from '../../../src/farmbench/engine/systems.ts';
import {
  CANONICAL_SYSTEM_ORDER,
  runTick,
  type TickSystem,
} from '../../../src/farmbench/engine/tick.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#tick orchestrator]]
describe('tick orchestrator', () => {
  test('advances the clock and runs systems in canonical order', () => {
    const visited: string[] = [];
    let completedPhase: string | undefined;
    const systems: TickSystem[] = [
      {
        name: 'events',
        run: (state, context) => {
          visited.push('events');
          completedPhase = context.completedClock.phase;
          return state;
        },
      },
      {
        name: 'scheduler',
        run: (state) => {
          visited.push('scheduler');
          return state;
        },
      },
      {
        name: 'finance',
        run: (state) => {
          visited.push('finance');
          return state;
        },
      },
    ];
    const state = buildStartingState(catalog);
    const next = runTick(state, systems, undefined, undefined, {
      allowPartialSystems: true,
    });
    expect(visited).toEqual(['events', 'scheduler', 'finance']);
    expect(next.clock).toEqual({
      yearIndex: 0,
      day: 1,
      phase: 'afternoon',
      ticks: 1,
    });
    expect(completedPhase).toBe('morning');
  });

  test('rejects out-of-order, duplicate, and unknown systems', () => {
    const state = buildStartingState(catalog);
    const make = (name: TickSystem['name']): TickSystem => ({
      name,
      run: (current) => current,
    });
    expect(() =>
      runTick(state, [make('finance'), make('events')], undefined, undefined, {
        allowPartialSystems: true,
      }),
    ).toThrow(/canonical order/);
    expect(() =>
      runTick(state, [make('events'), make('events')], undefined, undefined, {
        allowPartialSystems: true,
      }),
    ).toThrow(/duplicate/);
    expect(() =>
      runTick(
        state,
        [{ ...make('events'), name: 'nope' as never }],
        undefined,
        undefined,
        { allowPartialSystems: true },
      ),
    ).toThrow(/unknown/);
  });

  test('publishes the canonical system order with frontier tick hooks', () => {
    expect(CANONICAL_SYSTEM_ORDER).toEqual([
      'clock',
      'climate',
      'events',
      'fieldConditions',
      'scheduler',
      'agronomy',
      'livestock',
      'apiary',
      'aquaculture',
      'machinery',
      'labor',
      'markets',
      'supplyShocks',
      'competitors',
      'finance',
      'scoring',
      'observation',
    ]);
    // Producer-before-consumer: fieldConditions settles weather/soil and
    // trafficability before the scheduler reads them in the same tick.
    const producerIndex = CANONICAL_SYSTEM_ORDER.indexOf('fieldConditions');
    const consumerIndex = CANONICAL_SYSTEM_ORDER.indexOf('scheduler');
    const cropIndex = CANONICAL_SYSTEM_ORDER.indexOf('agronomy');
    expect(producerIndex).toBeGreaterThan(-1);
    expect(producerIndex).toBeLessThan(consumerIndex);
    expect(consumerIndex).toBeLessThan(cropIndex);
  });

  test('registers the complete standard system set in canonical order', () => {
    const systems = createStandardSystems({
      animals: catalog.animals,
      apiary: catalog.apiary,
      crops: catalog.crops,
      events: catalog.events,
    });
    expect(systems.map((system) => system.name)).toEqual([
      'climate',
      'events',
      'fieldConditions',
      'scheduler',
      'agronomy',
      'livestock',
      'apiary',
      'aquaculture',
      'machinery',
      'labor',
      'markets',
      'finance',
    ]);
  });

  test('rejects a non-empty system set when expected is omitted', () => {
    const state = buildStartingState(catalog);
    const events: TickSystem = { name: 'events', run: (current) => current };
    expect(() => runTick(state, [events])).toThrow(/expected system set/);
    expect(
      runTick(state, [events], undefined, undefined, {
        allowPartialSystems: true,
      }).clock.phase,
    ).toBe('afternoon');
  });

  test('allows each registered system to be isolated in a tick test', () => {
    const state = buildStartingState(catalog);
    const registeredNames = createStandardSystems({
      animals: catalog.animals,
      apiary: catalog.apiary,
      crops: catalog.crops,
      events: catalog.events,
    }).map((system) => system.name);

    for (const isolatedName of registeredNames) {
      const visited: string[] = [];
      const isolatedSystem: TickSystem = {
        name: isolatedName,
        run: (current) => {
          visited.push(isolatedName);
          return current;
        },
      };

      runTick(state, [isolatedSystem], undefined, undefined, {
        allowPartialSystems: true,
      });

      expect(visited).toEqual([isolatedName]);
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CANONICAL_SYSTEM_ORDER).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createStandardSystems).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(runTick).not.toBeAny();
