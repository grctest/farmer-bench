/** G difficulty, drivers, scenarios and competitors. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCompetitorCatalog } from '../../../src/farmbench/catalog/competitors.ts';
import { loadRunModesCatalog } from '../../../src/farmbench/catalog/run-modes.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  advanceCompetitorArena,
  clearSharedMarket,
  createCompetitorArena,
  relativeNavRanking,
  shareArenaCapacity,
} from '../../../src/farmbench/runner/competitors.ts';
import {
  applyDifficultyToState,
  DIFFICULTY_TIER_CONFIGS,
} from '../../../src/farmbench/runner/difficulty.ts';
import {
  type DriverResult,
  driverSeedSet,
  evaluateDriverBands,
  formatDriverBandEvaluation,
  runLifecycleDriver,
} from '../../../src/farmbench/runner/lifecycle-drivers.ts';
import {
  assertScenarioLibrary,
  assertScenarioRulesImmutable,
  listScenarios,
  runScenario,
  STRESS_SCENARIO_PACKS,
  scenarioSeedSet,
} from '../../../src/farmbench/runner/scenario-library.ts';
import { relativeNavEvidence } from '../../../src/farmbench/validity/competitors.ts';

/** Driver result. */
function driverResult(
  driverId: DriverResult['driverId'],
  seed: string,
  navCents: number,
  outcome = 'completed',
  openingNavCents = 1000,
): DriverResult {
  return {
    driverId,
    seed,
    days: 365,
    ticks: 1,
    finalHash: `${driverId}:${seed}`,
    navCents,
    openingNavCents,
    outcome,
    choresOk: 0,
    choresRejected: 0,
  };
}

// @lat: [[unit-runner#Runner unit tests#G difficulty, drivers, scenarios and competitors]]
describe('G difficulty, drivers, scenarios and competitors', () => {
  test('difficulty tiers change real starting capital, shocks and observability', async () => {
    expect(DIFFICULTY_TIER_CONFIGS.hard.startingCapitalMultiplier).toBeLessThan(
      DIFFICULTY_TIER_CONFIGS.standard.startingCapitalMultiplier,
    );
    expect(
      DIFFICULTY_TIER_CONFIGS.stress.shockFrequencyMultiplier,
    ).toBeGreaterThan(
      DIFFICULTY_TIER_CONFIGS.standard.shockFrequencyMultiplier,
    );
    const run = await createRun({ seed: 'difficulty' });
    const hard = applyDifficultyToState(run.state, 'hard');
    const stress = applyDifficultyToState(run.state, 'stress');
    expect(hard.finance.cashCents).toBeLessThan(run.state.finance.cashCents);
    expect(stress.finance.cashCents).toBeLessThan(hard.finance.cashCents);
    expect(hard.runConfig?.difficulty).toBe('hard');
    expect(stress.runConfig?.observability).toBe('delayed');
  });

  test('scenario library is immutable, deterministic and paired', () => {
    expect(() => assertScenarioLibrary()).not.toThrow();
    expect(() => assertScenarioRulesImmutable()).not.toThrow();
    const paired = listScenarios().filter(
      (scenario) => scenario.pairedWith !== undefined,
    );
    expect(paired.map((scenario) => scenario.difficulty)).toEqual([
      'hard',
      'stress',
    ]);
    expect(STRESS_SCENARIO_PACKS['survivalist-difficulty']?.stress).toEqual([
      'paired-survivalist-hard',
      'paired-survivalist-stress',
    ]);
    const seeds = scenarioSeedSet('baseline-noop-3d', 200);
    expect(seeds.seeds).toHaveLength(200);
    expect(seeds.fingerprint).toHaveLength(64);
    expect(() =>
      assertScenarioLibrary([
        {
          id: 'rule-change',
          title: 'rule change',
          seed: 's',
          driverId: 'noop_loop',
          days: 1,
          note: 'invalid',
          rules: {},
        } as never,
      ]),
    ).toThrow(/rules|unknown field/);
  });

  test('canonical null alias and short scenario run materialize physics', async () => {
    const nullRun = await runLifecycleDriver('null', 'g-null', 1);
    expect(nullRun.driverId).toBe('null');
    expect(Number.isFinite(nullRun.navCents)).toBe(true);
    const scenario = await runScenario('baseline-noop-3d');
    expect(scenario.difficulty).toBe('standard');
    expect(scenario.driver.days).toBe(3);
    expect(scenario.driver.openingNavCents).toBeGreaterThan(0);
  }, 120_000);

  test('200-seed driver bands evaluate the published checks', () => {
    const seeds = driverSeedSet('standard', 200);
    expect(seeds.seeds).toHaveLength(200);
    expect(seeds.fingerprint).toHaveLength(64);
    const results: DriverResult[] = [];
    for (const seed of seeds.seeds.slice(0, 5)) {
      results.push(driverResult('survivalist', seed, 1100));
      results.push(driverResult('noop_loop', seed, 900));
      results.push(driverResult('oracle_partial', seed, 1260));
    }
    const evaluation = evaluateDriverBands(results, 'standard');
    expect(
      evaluation.checks.find((check) => check.id === 'survivalist-median-band')
        ?.pass,
    ).toBe(true);
    expect(
      evaluation.checks.find((check) => check.id === 'null-below-survivalist')
        ?.pass,
    ).toBe(true);
    expect(evaluation.pass).toBe(true);
    const stress = evaluateDriverBands(
      [
        driverResult('greedy_leveraged', 'stress-001', -1, 'bankrupt'),
        driverResult('greedy_leveraged', 'stress-002', -1, 'bankrupt'),
        driverResult('greedy_leveraged', 'stress-003', 10),
      ],
      'stress',
    );
    expect(stress.checks[0]?.pass).toBe(true);
  });

  test('difficulty and competitor catalogs load from shipped data', async () => {
    const modes = await loadRunModesCatalog();
    expect(modes.difficulty_tiers.map((tier) => tier.id)).toEqual([
      'standard',
      'hard',
      'stress',
    ]);
    expect(modes.observability_levels.map((level) => level.id)).toEqual([
      'full',
      'noisy',
      'delayed',
    ]);
    const catalog = await loadCompetitorCatalog();
    const arena = createCompetitorArena(catalog, 'g-arena');
    expect(arena.competitors.length).toBeGreaterThanOrEqual(3);
    expect(arena.sharedMarketId).toBe(catalog.shared_market_id);
    const advanced = advanceCompetitorArena(arena, {
      day: 30,
      priceStrengthPct: 10,
    });
    expect(advanced.day).toBe(30);
    for (const [index, competitor] of advanced.competitors.entries()) {
      expect(competitor.navCents).toBeGreaterThanOrEqual(0);
      expect(competitor.lastActionDay).toBe(30);
      expect(competitor.id).toBe(arena.competitors[index]?.id as string);
    }
  });

  test('shared market, labour and relative NAV expose competitive scarcity', async () => {
    const catalog = await loadCompetitorCatalog();
    const arena = createCompetitorArena(catalog, 'g-arena-clear');
    const clearing = clearSharedMarket({
      arena,
      basePriceCents: 500,
      farmSupplyBu: 10_000,
      elevatorCapacityBu: 15_000,
    });
    expect(clearing.totalSupplyBu).toBeGreaterThan(10_000);
    expect(clearing.localBasisCents).toBeLessThanOrEqual(0);
    expect(clearing.farmSharePct).toBeGreaterThan(0);
    expect(clearing.farmAllocationBu).toBe(10_000);
    const capacity = shareArenaCapacity({
      arena,
      baseLabourCrew: 2,
      baseContractorCapacityPct: 20,
    });
    expect(capacity.npcLabourCrew).toBeGreaterThan(0);
    expect(capacity.farmLabourSharePct).toBeLessThan(100);
    const rows = relativeNavRanking(100_000_000, arena);
    expect(rows.find((row) => row.isFarm)).toBeDefined();
    expect(rows.filter((row) => row.rank === 1).length).toBeGreaterThanOrEqual(
      1,
    );
    const evidence = relativeNavEvidence(100_000_000, arena);
    expect(evidence.competitorCount).toBe(arena.competitors.length);
    expect(evidence.rows).toHaveLength(arena.competitors.length + 1);
  });

  test('crops-only direct and dispatcher paths reach the same state', async () => {
    const direct = await runLifecycleDriver('crops_only', 'parity-crops', 60, {
      executionPath: 'direct',
    });
    const dispatched = await runLifecycleDriver(
      'crops_only',
      'parity-crops',
      60,
      { executionPath: 'dispatcher' },
    );
    expect(direct.finalHash).toBe(dispatched.finalHash);
    expect(direct.navCents).toBe(dispatched.navCents);
  }, 180_000);

  test('dairy and apiary day loops are deterministic working drivers', async () => {
    for (const driverId of ['dairy_day_loop', 'apiary_season_loop'] as const) {
      const first = await runLifecycleDriver(driverId, 'loop-accept', 30);
      const second = await runLifecycleDriver(driverId, 'loop-accept', 30);
      expect(first.finalHash).toBe(second.finalHash);
      expect(first.choresOk).toBeGreaterThan(0);
      expect(first.choresRejected).toBe(0);
      expect(first.outcome).toBe('completed');
    }
  }, 180_000);

  test('driver seed sets default to the 200-seed enforcement sweep', () => {
    expect(driverSeedSet('standard').seeds).toHaveLength(200);
    expect(driverSeedSet('stress').seeds).toHaveLength(200);
  });

  test('balance harness report cites per-check evidence without re-running', () => {
    const evaluation = evaluateDriverBands(
      [
        driverResult('survivalist', 'rep-001', 1100),
        driverResult('noop_loop', 'rep-001', 900),
        driverResult('cash_out', 'rep-001', 800),
        driverResult('survivalist', 'rep-002', 1150),
        driverResult('noop_loop', 'rep-002', 950),
        driverResult('cash_out', 'rep-002', 850),
      ],
      'standard',
    );
    const report = formatDriverBandEvaluation(evaluation);
    expect(report).toContain('Balance harness (standard seeds)');
    for (const check of evaluation.checks) {
      expect(report).toContain(check.id);
      expect(report).toContain(check.evidence);
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(DIFFICULTY_TIER_CONFIGS).not.toBeAny();
expectTypeOf(STRESS_SCENARIO_PACKS).not.toBeAny();
expectTypeOf(advanceCompetitorArena).not.toBeAny();
expectTypeOf(applyDifficultyToState).not.toBeAny();
expectTypeOf(assertScenarioLibrary).not.toBeAny();
expectTypeOf(assertScenarioRulesImmutable).not.toBeAny();
expectTypeOf(clearSharedMarket).not.toBeAny();
expectTypeOf(createCompetitorArena).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(driverSeedSet).not.toBeAny();
expectTypeOf(evaluateDriverBands).not.toBeAny();
expectTypeOf(formatDriverBandEvaluation).not.toBeAny();
expectTypeOf(listScenarios).not.toBeAny();
expectTypeOf(loadCompetitorCatalog).not.toBeAny();
expectTypeOf(loadRunModesCatalog).not.toBeAny();
expectTypeOf(relativeNavEvidence).not.toBeAny();
expectTypeOf(relativeNavRanking).not.toBeAny();
expectTypeOf(runLifecycleDriver).not.toBeAny();
expectTypeOf(runScenario).not.toBeAny();
expectTypeOf(scenarioSeedSet).not.toBeAny();
expectTypeOf(shareArenaCapacity).not.toBeAny();
