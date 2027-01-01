/**
 * v6 regressions for the npc-competitor benchmark farmer report:
 * NPC-01 (immediate contractor gate applies the published NPC share),
 * NPC-03 (competitor standing is a bounded live race),
 * NPC-04 (NPC supply pressure settles the market close, reads stay pure) and
 * NPC-05 (relative-NAV evidence is emitted beside an attempt manifest).
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceCompetitorArenaState,
  competitorStandingDelta,
  createCompetitorArenaState,
} from '../../../src/farmbench/engine/competitor-arena.ts';
import {
  contractorAvailableCrewDays,
  contractorContext,
  contractorWeekQuote,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { ScriptedProvider } from '../../../src/farmbench/providers/scripted.ts';
import {
  advanceCompetitorArena,
  competitorArenaFromState,
  createCompetitorArena,
} from '../../../src/farmbench/runner/competitors.ts';
import { executeAttempt } from '../../../src/farmbench/season/attempt.ts';
import type { SeasonModelAttempt } from '../../../src/farmbench/season/manager.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { relativeNavEvidence } from '../../../src/farmbench/validity/competitors.ts';

const catalog = await loadCatalogBundle();
const competitors = catalog.competitors;
if (competitors === undefined) {
  throw new TypeError('test catalog is missing competitors');
}
const SEED = 'npc-share';

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  seed = SEED,
) {
  return requireTool(name).invoke(state, args, { catalog, seed });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function withArena(seed: string): FarmState {
  return {
    ...buildStartingState(catalog),
    competitors: createCompetitorArenaState(competitors, seed),
  };
}

describe('NPC-01 immediate contractor booking applies the NPC share', () => {
  test('the immediate gate refuses a farm-only sized booking and quotes the published row', async () => {
    const run = await createRun({ seed: SEED });
    const base = run.state;
    expect(base.competitors?.competitors?.length ?? 0).toBeGreaterThan(0);
    const fieldId = base.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing opening field');
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field, index) =>
        index === 0 ? { ...field, acres: 100 } : field,
      ),
    };
    const weekIndex = Math.floor((state.clock.day - 1) / 7);
    const quote = contractorWeekQuote(SEED, 'tiling', weekIndex, 0);
    const context = contractorContext(state, 'tiling', weekIndex);
    const npcAvailable = contractorAvailableCrewDays(quote, context);
    const farmOnlyAvailable = contractorAvailableCrewDays(quote, {
      ...context,
      npcBookedSharePct: 0,
    });
    expect(npcAvailable).toBeLessThan(10);
    expect(farmOnlyAvailable).toBeGreaterThanOrEqual(10);

    const market = dataOf(invoke('get_contractor_market', state, {}));
    const rows = market['quotes'] as readonly {
      readonly service: string;
      readonly weeks: readonly { readonly remainingCapacityPct: number }[];
    }[];
    const publishedRow = rows
      .find((row) => row.service === 'tiling')
      ?.weeks.find((_week, index) => index === 0);
    if (publishedRow === undefined) throw new Error('missing tiling quote row');

    const refused = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId,
    });
    expect(refused.code).toBe('CONTRACTOR_UNAVAILABLE');
    expect(dataOf(refused)['remainingCapacityPct']).toBe(
      publishedRow.remainingCapacityPct,
    );
  });

  test('the same booking succeeds with the arena removed (farm-only capacity)', async () => {
    const run = await createRun({ seed: SEED });
    const { competitors: _arena, ...withoutArena } = run.state;
    const state: FarmState = {
      ...withoutArena,
      fields: run.state.fields.map((field, index) =>
        index === 0 ? { ...field, acres: 100 } : field,
      ),
    };
    const fieldId = state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing opening field');
    const result = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId,
    });
    expect(result.code).toBe('OK');
  });
});

describe('NPC-03 competitor standing is a live bounded race', () => {
  test('a fixed-seed arena advances standing inside 0..100 over a year', () => {
    let state = withArena('arena-standing');
    const opening = (state.competitors?.competitors ?? []).map(
      (row) => row.standing ?? 50,
    );
    for (let day = 2; day <= 366; day += 1) {
      state = advanceCompetitorArenaState(
        state,
        competitors,
        clockAtTick((day - 1) * 4),
      );
    }
    const ending = (state.competitors?.competitors ?? []).map(
      (row) => row.standing ?? 50,
    );
    expect(ending.some((value, index) => value !== opening[index])).toBe(true);
    for (const standing of ending) {
      expect(Number.isInteger(standing)).toBe(true);
      expect(standing).toBeGreaterThanOrEqual(0);
      expect(standing).toBeLessThanOrEqual(100);
    }
  });

  test('preview and engine ticks agree on standing and a no-op tick does not move it', () => {
    const seed = 'arena-standing-parity';
    const clock = clockAtTick(4);
    const engine = advanceCompetitorArenaState(
      withArena(seed),
      competitors,
      clock,
    );
    const preview = advanceCompetitorArena(
      createCompetitorArena(competitors, seed),
      { day: 2 },
    );
    for (const row of preview.competitors) {
      const engineRow = (engine.competitors?.competitors ?? []).find(
        (candidate) => candidate.id === row.id,
      );
      expect(engineRow?.standing).toBe(row.standing);
    }
    expect(advanceCompetitorArenaState(engine, competitors, clock)).toBe(
      engine,
    );
    // A flat/negative return never pushes standing outside the scale.
    expect(competitorStandingDelta(0)).toBe(0);
    expect(competitorStandingDelta(-10_000)).toBeGreaterThanOrEqual(-2);
    expect(competitorStandingDelta(10_000)).toBeLessThanOrEqual(2);
  });
});

describe('NPC-04 NPC supply settles the market close and reads stay pure', () => {
  test('market pressure moves the realised close and get_competitors is read-only', () => {
    const seeded = withArena('arena-pressure');
    const empty = buildStartingState(catalog);
    const system = createMarketSystem(catalog.grainHandling);
    const clock = clockAtTick(2);
    const pressured = system.run(seeded, { completedClock: clock, seed: SEED });
    const unpressured = system.run(empty, {
      completedClock: clock,
      seed: SEED,
    });
    const corn = (candidate: FarmState) =>
      candidate.market?.pricesCents.corn ?? NaN;
    expect(corn(pressured)).toBeLessThan(corn(unpressured));

    const arena = createCompetitorArenaState(competitors, SEED);
    const state: FarmState = {
      ...buildStartingState(catalog),
      competitors: arena,
    };
    const before = stateHash(state);
    const marketBefore = JSON.stringify(state.market?.pricesCents ?? {});
    const observed = invoke('get_competitors', state, {});
    expect(observed.code).toBe('OK');
    expect(stateHash(state)).toBe(before);
    expect(JSON.stringify(state.market?.pricesCents ?? {})).toBe(marketBefore);
  });
});

describe('NPC-05 relative-NAV evidence is emitted beside the attempt manifest', () => {
  test('a completed attempt carries relativeNav evidence and the arena is projected', async () => {
    const attempt: SeasonModelAttempt = {
      runId: 'npc-competitor-v6-attempt',
      seasonId: 'npc-competitor-v6-season',
      modelKey: 'scripted-model',
      seed: SEED,
      seedIndex: 0,
      runNumber: 1,
      status: 'declared',
    };
    const result = await executeAttempt(
      attempt,
      new ScriptedProvider([]),
      { maxRoundsPerPhase: 1 },
      1,
      catalog,
    );
    expect(result.manifest.relativeNav).toBeDefined();
    expect(result.manifest.relativeNav?.competitorCount).toBe(
      competitors.competitors.length,
    );
    expect(result.manifest.relativeNav?.rows.some((row) => row.isFarm)).toBe(
      true,
    );

    const arena = competitorArenaFromState(
      createCompetitorArenaState(competitors, SEED),
      { seed: SEED, definitions: competitors.competitors },
    );
    const evidence = relativeNavEvidence(1_000_000_000, arena);
    expect(evidence.competitorCount).toBe(competitors.competitors.length);
  }, 60_000);
});
