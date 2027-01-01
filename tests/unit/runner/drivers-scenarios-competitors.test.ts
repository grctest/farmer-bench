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
  COLD_START_DRIVER_HORIZON_DAYS,
  COLD_START_DRIVER_ID,
  COLD_START_DRIVER_SEEDS,
  COLD_START_DRIVER_SPEC,
  COLD_START_LENSES,
  COUNTERFACTUAL_LENS_IDS,
  ENVIRONMENTAL_LENSES,
  environmentalLensCounterfactual,
  evaluateColdStartDrivers,
  evaluatePairedEnvironmentalLenses,
  lensCounterfactualSpec,
  PAIRED_ENVIRONMENTAL_LENSES,
} from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import {
  assertScenarioLibrary,
  assertScenarioRulesImmutable,
  listScenarios,
  runLensCounterfactual,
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
      'missing',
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

  test('paired environmental lens deltas replay deterministically on a fixed seed', async () => {
    const state = (await createRun({ seed: 'paired-driver' })).state;
    const first = evaluatePairedEnvironmentalLenses(state);
    const second = evaluatePairedEnvironmentalLenses(state);
    expect(first).toEqual(second);
    for (const result of first) {
      expect(result.deltaNAVCents).toBeGreaterThan(0);
      expect(result.carefulNavCents).toBeGreaterThan(result.controlNavCents);
    }
    expect(first.map((result) => result.id)).toEqual(
      PAIRED_ENVIRONMENTAL_LENSES.map((spec) => spec.id),
    );
    for (const lens of ENVIRONMENTAL_LENSES) {
      const result = environmentalLensCounterfactual(state, lens);
      expect(result.deltaNAVCents).toBe(result.deltaCents);
    }
  });
});

describe('cold-start 365-day season driver', () => {
  test('publishes a 365-day laid-up/winter vs exposed/summer spec on seeds 1/2/3', () => {
    expect(COLD_START_DRIVER_ID).toBe('cold_start');
    expect(COLD_START_DRIVER_HORIZON_DAYS).toBe(365);
    expect(COLD_START_DRIVER_SEEDS).toEqual(['1', '2', '3']);
    expect(COLD_START_LENSES).toHaveLength(1);
    const spec = lensCounterfactualSpec(COLD_START_DRIVER_ID);
    expect(spec).toBe(COLD_START_DRIVER_SPEC);
    expect(spec.horizonDays).toBe(365);
    expect(spec.family).toBe('environmental');
    expect(spec.metric).toBe('nav');
    expect(spec.arms).toEqual(['laid_up_winter', 'exposed_summer']);
    expect(spec.seam).toContain('repairs');
    expect(spec.steps?.some((step) => step.tool === 'end_phase')).toBe(true);
    expect(COUNTERFACTUAL_LENS_IDS).not.toContain(COLD_START_DRIVER_ID);
  });

  test('publishes realized condition, downtime, repair cash and NAV on each seed', async () => {
    for (const seed of COLD_START_DRIVER_SEEDS) {
      const state = (await createRun({ seed })).state;
      const results = evaluateColdStartDrivers(state, [seed]);
      expect(results).toHaveLength(1);
      const result = results[0];
      if (result === undefined) throw new Error('no cold-start result');
      expect(evaluateColdStartDrivers(state, [seed])[0]).toEqual(result);
      expect(result.id).toBe(COLD_START_DRIVER_ID);
      expect(result.seed).toBe(seed);
      expect(result.horizonDays).toBe(365);
      expect(result.careful.arm).toBe('laid_up_winter');
      expect(result.control.arm).toBe('exposed_summer');
      for (const row of [result.careful, result.control]) {
        expect(row.seed).toBe(seed);
        expect(row.horizonDays).toBe(365);
        expect(row.proxy).toBe(true);
        expect(row.conditionPct).toBeGreaterThan(0);
        expect(row.downtimeDays).toBeGreaterThanOrEqual(0);
        expect(row.repairCashCents).toBeGreaterThanOrEqual(0);
        expect(Number.isFinite(row.navCents)).toBe(true);
      }
      expect(result.pass).toBe(true);
      expect(result.deltaNAVCents).toBe(
        result.careful.navCents - result.control.navCents,
      );
      expect(result.deltaNAVCents).toBeGreaterThan(0);
      expect(result.deltaConditionPct).toBeGreaterThan(0);
      expect(result.deltaDowntimeDays).toBeLessThanOrEqual(0);
    }
  });

  test('drives both arms through public tools on the fixed seeds', async () => {
    for (const seed of COLD_START_DRIVER_SEEDS) {
      const result = await runLensCounterfactual(COLD_START_DRIVER_ID, seed);
      expect(result.lens).toBe(COLD_START_DRIVER_ID);
      expect(result.seed).toBe(seed);
      expect(result.arms).toEqual(['laid_up_winter', 'exposed_summer']);
      expect(result.carefulHash).not.toBe(result.controlHash);
      expect(result.navDeltaCents).toBe(
        result.carefulNavCents - result.controlNavCents,
      );
      expect(result.pass).toBe(true);
      expect(result.proxy).toBe(true);
    }
  }, 300_000);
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
