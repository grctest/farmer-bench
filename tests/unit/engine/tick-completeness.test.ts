/** Tick completeness: exact-set validation and the single standard assembly. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun, endPhase } from '../../../src/farmbench/engine/facade.ts';
import {
  createStandardSystems,
  standardSystemNames,
} from '../../../src/farmbench/engine/systems.ts';
import {
  assertSameSystemSet,
  CANONICAL_SYSTEM_ORDER,
  runTick,
  type TickSystem,
} from '../../../src/farmbench/engine/tick.ts';

/** Minimal shock-hook stand-in for set-membership tests. */
function stubSystem(name: 'supplyShocks'): TickSystem {
  return { name, run: (state) => state };
}

// @lat: [[unit-engine#Engine unit tests#tick completeness]]
describe('tick completeness', () => {
  test('standard names mirror the assembled set for the same options', () => {
    const options = { supplyShocks: stubSystem('supplyShocks') };
    const systems = createStandardSystems(options);
    expect(standardSystemNames(options)).toEqual(
      systems.map((system) => system.name),
    );
  });

  test('default names cover the always-on slots in canonical order', () => {
    expect(standardSystemNames()).toEqual([
      'climate',
      'fieldConditions',
      'scheduler',
      'agronomy',
      'aquaculture',
      'machinery',
      'labor',
      'markets',
      'finance',
    ]);
  });

  test('CANONICAL_SYSTEM_ORDER reserves only clock, scoring and observation', () => {
    const reserved = CANONICAL_SYSTEM_ORDER.filter(
      (name) =>
        name === 'clock' || name === 'scoring' || name === 'observation',
    );
    expect(reserved).toEqual(['clock', 'scoring', 'observation']);
    const live = CANONICAL_SYSTEM_ORDER.filter(
      (name) => !reserved.includes(name),
    );
    expect(live.length).toBe(14);
    for (const name of standardSystemNames()) {
      expect(live).toContain(name);
    }
    const canonicalIndexes = standardSystemNames().map((name) =>
      CANONICAL_SYSTEM_ORDER.indexOf(name),
    );
    expect(canonicalIndexes).toEqual(
      [...canonicalIndexes].sort((left, right) => left - right),
    );
  });

  test('assertSameSystemSet rejects missing and extra systems', () => {
    const systems = createStandardSystems();
    const expected = standardSystemNames();
    expect(() => assertSameSystemSet(systems, expected)).not.toThrow();
    expect(() => assertSameSystemSet(systems.slice(1), expected)).toThrow(
      /missing \[climate\]/,
    );
    expect(() =>
      assertSameSystemSet([...systems, stubSystem('supplyShocks')], expected),
    ).toThrow(/extra \[supplyShocks\]/);
  });

  test('runTick requires an expected set for a non-empty system set', async () => {
    const run = await createRun({ seed: 'tick-expected-set' });
    const systems = createStandardSystems();
    const expected = standardSystemNames();
    const full = runTick(run.state, systems, {}, expected);
    expect(full.clock.ticks).toBe(run.state.clock.ticks + 1);
    expect(() => runTick(run.state, systems.slice(0, 3), {}, expected)).toThrow(
      /missing/,
    );
    expect(() => runTick(run.state, systems)).toThrow(/expected system set/);
    const partial = runTick(
      run.state,
      systems.slice(0, 3),
      undefined,
      undefined,
      { allowPartialSystems: true },
    );
    expect(partial.clock.ticks).toBe(run.state.clock.ticks + 1);
  });

  test('facade endPhase asserts the exact default assembly', async () => {
    const run = await createRun({ seed: 'tick-facade-exact' });
    const next = endPhase(run);
    expect(next.state.clock.ticks).toBe(run.state.clock.ticks + 1);
  });

  test('validation can be skipped per tick and stays on for Night closes', async () => {
    const run = await createRun({ seed: 'tick-validate-flag' });
    const parcel = run.state.land.parcels[0];
    if (parcel === undefined) throw new Error('seed farm has no parcels');
    const duplicated = {
      ...run.state,
      land: {
        ...run.state.land,
        parcels: [parcel, { ...parcel }],
      },
    };
    // Duplicate parcel ids fail the uniqueness invariants.
    expect(() => runTick(duplicated)).toThrow(/duplicate/i);
    expect(
      runTick(duplicated, [], {}, undefined, {
        allowPartialSystems: true,
        validate: false,
      }).clock.ticks,
    ).toBe(duplicated.clock.ticks + 1);
  });

  test('facade validates Night closes but not morning ticks', async () => {
    const run = await createRun({ seed: 'tick-night-gate' });
    const parcel = run.state.land.parcels[0];
    if (parcel === undefined) throw new Error('seed farm has no parcels');
    const duplicated = {
      ...run.state,
      land: {
        ...run.state.land,
        parcels: [parcel, { ...parcel }],
      },
    };
    const morningBad = { ...run, state: duplicated };
    // Morning tick: no validation, advances normally.
    expect(endPhase(morningBad, [], undefined).state.clock.ticks).toBe(
      duplicated.clock.ticks + 1,
    );
    const nightBad = {
      ...run,
      state: {
        ...duplicated,
        clock: clockAtTick(duplicated.clock.ticks + 3),
      },
    };
    expect(() => endPhase(nightBad, [], undefined)).toThrow(/duplicate/i);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(assertSameSystemSet).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createStandardSystems).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(runTick).not.toBeAny();
expectTypeOf(standardSystemNames).not.toBeAny();
