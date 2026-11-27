/** G2 run-config and competitor integration. */
import { afterEach, describe, expect, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createCompetitorArenaState } from '../../../src/farmbench/engine/competitor-arena.ts';
import {
  createRun,
  endPhase,
  snapshot,
} from '../../../src/farmbench/engine/facade.ts';
import { shockFrequencyMultiplierFor } from '../../../src/farmbench/engine/run-config.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { writeRunArchiveManifest } from '../../../src/farmbench/persistence/archive.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  driverWithinBand,
  runLifecycleDriver,
} from '../../../src/farmbench/runner/lifecycle-drivers.ts';
import {
  collectArchiveEvidence,
  collectAutomatedValidityEvidence,
  parseCalibrationEvidence,
} from '../../../src/farmbench/validity/evidence.ts';
import {
  collectDominanceEvidence,
  collectExploitSuiteEvidence,
  runAdvancedSystemsExploitChecks,
  runExploitBotSuite,
} from '../../../src/farmbench/validity/exploits.ts';
import { validityReleaseReport } from '../../../src/farmbench/validity/gates.ts';

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

// @lat: [[unit-validity#Validity unit tests#G2 run-config and competitor integration]]
describe('G2 run-config and competitor integration', () => {
  test('createRun applies explicit difficulty directly and preserves the canonical default', async () => {
    const catalog = await loadCatalogBundle();
    const canonical = await createRun({ seed: 'g2-config', catalog });
    const built = buildStartingState(catalog);
    expect(canonical.state.runConfig).toEqual({ weatherSeed: 'g2-config' });
    expect(canonical.state.competitors?.competitors?.length).toBeGreaterThan(0);
    expect(snapshot(canonical).stateHash).toBe(
      snapshot({
        seed: 'g2-config',
        catalogHash: catalog.hash,
        catalog,
        state: {
          ...built,
          runConfig: { weatherSeed: 'g2-config' },
          ...(catalog.competitors === undefined
            ? {}
            : {
                competitors: createCompetitorArenaState(
                  catalog.competitors,
                  'g2-config',
                ),
              }),
        },
      }).stateHash,
    );

    const hard = await createRun({
      seed: 'g2-config',
      catalog,
      difficulty: 'hard',
    });
    const stress = await createRun({
      seed: 'g2-config',
      catalog,
      difficulty: 'stress',
      observability: 'delayed',
    });
    expect(hard.state.finance.cashCents).toBe(6_500_000);
    expect(stress.state.finance.cashCents).toBe(4_000_000);
    expect(hard.state.runConfig?.difficulty).toBe('hard');
    expect(hard.state.runConfig?.observability).toBe('noisy');
    expect(stress.state.runConfig?.observability).toBe('delayed');
    expect(shockFrequencyMultiplierFor(hard.state.runConfig)).toBe(1.5);
    expect(shockFrequencyMultiplierFor(stress.state.runConfig)).toBe(2.5);
    expect(hard.state.competitors?.competitors?.length).toBeGreaterThan(0);

    const replay = await createRun({
      seed: 'g2-config',
      catalog,
      difficulty: 'hard',
    });
    expect(snapshot(replay).stateHash).toBe(snapshot(hard).stateHash);
    const otherSeed = await createRun({
      seed: 'g2-config-other',
      catalog,
      difficulty: 'hard',
    });
    expect(snapshot(otherSeed).stateHash).not.toBe(snapshot(hard).stateHash);
  });

  test('competitor arena advances in tick order and is exposed through tools', async () => {
    const run = await createRun({ seed: 'g2-arena', difficulty: 'standard' });
    expect(run.state.competitors?.competitors?.length ?? 0).toBeGreaterThan(0);
    const session = createSession(run);
    const shared = await invokeTool(session, 'get_shared_market', {});
    expect(shared.code).toBe('OK');
    expect(
      (shared.data as { competitorCount: number }).competitorCount,
    ).toBeGreaterThan(0);
    const slots = await invokeTool(session, 'get_elevator_slots', {});
    expect(slots.code).toBe('OK');
    expect((slots.data as { slots: unknown[] }).slots.length).toBeGreaterThan(
      0,
    );
    const competitors = await invokeTool(session, 'get_competitors', {});
    expect(competitors.code).toBe('OK');
    expect(
      (competitors.data as { competitors: unknown[] }).competitors.length,
    ).toBe(run.state.competitors?.competitors?.length ?? 0);
    const config = await invokeTool(session, 'get_run_config', {});
    expect(config.code).toBe('OK');
    expect(
      (config.data as { runConfig: { difficulty: string } }).runConfig
        .difficulty,
    ).toBe('standard');

    let ticked = run;
    for (let tick = 0; tick < 5; tick += 1) ticked = endPhase(ticked);
    expect(ticked.state.clock.day).toBe(2);
    expect(ticked.state.competitors?.lastUpdateDay).toBe(2);
    for (const competitor of ticked.state.competitors?.competitors ?? []) {
      expect(Number.isFinite(competitor.navCents)).toBe(true);
      expect(competitor.lastActionDay).toBe(2);
    }
  });

  test('canonical crops-only multi-field driver is deterministic and in band', async () => {
    const first = await runLifecycleDriver('crops_only', 'g2-crops', 365);
    const second = await runLifecycleDriver('crops_only', 'g2-crops', 365);
    expect(first.days).toBe(365);
    expect(first.ticks).toBe(1460);
    expect(first.finalHash).toBe(second.finalHash);
    expect(first.navCents).toBe(second.navCents);
    expect(first.openingNavCents).toBeGreaterThan(0);
    expect(
      driverWithinBand(
        'crops_only',
        first.openingNavCents ?? 1,
        first.navCents,
      ),
    ).toBe(true);
    expect(first.outcome).toBe('completed');
  }, 120_000);
});

// @lat: [[unit-validity#Validity unit tests#G2 exploit, dominance and validity evidence]]
describe('G2 exploit, dominance and validity evidence', () => {
  test('frontier probes cover options, NPCs, delegation, difficulty and observability', () => {
    const probe = runAdvancedSystemsExploitChecks();
    expect(probe.results).toHaveLength(5);
    expect(probe.marginHeld).toBe(true);
    expect(probe.violations).toEqual([]);
    expect(runExploitBotSuite().results).toHaveLength(18);
    expect(collectExploitSuiteEvidence()).toEqual({
      total: 23,
      passed: 23,
      confirmedScoreBreaking: 0,
    });
    const dominance = collectDominanceEvidence(2);
    expect(dominance.strategies).toBe(23);
    expect(dominance.seeds).toBe(2);
    expect(dominance.obviousRiskFreeDominant).toBe(false);
    const swept = collectDominanceEvidence();
    expect(swept.seeds).toBe(4);

    expect(
      runAdvancedSystemsExploitChecks({
        option: {
          kind: 'call',
          strikeCentsPerUnit: 100,
          underlyingPriceCents: 200,
          premiumCentsPerUnit: 10,
          quantity: 1,
        },
      }).violations,
    ).toEqual(['option-immediate-exercise']);
    expect(
      runAdvancedSystemsExploitChecks({
        delegation: {
          allowedTools: ['get_fields'],
          requestedTools: ['sell_spot'],
          stateChanged: true,
        },
      }).violations,
    ).toEqual(['delegation-tool-boundary']);
    expect(
      runAdvancedSystemsExploitChecks({
        difficulty: { baselineNavCents: 10, configuredNavCents: 11 },
      }).violations,
    ).toEqual(['difficulty-score-neutrality']);
    expect(
      runAdvancedSystemsExploitChecks({
        observability: {
          hiddenStateVisible: true,
          stateChangedByObservation: false,
        },
      }).violations,
    ).toEqual(['observability-state-neutrality']);
  });

  test('automated evidence collection fills V6/V7/V9 and fails missing sections closed', async () => {
    const evidence = collectAutomatedValidityEvidence();
    expect(evidence.v6).toBeDefined();
    expect(evidence.v7).toBeDefined();
    expect(evidence.v9).toBeDefined();
    const incomplete = validityReleaseReport(evidence, {});
    expect(incomplete.publishable).toBe(false);
    expect(
      incomplete.results
        .filter((result) => !result.pass)
        .map((result) => result.id),
    ).toEqual(['V1', 'V2', 'V3', 'V4', 'V5', 'V8']);

    const directory = await mkdtemp(join(tmpdir(), 'farmbench-g2-'));
    temporaryDirectories.push(directory);
    await writeFile(join(directory, 'run.sqlite'), 'saved', 'utf8');
    await writeRunArchiveManifest(directory, 'g2-archive');
    const archives = await collectArchiveEvidence([
      {
        directory,
        runId: 'g2-archive',
        requiredRecordsPresent: true,
        reportMatchesSavedScore: true,
      },
    ]);
    expect(archives).toMatchObject([
      {
        runId: 'g2-archive',
        checksumValid: true,
        requiredRecordsPresent: true,
        reportMatchesSavedScore: true,
        rootHash: expect.stringMatching(/^[0-9a-f]{64}$/),
      },
    ]);
    expect(
      parseCalibrationEvidence({
        v8: { metrics: [{ id: 'metric', withinBand: true }] },
      }),
    ).toEqual([{ id: 'metric', withinBand: true }]);
    expect(() => parseCalibrationEvidence({ v8: {} })).toThrow(/metrics/);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(collectArchiveEvidence).not.toBeAny();
expectTypeOf(collectAutomatedValidityEvidence).not.toBeAny();
expectTypeOf(collectDominanceEvidence).not.toBeAny();
expectTypeOf(collectExploitSuiteEvidence).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(driverWithinBand).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(parseCalibrationEvidence).not.toBeAny();
expectTypeOf(runAdvancedSystemsExploitChecks).not.toBeAny();
expectTypeOf(runExploitBotSuite).not.toBeAny();
expectTypeOf(runLifecycleDriver).not.toBeAny();
expectTypeOf(shockFrequencyMultiplierFor).not.toBeAny();
expectTypeOf(snapshot).not.toBeAny();
expectTypeOf(validityReleaseReport).not.toBeAny();
expectTypeOf(writeRunArchiveManifest).not.toBeAny();
