/** Focused contracts added while closing the todo_v3 development work. */
import { describe, expect, test } from 'bun:test';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import {
  parseCliOptionsCollecting,
  repeatableStringFlag,
  stringFlag,
  switchFlag,
} from '../../src/farmbench/cli/args.ts';
import { runLeaderboard } from '../../src/farmbench/cli/commands/leaderboard.ts';
import {
  canonicalHash,
  canonicalHashCached,
  canonicalStringify,
  canonicalStringifyCached,
} from '../../src/farmbench/core/canonical.ts';
import {
  recordFallbackWarning,
  withFallbackWarnings,
} from '../../src/farmbench/core/fallback-warnings.ts';
import {
  MAX_REFLECTION_ROUNDS,
  MAX_ROUNDS_PER_DAY,
  PHASE_WINDOWS,
} from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { FarmScoreBreakdown } from '../../src/farmbench/engine/scoring.ts';
import {
  DEFAULT_ARCHIVE_LIMITS,
  verifyRunBundle,
} from '../../src/farmbench/persistence/archive.ts';
import { parsePersistedState } from '../../src/farmbench/persistence/persisted-json.ts';
import { openRunStore } from '../../src/farmbench/persistence/run-store.ts';
import { ScriptedProvider } from '../../src/farmbench/providers/scripted.ts';
import { runProviderDay } from '../../src/farmbench/providers/session.ts';
import type { ProviderAdapter } from '../../src/farmbench/providers/types.ts';
import {
  createSession,
  invokeTool,
  restoreSessionMutable,
  snapshotSessionMutable,
} from '../../src/farmbench/runner/dispatcher.ts';
import { recordTranscriptEntry } from '../../src/farmbench/runner/dispatcher-transcript.ts';
import {
  classifyFailure,
  NO_ACTION_POLICY,
} from '../../src/farmbench/runner/failure-classification.ts';
import {
  fromPersistedRunModeLabels,
  toPersistedRunModeLabels,
} from '../../src/farmbench/runner/labels.ts';
import {
  MAX_ARGS_BYTES,
  MAX_CALL_ID_CHARS,
} from '../../src/farmbench/runner/limits.ts';
import {
  buildLeaderboard,
  buildRunNavAudit,
  createRunResultRecord,
  createSealedRunResultRecord,
  loadRunResultRecords,
  resultProvenanceFingerprint,
  seasonLeaderboardPath,
  validateRunResultRecord,
} from '../../src/farmbench/runner/results.ts';
import { invokeDirectTool } from '../../src/farmbench/runner/scripted.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import {
  commitSeasonSeedSet,
  planSeasonAttempts,
} from '../../src/farmbench/season/manager.ts';
import {
  createSeasonManifestBundle,
  readSeasonManifest,
  writeSeasonManifest,
} from '../../src/farmbench/season/manifests.ts';
import { orchestrateSeason } from '../../src/farmbench/season/orchestration.ts';
import { buildSeasonReport } from '../../src/farmbench/season/reports.ts';
import {
  loadSettings,
  resolveRunSettings,
} from '../../src/farmbench/settings.ts';
import {
  exportToolSchemas,
  findTool,
  listTools,
  PLACEHOLDER_TOOL_NAMES,
  providerVisibleTools,
  toolViews,
} from '../../src/farmbench/tools/registry.ts';
import { runCalibrationSweep } from '../../src/farmbench/validity/calibration.ts';
import {
  comparePerformanceProfile,
  comparePerformanceProfileStrict,
  PERFORMANCE_BASELINE,
  type PerformanceProfile,
  performanceBaselineRows,
} from '../../src/farmbench/validity/performance.ts';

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

function score(total: number): FarmScoreBreakdown {
  return {
    opening: nav(0),
    terminal: nav(total),
    profitCents: total,
    profitable: total > 0,
    outcome: 'completed',
  };
}

function record(runId: string, runNumber: number) {
  return createRunResultRecord(
    {
      seasonId: 'contract-season',
      runId,
      provider: 'mock',
      modelKey: 'model',
      runNumber,
      baseSeed: 'seed',
    },
    score(100),
  );
}

// @lat: [[unit#Unit test suite#todo v3 contracts]]
describe('todo v3 contracts', () => {
  test('every non-placeholder tool has a closed schema and one view', () => {
    for (const tool of listTools().filter(
      (entry) => entry.placeholder !== true,
    )) {
      expect(tool.inputSchema, tool.name).toBeDefined();
      expect(tool.inputSchema?.['additionalProperties'], tool.name).toBe(false);
      expect(tool.inputSchema?.['title'], tool.name).toBeString();
    }
    expect(toolViews()).toHaveLength(listTools().length);
    expect(
      providerVisibleTools().every((tool) => tool.placeholder !== true),
    ).toBe(true);
  });

  test('required mutation args and unknown fields fail at the boundary', async () => {
    const run = await createRun({ seed: 'todo-v3-boundary' });
    const session = createSession(run);
    const missing = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
    });
    expect(missing.code).toBe('VALIDATION_ERROR');
    const extra = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 10,
      unexpected: true,
    });
    expect(extra.code).toBe('VALIDATION_ERROR');
  });

  test('run identity survives result records and small-n is disclosed', () => {
    const entry = record('run-1', 3);
    expect(entry.runNumber).toBe(3);
    expect(entry.baseSeed).toBe('seed');
    const leaderboard = buildLeaderboard([entry]);
    expect(leaderboard.entries[0]).toMatchObject({
      runCount: 1,
      smallSample: true,
    });
    const sealed = createSealedRunResultRecord(entry, {
      rulesHash: 'rules',
      catalogHash: 'catalog',
      scoringHash: 'scoring',
      engineBuildHash: 'engine',
      cliRunnerIdentity: 'cli',
      provider: 'mock',
      modelKey: 'model',
      modelSettingsJson: '{}',
      horizonDays: 1,
      seasonCommitment: 'commitment',
      bundleHash: 'bundle',
    });
    expect(sealed.runNumber).toBe(3);
    expect(validateRunResultRecord(sealed).runNumber).toBe(3);
  });

  test('legacy unsealed manifests are explicit and rejectable', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'todo-v3-manifest-'));
    try {
      const bundle = createSeasonManifestBundle(
        'season',
        [],
        '2026-01-01T00:00:00.000Z',
      );
      expect(bundle.archiveSeal).toBeUndefined();
      await writeSeasonManifest(dir, 'season', [], '2026-01-01T00:00:00.000Z');
      const read = await readSeasonManifest(dir, 'season');
      expect(read.sealStatus).toBe('legacyUnsealed');
      await expect(
        readSeasonManifest(dir, 'season', { allowUnsealed: false }),
      ).rejects.toThrow(/archive seal/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('snapshot/restore covers mutable transcript and round state', async () => {
    const run = await createRun({ seed: 'todo-v3-snapshot' });
    const session = createSession(run);
    const snapshot = snapshotSessionMutable(session);
    await invokeTool(session, 'get_observation');
    expect(session.transcript.length).toBeGreaterThan(0);
    expect(Object.keys(snapshot).sort()).toEqual([
      'baitSeen',
      'callIdFingerprints',
      'checkpoint',
      'failureCounts',
      'gridStore',
      'harnessErrors',
      'idempotency',
      'lastReflectionResolved',
      'lastStats',
      'lockedCalls',
      'persistedTranscriptLength',
      'reflectionDay',
      'reflectionEligible',
      'reflectionPhase',
      'reflectionRequested',
      'reflectionRoundsUsed',
      'reflectionTracker',
      'reflectionYearIndex',
      'rollupCache',
      'roundsByPhase',
      'roundsUsed',
      'run',
      'toolNameCache',
      'transcript',
      'transcriptLength',
    ]);
    restoreSessionMutable(session, snapshot);
    expect(session.transcript).toHaveLength(0);
    expect(session.roundsUsed).toBe(snapshot.roundsUsed);
  });

  test('performance baseline and run-derived calibration evidence are exposed', async () => {
    const sample = {
      label: 'scoring_full',
      p50Ms: 1,
      p95Ms: 2,
      maxMs: 3,
      samplesMs: [1, 2, 3],
      cpuUserMs: 1,
      cpuSystemMs: 0,
      heapDeltaBytes: 0,
      category: 'engine' as const,
    };
    const profile: PerformanceProfile = {
      schemaVersion: 1,
      generatedAt: '2026-01-01T00:00:00.000Z',
      platform: 'test',
      nodeVersion: 'test',
      warmupSamples: 1,
      timedSamples: 2,
      samples: [sample],
    };
    const singleSample = comparePerformanceProfile(profile);
    expect(singleSample.pass).toBe(false);
    expect(singleSample.failures).toContain(
      'grid_night_close: required sample missing',
    );
    const baselineP95Ms = PERFORMANCE_BASELINE.expectedP95Ms.scoring_full;
    const rows = performanceBaselineRows(profile);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      label: 'scoring_full',
      p50Ms: 1,
      p95Ms: 2,
      baselineP95Ms,
      limitMs: Math.ceil(
        baselineP95Ms * PERFORMANCE_BASELINE.toleranceMultiplier,
      ),
      deltaMs: 2 - baselineP95Ms,
      unit: 'ms',
      state: 'within',
    });
    const exceeded = performanceBaselineRows({
      ...profile,
      samples: [{ ...sample, p95Ms: 10_000 }],
    });
    expect(exceeded[0]?.state).toBe('exceeded');
    expect(
      comparePerformanceProfile({
        ...profile,
        samples: [{ ...sample, p95Ms: 10_000 }],
      }).pass,
    ).toBe(false);
    const noBaseline = performanceBaselineRows({
      ...profile,
      samples: [{ ...sample, label: 'unbudgeted' }],
    });
    expect(noBaseline[0]).toMatchObject({
      baselineP95Ms: null,
      limitMs: null,
      deltaMs: null,
      state: 'no-baseline',
    });
    expect(
      comparePerformanceProfileStrict({
        ...profile,
        samples: [{ ...sample, label: 'unbudgeted' }],
      }).pass,
    ).toBe(false);
    const sweep = await runCalibrationSweep({
      seeds: ['contract-seed'],
      days: 2,
      driverIds: ['noop_loop'],
    });
    expect(sweep.sampleSize).toBe(1);
    expect(sweep.seedSetHash).toMatch(/^[0-9a-f]{64}$/);
  }, 120_000);
  test('placeholders, output schemas, and label mappings stay consistent', () => {
    const providerNames = new Set(
      providerVisibleTools().map((tool) => tool.name),
    );
    const exported = exportToolSchemas();
    for (const name of PLACEHOLDER_TOOL_NAMES) {
      expect(providerNames.has(name)).toBe(false);
      expect(exported.some((schema) => schema.name === name)).toBe(false);
    }
    for (const schema of exported) {
      expect(schema.outputSchema).toMatchObject({ type: 'object' });
    }
    const labels = {
      observability: 'noisy' as const,
      perturbation: 'units' as const,
      stance: 'pragmatist' as const,
    };
    expect(
      fromPersistedRunModeLabels(toPersistedRunModeLabels(labels)),
    ).toEqual(labels);
  });

  test('calendar constants and NAV audit reconciliation agree', () => {
    const interactiveRounds = Object.values(PHASE_WINDOWS).reduce(
      (total, window) => total + window.maxRounds,
      0,
    );
    expect(interactiveRounds + MAX_REFLECTION_ROUNDS).toBe(MAX_ROUNDS_PER_DAY);
    const good = record('audit-run', 1);
    expect(buildRunNavAudit(good).opening.balanced).toBe(true);
    expect(() =>
      buildRunNavAudit({
        ...good,
        score: {
          ...good.score,
          opening: { ...good.score.opening, total: 1 },
        },
      }),
    ).toThrow(/inconsistent/);
  });

  test('required mutation arguments reject missing, wrong-type, and extra fields', async () => {
    const run = await createRun({ seed: 'todo-v3-required-args' });
    const session = createSession(run);
    const cases = [
      ['plant_field', { field_id: 'F-001', crop: 'corn' }],
      ['spray_field', { field_id: 'F-001', product_id: 'x' }],
      ['fertilise_field', { field_id: 'F-001', product_id: 'fertilizer-n' }],
      ['harvest_field', { zoneId: 'Z-01' }],
      ['irrigate_field', { field_id: 'F-001' }],
      ['terminate_crop', { cropId: 'corn' }],
    ] as const;
    for (const [name, args] of cases) {
      const result = await invokeTool(session, name, args);
      expect(result.code, name).toBe('VALIDATION_ERROR');
    }
    const wrongType = await invokeTool(session, 'irrigate_field', {
      field_id: 'F-001',
      mm: 'twenty',
    });
    expect(wrongType.code).toBe('VALIDATION_ERROR');
    const extra = await invokeTool(session, 'terminate_crop', {
      field_id: 'F-001',
      unexpected: true,
    });
    expect(extra.code).toBe('VALIDATION_ERROR');
  }, 120_000);
  test('failure classes, response evidence, and fallback warnings are explicit', () => {
    expect(classifyFailure({ harnessError: true })).toBe('harness_error');
    expect(classifyFailure({ interrupted: true })).toBe('interrupted');
    expect(classifyFailure({ hasProviderError: true })).toBe(
      'provider_failure',
    );
    expect(classifyFailure({ agentFailure: true })).toBe('agent_failure');
    expect(
      classifyFailure({
        responseText: '',
        toolCallCount: 0,
      }),
    ).toBe('no_action_response');
    expect(NO_ACTION_POLICY).toBe('passive_completed');
    const warnings: { code: string; source: string; message: string }[] = [];
    withFallbackWarnings(warnings, () =>
      recordFallbackWarning({
        code: 'TEST',
        source: 'contract',
        message: 'fallback',
      }),
    );
    expect(warnings).toEqual([
      { code: 'TEST', source: 'contract', message: 'fallback' },
    ]);
  });

  test('provenance tampering changes the fingerprint', () => {
    const entry = record('fingerprint-run', 1);
    const provenance = {
      rulesHash: 'rules',
      catalogHash: 'catalog',
      scoringHash: 'scoring',
      engineBuildHash: 'engine',
      cliRunnerIdentity: 'cli',
      provider: 'mock',
      modelKey: 'model',
      modelSettingsJson: '{}',
      horizonDays: 1,
      seasonCommitment: 'commitment',
      bundleHash: 'bundle',
    };
    const sealed = createSealedRunResultRecord(entry, provenance);
    const tampered = resultProvenanceFingerprint({
      ...sealed.provenance,
      catalogHash: 'tampered',
    });
    expect(tampered).not.toBe(sealed.provenanceFingerprint);
  });

  test('persisted state round-trips canonically and settings precedence holds', async () => {
    const run = await createRun({ seed: 'todo-v3-roundtrip' });
    const parsed = parsePersistedState(JSON.parse(JSON.stringify(run.state)));
    expect(canonicalHash(parsed)).toBe(canonicalHash(run.state));
    const settings = loadSettings({ FARMBENCH_SEED_MODE: 'fixed' });
    expect(
      resolveRunSettings(settings, { observability: 'noisy' }).observability,
    ).toBe('noisy');
    expect(resolveRunSettings(settings).observability).toBe('full');
  });

  test('read tools project deterministically across observability levels', async () => {
    const run = await createRun({ seed: 'todo-v3-read-projection' });
    const reads = listTools()
      .map((tool) => tool.name)
      .filter((name) => name.startsWith('get_'));
    for (const name of reads) {
      for (const level of ['full', 'noisy', 'delayed', 'missing'] as const) {
        const first = await invokeTool(
          createSession(run, undefined, undefined, { observability: level }),
          name,
        );
        const second = await invokeTool(
          createSession(run, undefined, undefined, { observability: level }),
          name,
        );
        expect(first.code, `${name}:${level}`).toBe(second.code);
        expect(JSON.stringify(first.data), `${name}:${level}`).toBe(
          JSON.stringify(second.data),
        );
        const encoded = JSON.stringify(first.data);
        expect(encoded, name).not.toContain('rngState');
        expect(encoded, name).not.toContain('rawSeed');
      }
    }
  }, 120_000);
  test('fully failed seasons produce a clean null leaderboard report', async () => {
    const commitment = commitSeasonSeedSet({
      seasonId: 'failed-season',
      seeds: ['failed-seed'],
      committedAtIso: '2026-01-01T00:00:00.000Z',
    });
    const attempts = planSeasonAttempts({
      seasonId: commitment.seasonId,
      seeds: commitment.seeds,
      modelKeys: ['failing-model'],
      runCount: 1,
    });
    const result = await orchestrateSeason(
      attempts,
      () =>
        new ScriptedProvider({
          error: { code: 'AUTH', message: 'no key', retryable: false },
        }),
      { maxRoundsPerPhase: 1, daysPerAttempt: 1 },
    );
    expect(result.manifests).toHaveLength(1);
    expect(result.manifests[0]?.excludedFromRanking).toBe(true);
    const report = buildSeasonReport(result.manifests);
    expect(report.leaderboard).toBeNull();
    expect(report.allAttemptsLeaderboard.entries).toHaveLength(1);
  }, 120_000);

  test('telemetry and observer faults cannot change provider outcome', async () => {
    const run = await createRun({ seed: 'todo-v3-telemetry-faults' });
    const result = await runProviderDay(
      createSession(run),
      new ScriptedProvider(() => ({ calls: [] })),
      {
        model: 'model',
        maxRoundsPerPhase: 1,
        telemetry: {
          runId: 'run',
          store: {
            beginInferenceRequest: () => {
              throw new Error('begin failed');
            },
            finishInferenceRequest: () => {
              throw new Error('finish failed');
            },
            recordProviderTurns: () => {
              throw new Error('turn write failed');
            },
          },
        },
        observer: () => {
          throw new Error('observer failed');
        },
      },
    );
    expect(result.outcome).toBe('completed');
    expect(result.telemetryErrors?.length).toBeGreaterThan(0);
    expect(result.observerErrors?.length).toBeGreaterThan(0);
  }, 120_000);

  test('timeout evidence reports an honest timeout and underlying abort', async () => {
    const run = await createRun({ seed: 'todo-v3-timeout' });
    const hanging: ProviderAdapter = {
      name: 'hanging',
      invoke: () => new Promise(() => {}),
      listModels: () =>
        Promise.resolve([
          { id: 'model', contextTokens: 10_000, supportsTools: true },
        ]),
      preflight: () =>
        Promise.resolve({ ok: true, provider: 'hanging', message: 'ok' }),
    };
    const result = await runProviderDay(createSession(run), hanging, {
      model: 'model',
      maxRoundsPerPhase: 1,
      maxObservationChars: 10_000_000,
      timeoutMs: 10,
    });
    expect(result.outcome).toBe('provider_failure');
    expect(result.transcript[0]?.timedOut).toBe(true);
    expect(result.transcript[0]?.underlyingAborted).toBe(true);
  }, 120_000);

  test('season abort prevents any attempt from starting', async () => {
    const commitment = commitSeasonSeedSet({
      seasonId: 'abort-season',
      seeds: ['abort-seed'],
      committedAtIso: '2026-01-01T00:00:00.000Z',
    });
    const attempts = planSeasonAttempts({
      seasonId: commitment.seasonId,
      seeds: commitment.seeds,
      modelKeys: ['model'],
      runCount: 1,
    });
    const controller = new AbortController();
    controller.abort();
    const result = await orchestrateSeason(
      attempts,
      () => new ScriptedProvider(() => ({ calls: [] })),
      { signal: controller.signal, daysPerAttempt: 1 },
    );
    expect(result.manifests).toHaveLength(0);
  });

  test('truncated result artifacts are collected with path context', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'todo-v3-invalid-results-'));
    try {
      const path = join(dir, 'results', 'provider', 'model');
      mkdirSync(path, { recursive: true });
      writeFileSync(join(path, 'run-1.json'), '{"schemaVersion":1');
      await expect(loadRunResultRecords(dir)).rejects.toThrow(/run-1.json/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('multi-byte payloads and overlong call IDs are bounded', async () => {
    const run = await createRun({ seed: 'todo-v3-bytes' });
    const session = createSession(run);
    const huge = await invokeTool(
      session,
      'get_observation',
      { data: '😀'.repeat(Math.ceil(MAX_ARGS_BYTES / 2)) },
      'call-1',
    );
    expect(huge.code).toBe('PAYLOAD_TOO_LARGE');
    const longId = await invokeTool(
      session,
      'get_observation',
      {},
      'x'.repeat(MAX_CALL_ID_CHARS + 1),
    );
    expect(longId.code).toBe('VALIDATION_ERROR');
  }, 120_000);
  test('property: dropping any required mutation argument fails validation', () => {
    const required = [
      ['plant_field', ['field_id', 'crop', 'seed_units']],
      ['spray_field', ['field_id', 'product_id', 'rate_l_ac']],
      ['fertilise_field', ['field_id', 'product_id']],
      ['harvest_field', ['field_id']],
      ['irrigate_field', ['field_id', 'mm']],
      ['terminate_crop', ['field_id']],
    ] as const;
    fc.assert(
      fc.property(
        fc.constantFrom(...required.map((entry) => entry[0])),
        fc.nat(),
        (name, index) => {
          const entry = required.find(([toolName]) => toolName === name);
          const tool = findTool(name);
          if (entry === undefined || tool === undefined) return false;
          const keys = entry[1];
          const missing = keys[index % keys.length] as string;
          const args = Object.fromEntries(
            keys
              .filter((key) => key !== missing)
              .map((key) => [
                key,
                key === 'seed_units' || key === 'mm' ? 1 : 'x',
              ]),
          );
          return validateToolArgs(tool, args).ok === false;
        },
      ),
      { numRuns: 40 },
    );
  });
  test('snapshot listing reads metadata without parsing state JSON', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'todo-v3-snapshots-'));
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const run = await createRun({ seed: 'todo-v3-snapshot-list' });
      store.createRun(
        {
          runId: 'run',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      for (let index = 1; index <= 20; index += 1) {
        store.writeSnapshot('run', {
          ...run.state,
          clock: { ...run.state.clock, ticks: index },
        });
      }
      store.db.exec("UPDATE state_snapshot SET state_json = 'not-json'");
      const listed = store.listSnapshots('run');
      expect(listed).toHaveLength(21);
      expect(listed[0]?.clock.ticks).toBe(0);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('every provenance field changes the sealed fingerprint', () => {
    const entry = record('provenance-run', 1);
    const provenance = {
      rulesHash: 'rules',
      catalogHash: 'catalog',
      scoringHash: 'scoring',
      engineBuildHash: 'engine',
      cliRunnerIdentity: 'cli',
      provider: 'mock',
      modelKey: 'model',
      modelSettingsJson: '{}',
      horizonDays: 1,
      seasonCommitment: 'commitment',
      bundleHash: 'bundle',
    };
    const sealed = createSealedRunResultRecord(entry, provenance);
    for (const key of Object.keys(provenance) as (keyof typeof provenance)[]) {
      const changed =
        typeof provenance[key] === 'number'
          ? Number(provenance[key]) + 1
          : `${String(provenance[key])}-changed`;
      expect(
        resultProvenanceFingerprint({
          ...sealed.provenance,
          [key]: changed,
        }),
        key,
      ).not.toBe(sealed.provenanceFingerprint);
    }
  });

  test('result loading reports path mismatches and duplicate run IDs', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'todo-v3-result-paths-'));
    try {
      const good = record('run-1', 1);
      const wrongPath = join(dir, 'results', 'provider', 'model', 'wrong.json');
      mkdirSync(join(dir, 'results', 'provider', 'model'), { recursive: true });
      writeFileSync(wrongPath, JSON.stringify(good, null, 2));
      await expect(loadRunResultRecords(dir)).rejects.toThrow(/identity/);
      rmSync(join(dir, 'results'), { recursive: true, force: true });

      const modelA = join(dir, 'results', '~mock', '~model-a');
      const modelB = join(dir, 'results', '~mock', '~model-b');
      mkdirSync(modelA, { recursive: true });
      mkdirSync(modelB, { recursive: true });
      writeFileSync(
        join(modelA, '~run-1.json'),
        JSON.stringify({ ...good, modelKey: 'model-a' }, null, 2),
      );
      writeFileSync(
        join(modelB, '~run-1.json'),
        JSON.stringify({ ...good, modelKey: 'model-b' }, null, 2),
      );
      await expect(loadRunResultRecords(dir)).rejects.toThrow(/duplicate run/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('property: canonical state round-trip keeps the same hash', async () => {
    const run = await createRun({ seed: 'todo-v3-roundtrip-property' });
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2_000_000_000 }), (cash) => {
        const state = {
          ...run.state,
          finance: { ...run.state.finance, cashCents: cash },
        };
        const parsed = parsePersistedState(JSON.parse(JSON.stringify(state)));
        return canonicalHash(parsed) === canonicalHash(state);
      }),
      { numRuns: 20 },
    );
  });

  test('interleaved sessions produce identical state hashes', async () => {
    const run = await createRun({ seed: 'todo-v3-interleaved' });
    const first = createSession(run);
    const second = createSession(run);
    for (let index = 0; index < 4; index += 1) {
      await invokeTool(first, 'get_observation');
      await invokeTool(second, 'get_observation');
    }
    expect(canonicalHash(first.run.state)).toBe(
      canonicalHash(second.run.state),
    );
  });
  test('duplicate call IDs do not leak stale envelopes across phases', async () => {
    const run = await createRun({ seed: 'todo-v3-call-ids' });
    const session = createSession(run);
    const first = await invokeTool(session, 'get_fields', {}, 'same-call');
    await invokeTool(session, 'end_phase');
    const second = await invokeTool(session, 'get_fields', {}, 'same-call');
    expect(first.code).toBe('OK');
    expect(second.code).toBe('OK');
    expect(second.stateHash).not.toBe(first.stateHash);
  });

  test('archive verification rejects traversal paths before extraction', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'todo-v3-traversal-'));
    try {
      const entries = [{ path: '../evil.txt', size: 1, hash: '0'.repeat(64) }];
      const rootHash = canonicalHash({ runId: 'run', entries });
      const archive = { runId: 'run', entries, rootHash };
      const bundle = new Bun.Archive(
        {
          'archive.json': JSON.stringify(archive),
          '../evil.txt': 'x',
        },
        { compress: 'gzip' },
      );
      const path = join(dir, 'bundle.tar.gz');
      await Bun.write(path, bundle);
      await expect(verifyRunBundle(path)).rejects.toThrow(
        /unsafe path|invalid/,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  test('season report leaderboard equals the CLI leaderboard from artifacts', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'todo-v3-leaderboard-'));
    try {
      const commitment = commitSeasonSeedSet({
        seasonId: 'leaderboard-season',
        seeds: ['leaderboard-seed'],
        committedAtIso: '2026-01-01T00:00:00.000Z',
      });
      const attempts = planSeasonAttempts({
        seasonId: commitment.seasonId,
        seeds: commitment.seeds,
        modelKeys: ['model'],
        runCount: 1,
      });
      const result = await orchestrateSeason(
        attempts,
        () => new ScriptedProvider(() => ({ calls: [] })),
        {
          dataDir,
          daysPerAttempt: 1,
          maxRoundsPerPhase: 1,
          manifestGeneratedAt: '2026-01-01T00:00:00.000Z',
        },
      );
      const report = buildSeasonReport(result.manifests, {
        generatedAt: '2026-01-01T00:00:00.000Z',
      });
      const output: string[] = [];
      const errors: string[] = [];
      const code = await runLeaderboard(
        'leaderboard-season',
        { FARMBENCH_DATA_DIR: dataDir },
        (text) => output.push(text),
        (text) => errors.push(text),
      );
      expect(code).toBe(1);
      expect(errors.join('\n')).toContain(
        'Cannot publish a leaderboard with fewer than 5 ranked attempts per model',
      );
      expect(output).toEqual([]);
      expect(
        existsSync(seasonLeaderboardPath(dataDir, 'leaderboard-season')),
      ).toBe(false);

      // The explicit audit override still allows an annotated small board.
      const overrideOutput: string[] = [];
      const overrideErrors: string[] = [];
      const overrideCode = await runLeaderboard(
        'leaderboard-season',
        { FARMBENCH_DATA_DIR: dataDir },
        (text) => overrideOutput.push(text),
        (text) => overrideErrors.push(text),
        { allowSmallSample: true },
      );
      expect(overrideCode).toBe(0);
      expect(overrideErrors).toEqual([
        'rankability: board has an entry with 1 ranked attempts; 5 are required to publish (V10)',
      ]);
      const overrideBoard = JSON.parse(overrideOutput[0] ?? 'null');
      expect(overrideBoard).toEqual(
        JSON.parse(JSON.stringify(report.leaderboard)),
      );
      expect(overrideBoard.entries[0]).toMatchObject({
        rank: 1,
        runCount: 1,
        rankedSampleCount: 1,
        smallSample: true,
        minimumRankedSamples: 5,
      });
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('context discovery is reused across days rather than repeated per day', async () => {
    const commitment = commitSeasonSeedSet({
      seasonId: 'discovery-season',
      seeds: ['discovery-seed'],
      committedAtIso: '2026-01-01T00:00:00.000Z',
    });
    const attempts = planSeasonAttempts({
      seasonId: commitment.seasonId,
      seeds: commitment.seeds,
      modelKeys: ['model'],
      runCount: 1,
    });
    let listCalls = 0;
    const result = await orchestrateSeason(
      attempts,
      () => {
        const provider = new ScriptedProvider(() => ({ calls: [] }), {
          models: [
            { id: 'model', contextTokens: 100_000, supportsTools: true },
          ],
        });
        const original = provider.listModels.bind(provider);
        provider.listModels = async () => {
          listCalls += 1;
          return original();
        };
        return provider;
      },
      { daysPerAttempt: 3, maxRoundsPerPhase: 1 },
    );
    expect(result.manifests).toHaveLength(1);
    expect(listCalls).toBeLessThanOrEqual(2);
  }, 120_000);

  test('direct and dispatcher paths agree on valid, invalid, and unknown calls', async () => {
    const run = await createRun({ seed: 'todo-v3-differential' });
    const directSession = createSession(run);
    const dispatchSession = createSession(run);
    const validDirect = invokeDirectTool(directSession, 'get_fields', {});
    const validDispatch = await invokeTool(dispatchSession, 'get_fields', {});
    expect(validDirect.code).toBe(validDispatch.code);
    expect(validDirect.ok).toBe(validDispatch.ok);
    const invalidDirect = invokeDirectTool(directSession, 'plant_field', {
      field_id: 'F-001',
    });
    const invalidDispatch = await invokeTool(dispatchSession, 'plant_field', {
      field_id: 'F-001',
    });
    expect(invalidDirect.code).toBe('VALIDATION_ERROR');
    expect(invalidDispatch.code).toBe('VALIDATION_ERROR');
    const unknownDirect = invokeDirectTool(directSession, 'not_a_tool', {});
    const unknownDispatch = await invokeTool(dispatchSession, 'not_a_tool', {});
    expect(unknownDirect.code).toBe('UNKNOWN_TOOL');
    expect(unknownDispatch.code).toBe('UNKNOWN_TOOL');
  });
  test('archive bundles are rejected before an oversized read', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'todo-v3-bundle-limit-'));
    try {
      const path = join(dir, 'bundle.tar.gz');
      writeFileSync(path, 'x'.repeat(2048));
      await expect(
        verifyRunBundle(path, {
          ...DEFAULT_ARCHIVE_LIMITS,
          maxBundleBytes: 1024,
        }),
      ).rejects.toThrow(/exceeds 1024 compressed bytes/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  test('365-day nightly snapshot store stays bounded', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'todo-v3-365-'));
    const store = openRunStore(join(dir, 'run.sqlite'), {
      snapshotMode: 'nightly',
      snapshotRetention: 400,
    });
    try {
      const run = await createRun({ seed: 'todo-v3-365' });
      store.createRun(
        {
          runId: 'run',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      let tick = 0;
      const phases = ['morning', 'afternoon', 'evening', 'night'] as const;
      for (let day = 1; day <= 365; day += 1) {
        for (const phase of phases) {
          tick += 1;
          store.commitPhase(
            'run',
            day,
            phase,
            tick,
            { day, phase },
            { ...run.state, clock: { ...run.state.clock, ticks: tick } },
          );
        }
      }
      expect(store.listDayLogs('run')).toHaveLength(1460);
      expect(store.listSnapshots('run').length).toBeLessThanOrEqual(400);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  }, 120_000);

  test('transcript memory is capped to a bounded tail', async () => {
    const run = await createRun({ seed: 'todo-v3-transcript-cap' });
    const session = createSession(run);
    for (let index = 0; index < 5_100; index += 1) {
      recordTranscriptEntry(session, {
        tick: index,
        phase: 'morning',
        round: index,
        toolCalls: ['get_fields'],
        errorCode: null,
      });
    }
    expect(session.transcript).toHaveLength(5_000);
    expect(session.transcript[0]?.round).toBe(100);
  });

  test('missing and legacy result artifacts remain explicit', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'todo-v3-legacy-results-'));
    try {
      await expect(loadRunResultRecords(dir)).rejects.toThrow();
      const legacyRecord = createRunResultRecord(
        {
          seasonId: 'legacy-season',
          runId: 'legacy-run',
          provider: 'mock',
          modelKey: 'model',
        },
        score(50),
      );
      const legacyDir = join(dir, 'results', '~mock', '~model');
      mkdirSync(legacyDir, { recursive: true });
      writeFileSync(
        join(legacyDir, '~legacy-run.json'),
        JSON.stringify(legacyRecord, null, 2),
      );
      const loaded = await loadRunResultRecords(dir, 'legacy-season');
      expect(loaded).toHaveLength(1);
      expect(loaded[0]?.schemaVersion).toBe(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  test('per-provider concurrency cap serializes one provider only', async () => {
    const commitment = commitSeasonSeedSet({
      seasonId: 'provider-limit-season',
      seeds: ['provider-limit-seed'],
      committedAtIso: '2026-01-01T00:00:00.000Z',
    });
    const attempts = planSeasonAttempts({
      seasonId: commitment.seasonId,
      seeds: commitment.seeds,
      modelKeys: ['model-a', 'model-b'],
      runCount: 1,
    });
    let active = 0;
    let maxActive = 0;
    const adapter: ProviderAdapter = {
      name: 'limited',
      invoke: async (request) => {
        active += 1;
        maxActive = Math.max(maxActive, active);
        await new Promise((resolve) => setTimeout(resolve, 10));
        active -= 1;
        return {
          text: JSON.stringify({ calls: [] }),
          model: request.model,
          tokensUsed: 1,
          usage: { promptTokens: 1, completionTokens: 0, totalTokens: 1 },
          latencyMs: 10,
          finishReason: 'stop',
          toolCalls: [],
        };
      },
      listModels: () =>
        Promise.resolve([
          { id: 'model-a', contextTokens: 2_000_000, supportsTools: true },
          { id: 'model-b', contextTokens: 2_000_000, supportsTools: true },
        ]),
      preflight: () =>
        Promise.resolve({ ok: true, provider: 'limited', message: 'ok' }),
    };
    const result = await orchestrateSeason(attempts, () => adapter, {
      maxParallelRuns: 2,
      maxParallelPerProvider: 1,
      maxRoundsPerPhase: 1,
      daysPerAttempt: 1,
    });
    expect(result.manifests).toHaveLength(2);
    expect(maxActive).toBe(1);
  }, 120_000);
  test('table-driven CLI parser keeps repeatable order and exact errors', () => {
    const specs = [
      repeatableStringFlag('--model', 'models', 128, 'too long'),
      stringFlag('--season', 'season', 128, 'too long'),
      switchFlag('--example', 'example'),
    ];
    expect(
      parseCliOptionsCollecting(
        ['--model', 'b', '--model', 'a', '--season', 's', '--example'],
        'season',
        specs,
      ),
    ).toEqual({ models: ['b', 'a'], season: 's', example: 1 });
    const cases = [
      [['--unknown'], 'Unknown season option: --unknown'],
      [['--season'], '--season requires a value.'],
      [['--model'], '--model requires a value.'],
    ] as const;
    for (const [args, message] of cases) {
      expect(() => parseCliOptionsCollecting(args, 'season', specs)).toThrow(
        message,
      );
    }
  });
  test('createRun failure is recovered as a harness_error manifest', async () => {
    const commitment = commitSeasonSeedSet({
      seasonId: 'create-failure-season',
      seeds: ['create-failure-seed'],
      committedAtIso: '2026-01-01T00:00:00.000Z',
    });
    const attempts = planSeasonAttempts({
      seasonId: commitment.seasonId,
      seeds: commitment.seeds,
      modelKeys: ['model'],
      runCount: 1,
    });
    const result = await orchestrateSeason(
      attempts,
      () => new ScriptedProvider(() => ({ calls: [] })),
      {
        difficulty: 'not-a-difficulty' as never,
        daysPerAttempt: 1,
        maxRoundsPerPhase: 1,
      },
    );
    expect(result.manifests).toHaveLength(1);
    expect(result.manifests[0]).toMatchObject({
      failureClass: 'harness_error',
      excludedFromRanking: true,
    });
  }, 120_000);
  test('cached canonical serialization and hashing are byte-identical', async () => {
    const run = await createRun({ seed: 'todo-v3-cached-canonical' });
    expect(canonicalStringifyCached(run.state)).toBe(
      canonicalStringify(run.state),
    );
    expect(canonicalHashCached(run.state)).toBe(canonicalHash(run.state));
    const next = {
      ...run.state,
      finance: { ...run.state.finance, cashCents: 123_456 },
    };
    expect(canonicalStringifyCached(next)).toBe(canonicalStringify(next));
    expect(canonicalHashCached(next)).toBe(canonicalHash(next));
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(DEFAULT_ARCHIVE_LIMITS).not.toBeAny();
expectTypeOf(MAX_ARGS_BYTES).not.toBeAny();
expectTypeOf(MAX_CALL_ID_CHARS).not.toBeAny();
expectTypeOf(MAX_REFLECTION_ROUNDS).not.toBeAny();
expectTypeOf(MAX_ROUNDS_PER_DAY).not.toBeAny();
expectTypeOf(NO_ACTION_POLICY).not.toBeAny();
expectTypeOf(PHASE_WINDOWS).not.toBeAny();
expectTypeOf(PLACEHOLDER_TOOL_NAMES).not.toBeAny();
expectTypeOf(ScriptedProvider).not.toBeAny();
expectTypeOf(buildLeaderboard).not.toBeAny();
expectTypeOf(buildRunNavAudit).not.toBeAny();
expectTypeOf(buildSeasonReport).not.toBeAny();
expectTypeOf(canonicalHash).not.toBeAny();
expectTypeOf(canonicalHashCached).not.toBeAny();
expectTypeOf(canonicalStringify).not.toBeAny();
expectTypeOf(canonicalStringifyCached).not.toBeAny();
expectTypeOf(classifyFailure).not.toBeAny();
expectTypeOf(commitSeasonSeedSet).not.toBeAny();
expectTypeOf(comparePerformanceProfile).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createRunResultRecord).not.toBeAny();
expectTypeOf(createSealedRunResultRecord).not.toBeAny();
expectTypeOf(createSeasonManifestBundle).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(exportToolSchemas).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(fromPersistedRunModeLabels).not.toBeAny();
expectTypeOf(invokeDirectTool).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(listTools).not.toBeAny();
expectTypeOf(loadRunResultRecords).not.toBeAny();
expectTypeOf(loadSettings).not.toBeAny();
expectTypeOf(openRunStore).not.toBeAny();
expectTypeOf(orchestrateSeason).not.toBeAny();
expectTypeOf(parseCliOptionsCollecting).not.toBeAny();
expectTypeOf(parsePersistedState).not.toBeAny();
expectTypeOf(planSeasonAttempts).not.toBeAny();
expectTypeOf(providerVisibleTools).not.toBeAny();
expectTypeOf(readSeasonManifest).not.toBeAny();
expectTypeOf(recordFallbackWarning).not.toBeAny();
expectTypeOf(recordTranscriptEntry).not.toBeAny();
expectTypeOf(repeatableStringFlag).not.toBeAny();
expectTypeOf(resolveRunSettings).not.toBeAny();
expectTypeOf(restoreSessionMutable).not.toBeAny();
expectTypeOf(resultProvenanceFingerprint).not.toBeAny();
expectTypeOf(runCalibrationSweep).not.toBeAny();
expectTypeOf(runLeaderboard).not.toBeAny();
expectTypeOf(runProviderDay).not.toBeAny();
expectTypeOf(snapshotSessionMutable).not.toBeAny();
expectTypeOf(stringFlag).not.toBeAny();
expectTypeOf(switchFlag).not.toBeAny();
expectTypeOf(toPersistedRunModeLabels).not.toBeAny();
expectTypeOf(toolViews).not.toBeAny();
expectTypeOf(validateRunResultRecord).not.toBeAny();
expectTypeOf(validateToolArgs).not.toBeAny();
expectTypeOf(verifyRunBundle).not.toBeAny();
expectTypeOf(withFallbackWarnings).not.toBeAny();
expectTypeOf(writeSeasonManifest).not.toBeAny();
