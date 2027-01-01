import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createLivestockSystem } from '../../src/farmbench/engine/livestock.ts';
import { purchaseBirthDate } from '../../src/farmbench/engine/livestock-cohorts.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { buyLivestock } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

// @lat: [[unit#Unit test suite#w1-buy-livestock]]
const catalog = await loadCatalogBundle();
const SEED = 'w1-buy-livestock';

function starter(): FarmState {
  return buildStartingState(catalog);
}

function buy(state: FarmState, args: Record<string, unknown>) {
  const result = buyLivestock(state, args, { catalog });
  expect(result.code).toBe('OK');
  return result;
}

function herdOf(state: FarmState, herdId: string) {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error(`missing herd ${herdId}`);
  return herd;
}

function herdIdOf(result: ReturnType<typeof buy>): string {
  return (result.data as { herdId: string }).herdId;
}

function runTwoDays(state: FarmState): FarmState {
  const system = createLivestockSystem(catalog.animals);
  let current = state;
  for (let tick = 1; tick <= 8; tick += 1) {
    current = system.run(current, {
      completedClock: clockAtTick(tick),
      seed: SEED,
    }) as FarmState;
  }
  return current;
}

describe('w1 buy_livestock purchase defaults and starter reserves', () => {
  test('an age-less adult cow carries no inferred age', () => {
    const result = buy(starter(), { species: 'dairy_cow', head: 6 });
    const herd = herdOf(result.state, herdIdOf(result));
    expect((result.data as { ageDays: number | null }).ageDays).toBeNull();
    expect(herd.daysSinceBirth).toBeUndefined();
    expect(herd.feedReserveKg).toBeGreaterThan(0);
    expect(herd.feedReserveValueCents).toBeGreaterThan(0);
    expect(herd.waterReserveL).toBeGreaterThan(0);
    expect(() => assertStateInvariants(result.state)).not.toThrow();
  });

  test('20 bought sheep retain at least 18 head after two days', () => {
    const result = buy(starter(), { species: 'sheep', head: 20 });
    const herdId = herdIdOf(result);
    expect(herdOf(result.state, herdId).feedReserveKg).toBeGreaterThan(0);
    expect(herdOf(result.state, herdId).waterReserveL).toBeGreaterThan(0);
    expect(
      herdOf(runTwoDays(result.state), herdId).head,
    ).toBeGreaterThanOrEqual(18);
  });

  test('the purchase birth-date clamp still holds at day one', () => {
    const born = purchaseBirthDate({ yearIndex: 0, day: 1 }, 450);
    expect(born.bornYearIndex).toBeGreaterThanOrEqual(0);
    expect(born.bornDay).toBeGreaterThanOrEqual(1);
    expect(born.bornDay).toBeLessThanOrEqual(365);

    const result = buy(starter(), {
      species: 'dairy_cow',
      head: 6,
      adult: true,
      bred: true,
    });
    expect((result.data as { ageDays: number | null }).ageDays).toBeNull();
    expect(
      herdOf(result.state, herdIdOf(result)).daysSinceBirth,
    ).toBeUndefined();
    expect(() => assertStateInvariants(result.state)).not.toThrow();
  });

  test('a bought beef cow-calf herd is mature breeding stock', () => {
    const result = buy(starter(), { species: 'beef_cow_calf', head: 6 });
    const herd = herdOf(result.state, herdIdOf(result));
    expect(herd.avgWeightKg ?? 0).toBeGreaterThanOrEqual(550);
    expect(herd.daysSinceBirth ?? 0).toBeGreaterThanOrEqual(300);
  });
});

expectTypeOf(buyLivestock).not.toBeAny();
expectTypeOf(createLivestockSystem).not.toBeAny();
