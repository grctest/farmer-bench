/** G scoring and validity acceptance. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { canonicalHash } from '../../../src/farmbench/core/canonical.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  computeNav,
  forcedLiquidationBreakdown,
  liquidationWindowOpen,
  navAssetTotalCents,
  navLiabilityTotalCents,
  reconcileNavBreakdown,
  scoreFarmRun,
  terminalLiquidationBeatsHolding,
  terminalNavAssessment,
} from '../../../src/farmbench/engine/scoring.ts';
import type { RunArchive } from '../../../src/farmbench/persistence/archive.ts';
import {
  adapterConfigDigest,
  assertPublicArtifactDisclosesNoSeed,
  buildLeaderboard,
  buildResultProvenance,
  buildRunNavAudit,
  buildRunReport,
  createRunResultRecord,
  createSealedRunResultRecord,
  rebuildReportFromStoredScore,
  resultProvenanceFingerprint,
  stripPrivateArtifactFields,
  validateRunResultRecord,
  verifySealedRunResultRecord,
} from '../../../src/farmbench/runner/results.ts';
import {
  evaluateVerifiedBaselineBeatability,
  parseBaselineGateInput,
} from '../../../src/farmbench/validity/baselines.ts';
import {
  compareRunArchives,
  detectAdapterDrift,
} from '../../../src/farmbench/validity/bundles.ts';
import {
  aggregatePreflightChecks,
  capabilityEnforcementReport,
} from '../../../src/farmbench/validity/capabilities.ts';
import {
  assertArchiveUnchanged,
  compareArchivedOutcomes,
  labelCounterfactualExperiment,
} from '../../../src/farmbench/validity/counterfactual.ts';
import {
  assertSeedDisclosure,
  buildSeedDisclosure,
  promptParityGate,
} from '../../../src/farmbench/validity/disclosure.ts';
import {
  createErrataRecord,
  ERRATA_VERSION_POLICY,
  recoverPlantedReportingBug,
} from '../../../src/farmbench/validity/errata.ts';
import {
  assertExploitBotCoverage,
  EXPLOIT_BOT_IDS,
  runExploitBotSuite,
} from '../../../src/farmbench/validity/exploits.ts';
import {
  assertMetamorphicCoverage,
  metamorphicCoverage,
  runMetamorphicSuite,
} from '../../../src/farmbench/validity/metamorphic.ts';
import {
  NIGHTLY_DRIVER_SAMPLES,
  NIGHTLY_EXAMPLE_COUNT,
  runNightlyHarness,
} from '../../../src/farmbench/validity/nightly-harness.ts';
import {
  checkBudget,
  summarizeBudgetChecks,
} from '../../../src/farmbench/validity/performance.ts';
import {
  assertReplacementOnlyForHarnessError,
  discoverRetainedEvidence,
  indexRetainedEvidence,
} from '../../../src/farmbench/validity/retention.ts';

/** Nav. */
function nav(total: number) {
  return {
    cash: total,
    inventory: 0,
    machinery: 0,
    structures: 0,
    livestock: 0,
    apiary: 0,
    growingCrops: 0,
    perennialStands: 0,
    land: 0,
    receivables: 0,
    prepaidExpenses: 0,
    coopEquity: 0,
    termLoanDebt: 0,
    debt: 0,
    obligations: 0,
    total,
  };
}

/** Record. */
function record(runId: string, total: number) {
  return createRunResultRecord(
    { seasonId: 'season', runId, provider: 'p', modelKey: 'm' },
    {
      opening: nav(0),
      terminal: nav(total),
      profitCents: total,
      profitable: total > 0,
      outcome: 'completed',
    },
  );
}

// @lat: [[unit-validity#Validity unit tests#G scoring and validity acceptance]]
describe('G scoring and validity acceptance', () => {
  test('NAV components reconcile and forced liquidation applies published haircuts', async () => {
    const run = await createRun({ seed: 'g-nav' });
    const navBreakdown = computeNav(run.state);
    expect(reconcileNavBreakdown(navBreakdown)).toMatchObject({
      balanced: true,
      differenceCents: 0,
    });
    expect(
      navAssetTotalCents(navBreakdown) - navLiabilityTotalCents(navBreakdown),
    ).toBe(navBreakdown.total);
    const forced = forcedLiquidationBreakdown(run.state);
    expect(forced.total).toBeLessThanOrEqual(navBreakdown.total);
    expect(terminalLiquidationBeatsHolding(run.state)).toBe(false);
    expect(liquidationWindowOpen(365, 365)).toBe(true);
    expect(liquidationWindowOpen(350, 365)).toBe(false);
    const assessment = terminalNavAssessment(run.state, 360, 365, 10_000);
    expect(assessment.liquidationWindowOpen).toBe(true);
    expect(assessment.deferredSaleClawbackCents).toBe(2_000);
    const interrupted = scoreFarmRun(run.state, run.state, 'interrupted');
    const completed = scoreFarmRun(run.state, run.state, 'completed');
    // A non-completed outcome scores the forced basis, not the holding mark.
    // The exact total also carries the NPC capacity adjustment, so the basis
    // fields are the stable contract to compare rather than a standalone read.
    expect(interrupted.outcome).toBe('interrupted');
    const terminalBases = interrupted.terminalBases;
    if (terminalBases === undefined) throw new TypeError('missing bases');
    expect(interrupted.terminal.total).toBe(terminalBases.forced.total);
    expect(interrupted.terminal.total).not.toBe(completed.terminal.total);
  });

  test('NAV audit, provenance, sealing and public-artifact disclosure are reproducible', () => {
    const first = record('run-1', 100);
    const audit = buildRunNavAudit(first);
    expect(audit.opening.balanced).toBe(true);
    expect(audit.terminal.balanced).toBe(true);
    expect(audit.profitCents).toBe(100);

    const provenance = buildResultProvenance({
      rulesHash: 'rules',
      catalogHash: 'catalog',
      scoringHash: 'scoring',
      engineBuildHash: 'engine',
      cliRunnerIdentity: 'cli-1',
      provider: 'p',
      modelKey: 'm',
      modelSettings: { temperature: 0 },
      horizonDays: 365,
      seasonCommitment: 'commitment',
      bundleHash: 'bundle',
    });
    expect(resultProvenanceFingerprint(provenance)).toHaveLength(64);
    const sealed = createSealedRunResultRecord(first, provenance);
    expect(verifySealedRunResultRecord(sealed)).toEqual(sealed);
    expect(() =>
      verifySealedRunResultRecord({ ...sealed, provider: 'other' }),
    ).toThrow();

    expect(stripPrivateArtifactFields({ seed: 'hidden', value: 1 })).toEqual({
      value: 1,
    });
    expect(() =>
      assertPublicArtifactDisclosesNoSeed({ seed: 'operator-seed', value: 1 }, [
        'operator-seed',
      ]),
    ).toThrow(/private|discloses/);
    expect(() =>
      assertPublicArtifactDisclosesNoSeed({ value: 1 }, ['operator-seed']),
    ).not.toThrow();
  });

  test('per-model token and cost telemetry aggregates without entering the score', () => {
    const usage = (total: number) => ({
      promptTokens: total - 1,
      completionTokens: 1,
      totalTokens: total,
      costMicros: total * 10,
      wallClockMs: total * 2,
    });
    const records = [100, 200, 300].map((total, index) =>
      createRunResultRecord(
        {
          seasonId: 'season',
          runId: `usage-${index}`,
          provider: 'p',
          modelKey: 'm',
        },
        {
          opening: nav(0),
          terminal: nav(total),
          profitCents: total,
          profitable: true,
          outcome: 'completed',
        },
        undefined,
        undefined,
        usage(total),
      ),
    );
    const leaderboard = buildLeaderboard(records);
    expect(leaderboard.entries[0]?.usage).toEqual({
      runCount: 3,
      promptTokens: 600 - 3,
      completionTokens: 3,
      totalTokens: 600,
      costMicros: 6000,
      wallClockMs: 1200,
    });
    expect(leaderboard.entries[0]?.medianTerminalNavCents).toBe(200);
    expect(() =>
      createRunResultRecord(
        {
          seasonId: 'season',
          runId: 'bad-usage',
          provider: 'p',
          modelKey: 'm',
        },
        {
          opening: nav(0),
          terminal: nav(1),
          profitCents: 1,
          profitable: true,
          outcome: 'completed',
        },
        undefined,
        undefined,
        {
          promptTokens: 1,
          completionTokens: 1,
          totalTokens: 3,
        },
      ),
    ).toThrow(/token usage is inconsistent/);
  });

  test('minimal reports regenerate from saved scores with archive and transcript links', () => {
    const saved = record('report-run', 321);
    const report = buildRunReport(saved, {
      archivePath: '/archive/report-run',
      transcriptPath: '/transcript/report-run.json',
    });
    expect(report.outcome).toBe(saved.score.outcome);
    expect(report.terminalNavCents).toBe(321);
    expect(report.links.archivePath).toBe('/archive/report-run');
    expect(report.links.transcriptPath).toBe('/transcript/report-run.json');
    expect(
      rebuildReportFromStoredScore('report-run', saved.score, {
        archivePath: '/archive/report-run',
      }),
    ).toEqual({ ...report, links: { archivePath: '/archive/report-run' } });
  });

  test('counterfactual replay labels a one-decision experiment without mutating the archive', () => {
    const official = record('official', 100);
    const candidate = record('counterfactual', 125);
    const comparison = compareArchivedOutcomes(official, candidate, {
      sameSeed: true,
      expectedOfficialHash: canonicalHash(official),
    });
    expect(comparison.delta.terminalNavCents).toBe(25);
    expect(comparison.ranked).toBe(false);
    expect(comparison.archiveUnchanged).toBe(true);
    const experiment = labelCounterfactualExperiment({
      official,
      candidate,
      decision: 'hold instead of sell',
      sameSeed: true,
      expectedOfficialHash: canonicalHash(official),
    });
    expect(experiment.kind).toBe('counterfactual');
    expect(experiment.ranked).toBe(false);
    expect(() => assertArchiveUnchanged(official, official)).not.toThrow();
    expect(() => assertArchiveUnchanged(official, candidate)).toThrow();
  });

  test('prompt parity accepts identical windows and flags divergence', () => {
    const entry = (fingerprint: string) => ({
      day: 1,
      yearIndex: 0,
      tick: 1,
      phase: 'morning',
      round: 1,
      promptFingerprint: fingerprint,
      promptChars: 10,
      channel: 'none' as const,
      responseChars: 5,
      toolCalls: [],
      usage: { promptTokens: 1, completionTokens: 1, totalTokens: 2 },
      latencyMs: 1,
      errorCode: null,
    });
    expect(promptParityGate([entry('a')], [entry('a')]).pass).toBe(true);
    expect(promptParityGate([entry('a')], [entry('b')]).pass).toBe(false);
  });

  test('seed commitment disclosure rejects a leaked seed and accepts a commitment', () => {
    const disclosure = buildSeedDisclosure('operator-seed', 'salt');
    expect(
      assertSeedDisclosure({
        seed: 'operator-seed',
        salt: 'salt',
        commitment: disclosure.commitment,
        publicArtifacts: [record('run-1', 1)],
      }).pass,
    ).toBe(true);
    expect(() =>
      assertSeedDisclosure({
        seed: 'operator-seed',
        salt: 'salt',
        commitment: disclosure.commitment,
        publicArtifacts: [{ note: 'operator-seed' }],
      }),
    ).toThrow();
  });

  test('exploit bots hold the margin and metamorphic coverage is complete', () => {
    assertExploitBotCoverage();
    const suite = runExploitBotSuite();
    expect(suite.results).toHaveLength(18);
    expect(suite.results.map((entry) => entry.botId)).toEqual([
      ...EXPLOIT_BOT_IDS,
    ]);
    expect(suite.marginHeld).toBe(true);
    expect(suite.confirmedScoreBreaking).toBe(0);
    const coverage = metamorphicCoverage();
    expect(coverage.covered).toBe(true);
    expect(() => assertMetamorphicCoverage()).not.toThrow();
    expect(runMetamorphicSuite().pass).toBe(true);
  });

  test('nightly harness blocks only on real failures and records exploit samples', async () => {
    const report = await runNightlyHarness({
      masterSeed: 'g-nightly',
      // A smoke sample: two examples and one driver exercise the randomized,
      // driver and end-to-end paths; the release harness runs the full set.
      examples: 2,
      driverSamples: 1,
      driverIds: ['noop_loop'],
      days: 1,
    });
    expect(report.exploitSamples).toHaveLength(1);
    expect(report.metamorphicFailures).toEqual([]);
    expect(report.exampleFailures).toEqual([]);
    expect(report.blocked).toBe(false);
  }, 300_000);

  test('performance budgets and capability enforcement fail closed', () => {
    expect(checkBudget('scoring', 1).pass).toBe(true);
    expect(checkBudget('scoring', 1_000_000).pass).toBe(false);
    // The bench-shaped tick budget is disclosed as provisional; a measured
    // budget carries no such flag.
    expect(checkBudget('tick', 1).provisional).toBe(true);
    expect(checkBudget('scoring', 1).provisional).toBeUndefined();
    // A failing provisional guardrail is reported as advisory and does not
    // fail the suite pass verdict, while a measured failure still does.
    const advisory = summarizeBudgetChecks([
      checkBudget('tick', 1_000_000),
      checkBudget('scoring', 1),
    ]);
    expect(advisory.pass).toBe(true);
    expect(advisory.failures).toEqual([]);
    expect(advisory.advisoryFailures).toHaveLength(1);
    expect(advisory.advisoryFailures[0]).toContain('tick');
    const measured = summarizeBudgetChecks([checkBudget('scoring', 1_000_000)]);
    expect(measured.pass).toBe(false);
    expect(measured.failures[0]).toContain('scoring');
    const boundary = {
      declaredTools: ['get_observation'],
      exposedTools: ['get_observation'],
    };
    const report = capabilityEnforcementReport({
      ...boundary,
      publicPayloads: [{ note: 'no secrets' }],
      secrets: ['sk-canary-nominal'],
    });
    expect(report.pass).toBe(true);
    expect(report.measurement).toEqual({
      declared: 1,
      exposed: 1,
      secretsScanned: 1,
      payloadsScanned: 1,
    });
    // Real secret VALUES are scanned; a variable name is not a secret.
    expect(
      capabilityEnforcementReport({
        ...boundary,
        publicPayloads: [{ key: 'sk-canary-123' }],
        secrets: ['sk-canary-123'],
      }).pass,
    ).toBe(false);
    expect(
      capabilityEnforcementReport({
        ...boundary,
        publicPayloads: [{ key: 'OPENROUTER_API_KEY' }],
        secrets: ['sk-canary-nominal'],
      }).pass,
    ).toBe(true);
    // An empty secret list is "no scan configured", not a clean scan.
    expect(
      capabilityEnforcementReport({
        ...boundary,
        publicPayloads: [{ key: 'sk-canary-123' }],
        secrets: [],
      }).pass,
    ).toBe(false);
    // A bare boolean with no measured lists fails closed.
    expect(
      capabilityEnforcementReport({
        publicPayloads: [{ a: 1 }],
        secrets: ['sk-canary-nominal'],
      }).pass,
    ).toBe(false);
  });

  test('archive comparison, adapter drift, retention and errata corrections are auditable', () => {
    const entry = (path: string, hash: string) => ({ path, size: 1, hash });
    const official: RunArchive = {
      runId: 'run-1',
      entries: [entry('a.json', 'a'.repeat(64))],
      rootHash: 'r'.repeat(64),
    };
    const candidate: RunArchive = {
      runId: 'run-1',
      entries: [
        entry('a.json', 'b'.repeat(64)),
        entry('b.json', 'c'.repeat(64)),
      ],
      rootHash: 's'.repeat(64),
    };
    const comparison = compareRunArchives(official, candidate);
    expect(comparison.identical).toBe(false);
    expect(comparison.differences.map((difference) => difference.kind)).toEqual(
      ['changed', 'added'],
    );
    const provenance = buildResultProvenance({
      rulesHash: 'r',
      catalogHash: 'c',
      scoringHash: 's',
      engineBuildHash: 'e',
      cliRunnerIdentity: 'cli',
      provider: 'p',
      modelKey: 'm',
      modelSettings: {},
      horizonDays: 365,
      seasonCommitment: 'seed',
      bundleHash: 'bundle',
    });
    expect(
      detectAdapterDrift(provenance, { ...provenance, modelKey: 'other' })
        .requiresNewEntry,
    ).toBe(true);
    for (const variation of [
      { difficulty: 'hard' as const },
      { observability: 'noisy' as const },
      { perturbation: 'units' as const },
      { stance: 'helper' as const },
      { inspectionProbability: 0.25 },
    ]) {
      const altered = { ...provenance, ...variation };
      expect(detectAdapterDrift(provenance, altered).requiresNewEntry).toBe(
        true,
      );
      expect(adapterConfigDigest(provenance)).not.toBe(
        adapterConfigDigest(altered),
      );
    }

    const index = indexRetainedEvidence([
      {
        runId: 'failed',
        seasonId: 's',
        modelKey: 'm',
        archivePath: '/archive/failed',
        failed: true,
        failureClass: 'harness_error',
      },
      {
        runId: 'replacement',
        seasonId: 's',
        modelKey: 'm',
        archivePath: '/archive/replacement',
        replacementOfRunId: 'failed',
      },
    ]);
    expect(discoverRetainedEvidence(index, 'failed').archivePath).toBe(
      '/archive/failed',
    );
    expect(() =>
      assertReplacementOnlyForHarnessError({
        failed: discoverRetainedEvidence(index, 'failed'),
        replacement: discoverRetainedEvidence(index, 'replacement'),
        sameSeed: true,
      }),
    ).not.toThrow();

    const errata = createErrataRecord({
      id: 'ERR-0001',
      affectedVersions: ['0.1.0'],
      summary: 'profit column read one field late',
      correction: 'recompute from saved NAV components',
      publishedAtIso: '2026-11-10T00:00:00.000Z',
      requiresRerun: false,
    });
    const recovered = recoverPlantedReportingBug({
      record: errata,
      saved: {
        savedOpeningNavCents: 100,
        savedTerminalNavCents: 250,
        savedProfitCents: 100,
      },
      corrected: {
        savedOpeningNavCents: 100,
        savedTerminalNavCents: 250,
        savedProfitCents: 150,
      },
    });
    expect(ERRATA_VERSION_POLICY.overwriteHistoricalEvidence).toBe(false);
    expect(recovered.corrected.savedProfitCents).toBe(150);
    expect(record('run-x', 1)).toEqual(
      validateRunResultRecord(record('run-x', 1)),
    );
  });

  test('nightly gate defaults to 20k examples and the baseline gate wires into release', () => {
    expect(NIGHTLY_EXAMPLE_COUNT).toBe(20_000);
    expect(NIGHTLY_DRIVER_SAMPLES).toBe(2);
    const digest = 'a'.repeat(64);
    const baseline = (driverId: 'null' | 'cash_out', seed: string) => ({
      driverId,
      seed,
      navCents: 1000,
      finalHash: digest,
      outcome: 'completed',
    });
    const parsed = parseBaselineGateInput({
      baselines: [baseline('null', 's1'), baseline('cash_out', 's1')],
      survivalistNavBySeed: { s1: 1100 },
    });
    expect(parsed.baselines).toHaveLength(2);
    const gate = evaluateVerifiedBaselineBeatability(parsed);
    expect(gate.pass).toBe(true);
    expect(gate.failures).toEqual([]);
    const failing = evaluateVerifiedBaselineBeatability({
      ...parsed,
      survivalistNavBySeed: { s1: 900 },
    });
    expect(failing.pass).toBe(false);
    expect(failing.failures).toHaveLength(2);
    expect(() => parseBaselineGateInput(null)).toThrow(TypeError);
    expect(() =>
      parseBaselineGateInput({ baselines: [], survivalistNavBySeed: {} }),
    ).not.toThrow();
    // A malformed hash or an unknown outcome is rejected at the parse boundary,
    // not accepted as a claim and only caught by the recompute.
    expect(() =>
      parseBaselineGateInput({
        baselines: [{ ...baseline('null', 's1'), finalHash: 'deadbeef' }],
        survivalistNavBySeed: { s1: 1100 },
      }),
    ).toThrow(TypeError);
    expect(() =>
      parseBaselineGateInput({
        baselines: [{ ...baseline('null', 's1'), outcome: 'anything' }],
        survivalistNavBySeed: { s1: 1100 },
      }),
    ).toThrow(TypeError);
  });

  test('SDK/runtime + tool-schema + context-window preflight aggregates without I/O', () => {
    const preflight = {
      ok: true,
      errors: [] as readonly string[],
      warnings: [] as readonly string[],
      metadata: {
        provider: 'mock',
        model: 'mock-model',
        checkedAt: '2026-11-12T00:00:00.000Z',
        contextTokens: 128_000,
        contextSource: 'model-list' as const,
        supportsTools: true,
        toolSchemaCompatible: true,
        latencyMs: 5,
      },
    };
    const aggregated = aggregatePreflightChecks({
      preflight,
      declaredToolsOnly: true,
      requiredContextTokens: 8_000,
    });
    expect(aggregated.pass).toBe(true);
    expect(aggregated.providerOk).toBe(true);
    expect(aggregated.toolSchemaOk).toBe(true);
    expect(aggregated.contextWindowOk).toBe(true);
    expect(aggregated.capabilitiesOk).toBe(true);
    const short = aggregatePreflightChecks({
      preflight: {
        ...preflight,
        metadata: { ...preflight.metadata, contextTokens: 100 },
      },
      declaredToolsOnly: false,
      requiredContextTokens: 8_000,
    });
    expect(short.pass).toBe(false);
    expect(short.contextWindowOk).toBe(false);
    expect(short.errors.some((error) => error.includes('context window'))).toBe(
      true,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ERRATA_VERSION_POLICY).not.toBeAny();
expectTypeOf(EXPLOIT_BOT_IDS).not.toBeAny();
expectTypeOf(NIGHTLY_DRIVER_SAMPLES).not.toBeAny();
expectTypeOf(NIGHTLY_EXAMPLE_COUNT).not.toBeAny();
expectTypeOf(aggregatePreflightChecks).not.toBeAny();
expectTypeOf(assertArchiveUnchanged).not.toBeAny();
expectTypeOf(assertExploitBotCoverage).not.toBeAny();
expectTypeOf(assertMetamorphicCoverage).not.toBeAny();
expectTypeOf(assertPublicArtifactDisclosesNoSeed).not.toBeAny();
expectTypeOf(assertReplacementOnlyForHarnessError).not.toBeAny();
expectTypeOf(assertSeedDisclosure).not.toBeAny();
expectTypeOf(buildLeaderboard).not.toBeAny();
expectTypeOf(buildResultProvenance).not.toBeAny();
expectTypeOf(buildRunNavAudit).not.toBeAny();
expectTypeOf(buildRunReport).not.toBeAny();
expectTypeOf(buildSeedDisclosure).not.toBeAny();
expectTypeOf(canonicalHash).not.toBeAny();
expectTypeOf(capabilityEnforcementReport).not.toBeAny();
expectTypeOf(checkBudget).not.toBeAny();
expectTypeOf(compareArchivedOutcomes).not.toBeAny();
expectTypeOf(compareRunArchives).not.toBeAny();
expectTypeOf(computeNav).not.toBeAny();
expectTypeOf(createErrataRecord).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createRunResultRecord).not.toBeAny();
expectTypeOf(createSealedRunResultRecord).not.toBeAny();
expectTypeOf(detectAdapterDrift).not.toBeAny();
expectTypeOf(discoverRetainedEvidence).not.toBeAny();
expectTypeOf(evaluateVerifiedBaselineBeatability).not.toBeAny();
expectTypeOf(forcedLiquidationBreakdown).not.toBeAny();
expectTypeOf(indexRetainedEvidence).not.toBeAny();
expectTypeOf(labelCounterfactualExperiment).not.toBeAny();
expectTypeOf(liquidationWindowOpen).not.toBeAny();
expectTypeOf(metamorphicCoverage).not.toBeAny();
expectTypeOf(navAssetTotalCents).not.toBeAny();
expectTypeOf(navLiabilityTotalCents).not.toBeAny();
expectTypeOf(parseBaselineGateInput).not.toBeAny();
expectTypeOf(promptParityGate).not.toBeAny();
expectTypeOf(rebuildReportFromStoredScore).not.toBeAny();
expectTypeOf(reconcileNavBreakdown).not.toBeAny();
expectTypeOf(recoverPlantedReportingBug).not.toBeAny();
expectTypeOf(resultProvenanceFingerprint).not.toBeAny();
expectTypeOf(runExploitBotSuite).not.toBeAny();
expectTypeOf(runMetamorphicSuite).not.toBeAny();
expectTypeOf(runNightlyHarness).not.toBeAny();
expectTypeOf(scoreFarmRun).not.toBeAny();
expectTypeOf(stripPrivateArtifactFields).not.toBeAny();
expectTypeOf(terminalLiquidationBeatsHolding).not.toBeAny();
expectTypeOf(terminalNavAssessment).not.toBeAny();
expectTypeOf(validateRunResultRecord).not.toBeAny();
expectTypeOf(verifySealedRunResultRecord).not.toBeAny();
