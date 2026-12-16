import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { RNG_STREAMS, uniform } from '../../src/farmbench/core/rng.ts';
import {
  createRun,
  endPhase,
  stateHash,
  type FarmRun,
} from '../../src/farmbench/engine/facade.ts';

// @lat: [[golden#Golden test suite#initial golden vectors]]
const TICKS = 6;
const SEEDS = [
  'consequence-seed-A',
  'consequence-seed-B',
  'consequence-seed-C',
] as const;

async function pinnedDetailRun(seed: string): Promise<FarmRun> {
  return createRun({
    seed,
    runConfig: { livestock: { detail: 'herd' } },
  });
}

async function hashChain(seed: string): Promise<readonly string[]> {
  let run = await pinnedDetailRun(seed);
  const hashes: string[] = [stateHash(run.state)];
  for (let tick = 0; tick < TICKS; tick += 1) {
    run = endPhase(run);
    hashes.push(stateHash(run.state));
  }
  return hashes;
}

describe('single-mode determinism consequences', () => {
  test('same seed reproduces identical stateHash chains over bounded ticks', async () => {
    const openingLeft = await createRun({ seed: 'consequence-opening-seed' });
    const openingRight = await createRun({ seed: 'consequence-opening-seed' });
    expect(stateHash(openingLeft.state)).toBe(stateHash(openingRight.state));

    const left = await hashChain(SEEDS[0]);
    const right = await hashChain(SEEDS[0]);
    expect(left).toHaveLength(TICKS + 1);
    expect(right).toEqual(left);
  }, 120_000);

  test('distinct seeds produce distinct stateHash chains', async () => {
    const chains: (readonly string[])[] = [];
    for (const seed of SEEDS) chains.push(await hashChain(seed));
    const finals = new Set(chains.map((chain) => chain.at(-1)));
    expect(finals.size).toBe(SEEDS.length);
    const serialized = new Set(chains.map((chain) => JSON.stringify(chain)));
    expect(serialized.size).toBe(SEEDS.length);
  }, 120_000);

  test('registered grid and herd draws do not perturb weather or livestock aggregates', () => {
    expect(RNG_STREAMS.includes('grid.soil')).toBe(true);
    expect(RNG_STREAMS.includes('herd.individual')).toBe(true);
    expect(RNG_STREAMS.includes('weather')).toBe(true);
    expect(RNG_STREAMS.includes('livestock')).toBe(true);

    const seed = 'consequence-stream-seed';
    const weatherBefore = uniform(seed, 'weather', 12, 'morning', 0);
    const livestockBefore = uniform(seed, 'livestock', 200, 'night', 3);

    uniform(seed, 'grid.soil', 12, 'morning', 0);
    uniform(seed, 'grid.soil', 12, 'morning', 1);
    const headDraw = uniform(
      seed,
      'herd.individual',
      5,
      'bench|herd-0|head-7',
      0,
    );

    expect(uniform(seed, 'weather', 12, 'morning', 0)).toBe(weatherBefore);
    expect(uniform(seed, 'livestock', 200, 'night', 3)).toBe(livestockBefore);
    expect(headDraw).not.toBe(weatherBefore);
    expect(headDraw).not.toBe(livestockBefore);
  });

  test('single-mode forced config is stamped identically across runs', async () => {
    const first = await createRun({ seed: 'consequence-stamp-seed' });
    const replay = await createRun({ seed: 'consequence-stamp-seed' });
    const other = await createRun({ seed: 'consequence-other-seed' });

    expect(first.state.runConfig).toEqual(replay.state.runConfig);
    expect(first.state.runConfig?.weatherSeed).toBe(
      'consequence-stamp-seed',
    );
    expect(other.state.runConfig?.weatherSeed).toBe('consequence-other-seed');

    const { weatherSeed: _firstWeatherSeed, ...firstForced } =
      first.state.runConfig ?? {};
    const { weatherSeed: _otherWeatherSeed, ...otherForced } =
      other.state.runConfig ?? {};
    expect(firstForced).toEqual(otherForced);
    expect(firstForced.rulesetId).toBe('realism_v1');
    expect(firstForced.spatial).toEqual({
      cellM: 1,
      zonesEnabled: true,
      gridEnabled: true,
    });
    expect(firstForced.livestock).toEqual({ detail: 'individual' });
    expect(firstForced.profileIds).toEqual([
      'difficulty:standard',
      'observability:full',
    ]);
  }, 120_000);
});

expectTypeOf(createRun).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
expectTypeOf(uniform).not.toBeAny();
expectTypeOf(RNG_STREAMS).not.toBeAny();
