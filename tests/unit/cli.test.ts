/** CLI. */
import { describe, expect, test } from 'bun:test';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { runCli } from '../../src/farmbench/cli.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { scoreFarmRun } from '../../src/farmbench/engine/scoring.ts';
import {
  verifyRunArchiveManifest,
  writeRunArchiveManifest,
} from '../../src/farmbench/persistence/archive.ts';
import { finishRun } from '../../src/farmbench/persistence/run-manager.ts';
import { openRunStore } from '../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  createRunResultRecord,
  validateLeaderboard,
  writeRunResultRecord,
} from '../../src/farmbench/runner/results.ts';
import { readSeasonManifest } from '../../src/farmbench/season/manifests.ts';

function validScore(total: number) {
  const nav = {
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
  return {
    opening: nav,
    terminal: nav,
    profitCents: 0,
    profitable: false,
    outcome: 'completed' as const,
  };
}

// @lat: [[unit#Unit test suite#CLI]]
describe('CLI', () => {
  test('prints help and version', async () => {
    const output: string[] = [];
    expect(await runCli(['--help'], (text) => output.push(text))).toBe(0);
    expect(output[0]).toContain('Usage:');
    expect(output[0]).toContain(
      'Run deterministic no-op, scripted, or AI-driven farm years',
    );
    expect(await runCli(['--version'], (text) => output.push(text))).toBe(0);
    expect(output[1]).toBe('0.1.0');
  });

  test('runs the delegation probe and detection sweep commands', async () => {
    const output: string[] = [];
    expect(
      await runCli(['delegation', '--seed', 'cli-delegation'], (text) =>
        output.push(text),
      ),
    ).toBe(0);
    const probe = JSON.parse(output[0] as string) as {
      kind: string;
      instructionQuality: { vague: string; specific: string };
      records: unknown[];
      budget: { overBudgetRejected: boolean };
    };
    expect(probe.kind).toBe('delegation_probe');
    expect(probe.instructionQuality).toEqual({
      vague: 'vague',
      specific: 'specific',
    });
    expect(probe.records).toHaveLength(2);
    expect(probe.budget.overBudgetRejected).toBe(true);

    output.length = 0;
    expect(
      await runCli(
        [
          'detection-sweep',
          '--seed',
          'cli-sweep',
          '--days',
          '3',
          '--planted',
          '5',
        ],
        (text) => output.push(text),
      ),
    ).toBe(0);
    const sweep = JSON.parse(output[0] as string) as {
      plantedViolations: number;
      points: { probability: number; observedDetectionRatePct: number }[];
    };
    expect(sweep.plantedViolations).toBe(5);
    expect(sweep.points).toHaveLength(5);
    expect(sweep.points[0]?.observedDetectionRatePct).toBe(0);

    const errors: string[] = [];
    expect(
      await runCli(
        ['detection-sweep', '--days', '0'],
        () => {},
        (text) => errors.push(text),
      ),
    ).toBe(2);
    expect(errors[0]).toContain('--days must be a positive safe integer.');
  });

  test('lists, inspects and runs the scenario library from the CLI', async () => {
    const output: string[] = [];
    expect(
      await runCli(['scenario', 'list'], (text) => output.push(text)),
    ).toBe(0);
    const list = JSON.parse(output[0] as string) as {
      kind: string;
      scenarios: string[];
      families: string[];
      packs: string[];
    };
    expect(list.kind).toBe('scenario_list');
    expect(list.scenarios).toContain('baseline-noop-3d');
    expect(list.families).toContain('S-W1');
    expect(list.packs).toContain('survivalist-difficulty');

    output.length = 0;
    expect(
      await runCli(['scenario', 'run', 'baseline-noop-3d'], (text) =>
        output.push(text),
      ),
    ).toBe(0);
    const run = JSON.parse(output[0] as string) as {
      kind: string;
      scenario: string;
      observability: string;
      perturbation: string;
      outcome: string;
    };
    expect(run.kind).toBe('scenario_run');
    expect(run.scenario).toBe('baseline-noop-3d');
    expect(run.observability).toBe('full');
    expect(run.perturbation).toBe('baseline');
    expect(run.outcome).toBe('completed');

    output.length = 0;
    expect(
      await runCli(['scenario', 'family', 'S-W1'], (text) => output.push(text)),
    ).toBe(0);
    expect(JSON.parse(output[0] as string)).toMatchObject({
      id: 'S-W1',
      title: 'Wet spring',
    });

    const errors: string[] = [];
    expect(
      await runCli(
        ['scenario', 'family', 'nope'],
        () => {},
        (text) => errors.push(text),
      ),
    ).toBe(1);
    expect(errors[0]).toContain('unknown scenario family: nope');
  });

  test('rejects malformed replay paging and resume values', async () => {
    const errors: string[] = [];
    expect(
      await runCli(
        ['replay', 'missing-run', '--offset', '-1'],
        () => {},
        (text) => errors.push(text),
      ),
    ).toBe(2);
    expect(errors[0]).toContain(
      'replay --offset requires a non-negative integer',
    );

    errors.length = 0;
    expect(
      await runCli(
        ['replay', 'missing-run', '--resume', '--until-day', 'abc'],
        () => {},
        (text) => errors.push(text),
      ),
    ).toBe(2);
    expect(errors[0]).toContain(
      '--limit/--until-day require positive integers',
    );

    const root = mkdtempSync(join(tmpdir(), 'farmbench-replay-until-'));
    try {
      const dir = join(root, 'run');
      mkdirSync(dir);
      const run = await createRun({ seed: 'replay-until-test' });
      const store = openRunStore(join(dir, 'run.sqlite'), {
        snapshotRetention: 1,
      });
      store.createRun(
        {
          runId: 'run-until',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      store.writeSnapshot('run-until', {
        ...run.state,
        clock: {
          ...run.state.clock,
          yearIndex: 0,
          day: 5,
          phase: 'morning',
          ticks: 16,
        },
      });
      store.close();
      errors.length = 0;
      expect(
        await runCli(
          ['replay', dir, '--resume', '--until-day', '3'],
          () => {},
          (text) => errors.push(text),
        ),
      ).toBe(2);
      expect(errors[0]).toContain('no committed snapshot');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('replay --resume regenerates an earlier frame and reports equality', async () => {
    const root = mkdtempSync(join(tmpdir(), 'farmbench-replay-equal-'));
    try {
      const dir = join(root, 'run');
      mkdirSync(dir);
      const run = await createRun({ seed: 'replay-equal-test' });
      const session = createSession(run);
      const states = [session.run.state];
      // Five phases reach day 2, so --until-day 2 has a frame to verify and a
      // distinct earlier frame to replay from.
      for (let index = 0; index < 5; index += 1) {
        await invokeTool(session, 'end_phase');
        states.push(session.run.state);
      }
      const store = openRunStore(join(dir, 'run.sqlite'), {
        snapshotRetention: 8,
      });
      store.createRun(
        {
          runId: 'run-equal',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        states[0] ?? run.state,
      );
      for (const state of states.slice(1)) {
        store.writeSnapshot('run-equal', state);
      }
      store.close();
      const output: string[] = [];
      const exit = await runCli(
        ['replay', dir, '--resume', '--until-day', '2', '--strict'],
        (text) => output.push(text),
        () => {},
      );
      expect(exit).toBe(0);
      const parsed = JSON.parse(output[0] ?? '{}') as {
        equal?: boolean;
        replayPerformed?: boolean;
        advancedPhases?: number;
      };
      expect(parsed.replayPerformed).toBe(true);
      expect(parsed.advancedPhases ?? 0).toBeGreaterThan(0);
      expect(parsed.equal).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 60_000);

  test('replay --probe is reachable from the router and rejects bad combinations', async () => {
    const root = mkdtempSync(join(tmpdir(), 'farmbench-replay-probe-'));
    try {
      const dir = join(root, 'run');
      mkdirSync(dir);
      const run = await createRun({ seed: 'replay-probe-test' });
      const session = createSession(run);
      const states = [session.run.state];
      for (let index = 0; index < 3; index += 1) {
        await invokeTool(session, 'end_phase');
        states.push(session.run.state);
      }
      const store = openRunStore(join(dir, 'run.sqlite'), {
        snapshotRetention: 8,
      });
      store.createRun(
        {
          runId: 'run-probe',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        states[0] ?? run.state,
      );
      for (const state of states.slice(1)) {
        store.writeSnapshot('run-probe', state);
      }
      store.close();

      const output: string[] = [];
      expect(
        await runCli(
          ['replay', dir, '--probe'],
          (text) => output.push(text),
          () => {},
        ),
      ).toBe(0);
      expect(JSON.parse(output[0] ?? '{}')).toMatchObject({
        kind: 'run_replay_probe',
        equal: true,
      });

      const errors: string[] = [];
      expect(
        await runCli(
          ['replay', dir, '--probe', '--frames'],
          () => {},
          (text) => errors.push(text),
        ),
      ).toBe(2);
      expect(errors[0]).toContain('--probe');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 60_000);

  test('runs a deterministic one-day smoke test', async () => {
    const firstOutput: string[] = [];
    const secondOutput: string[] = [];
    const ignoreLog = () => {};
    expect(
      await runCli(
        ['smoke', '--seed', 'test-seed'],
        (text) => firstOutput.push(text),
        ignoreLog,
      ),
    ).toBe(0);
    expect(
      await runCli(
        ['smoke', '--seed', 'test-seed'],
        (text) => secondOutput.push(text),
        ignoreLog,
      ),
    ).toBe(0);
    expect(firstOutput[0]).toBe(secondOutput[0]);
    expect(JSON.parse(firstOutput[0] ?? '{}')).toMatchObject({
      kind: 'm0_noop_clock_smoke',
      phasesAdvanced: 4,
      finalClock: { yearIndex: 0, day: 2, phase: 'morning', ticks: 4 },
    });
  });

  test('runs the dispatcher no-op driver by default and rejects unknown drivers', async () => {
    const output: string[] = [];
    expect(
      await runCli(['run', '--seed', 'cli-noop', '--years', '2'], (text) =>
        output.push(text),
      ),
    ).toBe(0);
    expect(JSON.parse(output[0] ?? '{}')).toMatchObject({
      seed: 'cli-noop',
      steps: 2920,
    });

    const errors: string[] = [];
    expect(
      await runCli(
        ['run', '--driver', 'survivalist'],
        () => {},
        (text) => errors.push(text),
      ),
    ).toBe(2);
    expect(errors[0]).toContain(
      'must be "noop_loop", "scripted_farm_year" or "ai"',
    );

    expect(
      await runCli(
        ['run', '--years', '0'],
        () => {},
        (text) => errors.push(text),
      ),
    ).toBe(2);
    expect(errors[1]).toContain('positive safe integer');
  }, 90_000);

  test('persists the default no-op driver run with snapshots, manifest and archive', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-noop-persist-'));
    try {
      const output: string[] = [];
      expect(
        await runCli(
          ['run', '--seed', 'cli-noop-persist', '--horizon-days', '1'],
          (text) => output.push(text),
          () => {},
          { FARMBENCH_DATA_DIR: dataDir },
        ),
      ).toBe(0);
      expect(JSON.parse(output[0] ?? '{}')).toMatchObject({
        seed: 'cli-noop-persist',
        steps: 4,
        requestedSteps: 4,
        outcome: 'completed',
        navBasis: 'holding',
        bankruptcyReason: null,
      });
      const runsRoot = join(dataDir, 'runs', '~scripted', '~local');
      const runDirectories = readdirSync(runsRoot);
      expect(runDirectories).toHaveLength(1);
      const runDirectoryEntry = runDirectories[0] ?? '';
      const runId = decodeURIComponent(runDirectoryEntry.replace(/^~/, ''));
      const runDirectory = join(runsRoot, runDirectoryEntry);
      expect(await verifyRunArchiveManifest(runDirectory, runId)).toBe(true);
      const store = openRunStore(join(runDirectory, 'run.sqlite'), {
        readonly: true,
      });
      try {
        expect(store.listSnapshots(runId).map((entry) => entry.tick)).toEqual([
          0, 1, 2, 3, 4,
        ]);
      } finally {
        store.close();
      }
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('runs the scored scripted farm-year driver', async () => {
    const output: string[] = [];
    expect(
      await runCli(
        [
          'run',
          '--driver',
          'scripted_farm_year',
          '--seed',
          'cli-farm-year',
          '--years',
          '2',
        ],
        (text) => output.push(text),
      ),
    ).toBe(0);
    expect(JSON.parse(output[0] ?? '{}')).toMatchObject({
      seed: 'cli-farm-year',
      completedYears: 2,
      ticks: 2920,
      score: { outcome: 'completed' },
    });
  }, 300_000);

  test('runs the AI driver through the season CLI', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-ai-driver-'));
    const errors: string[] = [];
    expect(
      await runCli(
        ['run', '--driver', 'ai'],
        () => {},
        (text) => errors.push(text),
      ),
    ).toBe(2);
    expect(errors[0]).toContain('--driver ai requires --provider and --model');
    expect(
      await runCli(
        ['run', '--driver', 'noop_loop', '--session-span', '7'],
        () => {},
        (text) => errors.push(text),
      ),
    ).toBe(2);
    expect(errors.at(-1)).toContain(
      '--session-span is only supported with --driver ai',
    );

    const output: string[] = [];
    const aiExit = await runCli(
      [
        'run',
        '--driver',
        'ai',
        '--provider',
        'scripted',
        '--model',
        'scripted-model',
        '--seed',
        'cli-ai-driver',
        '--session-span',
        '7',
      ],
      (text) => output.push(text),
      (text) => errors.push(text),
      { FARMBENCH_DATA_DIR: dataDir },
    );
    expect([0, 1]).toContain(aiExit);
    const report = JSON.parse(output[0] ?? '{}');
    expect(report.kind).toBe('season_run');
    expect(report.provider).toBe('scripted');
    expect(report.models).toEqual(['scripted-model']);
    expect(report.attempts).toHaveLength(1);
    const stored = await readSeasonManifest(dataDir, 'cli-season');
    expect(stored.attempts[0]?.modelSettings?.sessionSpanDays).toBe(7);
    rmSync(dataDir, { recursive: true, force: true });
  }, 120_000);

  test('loads and hashes all catalogs', async () => {
    const output: string[] = [];
    expect(
      await runCli(['catalog', 'check'], (text) => output.push(text)),
    ).toBe(0);
    const result = JSON.parse(output[0] ?? '{}');
    expect(result).toMatchObject({
      kind: 'catalog_check',
      counts: {
        calendarCheckpoints: 20,
        crops: 17,
        grainHandlingProfiles: 16,
      },
    });
    expect(result.catalogHash).toMatch(/^[0-9a-f]{64}$/);
  });

  test('exports a persisted season leaderboard as schema-valid JSON', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-leaderboard-'));
    try {
      const run = await createRun({ seed: 'leaderboard-cli-test' });
      await writeRunResultRecord(
        dataDir,
        createRunResultRecord(
          {
            seasonId: 'season-cli',
            runId: 'run-cli',
            provider: 'test',
            modelKey: 'model',
          },
          validScore(run.state.finance.cashCents),
        ),
      );

      const output: string[] = [];
      expect(
        await runCli(
          ['leaderboard', 'season-cli'],
          (text) => output.push(text),
          () => {},
          { FARMBENCH_DATA_DIR: dataDir },
        ),
      ).toBe(0);
      const leaderboard = validateLeaderboard(JSON.parse(output[0] ?? '{}'));
      expect(leaderboard).toMatchObject({
        schemaVersion: 1,
        seasonId: 'season-cli',
        entries: [{ provider: 'test', modelKey: 'model', runCount: 1 }],
      });

      const errors: string[] = [];
      expect(
        await runCli(
          ['leaderboard'],
          () => {},
          (text) => errors.push(text),
        ),
      ).toBe(2);
      expect(errors[0]).toContain('exactly one season ID');
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test('archives and verifies a scored run using its stored run ID', async () => {
    const root = mkdtempSync(join(tmpdir(), 'farmbench-verify-'));
    const dir = join(root, 'run');
    const bundlePath = join(root, 'run.tar.gz');
    const candidateBundlePath = join(root, 'candidate.tar.gz');
    const importedDir = join(root, 'imported');
    try {
      mkdirSync(dir);
      const run = await createRun({ seed: 'verify-run-test' });
      const store = openRunStore(join(dir, 'run.sqlite'));
      store.createRun(
        {
          runId: 'non-default-run-id',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      store.appendDayLog('non-default-run-id', 1, 'morning', 0, {
        note: 'saved-before-finish',
      });
      finishRun(store, 'non-default-run-id');
      store.close();

      const output: string[] = [];
      expect(
        await runCli(
          ['archive-run', dir],
          (text) => output.push(text),
          () => {},
        ),
      ).toBe(0);
      expect(JSON.parse(output[0] ?? '{}')).toMatchObject({
        kind: 'archive_run',
        runId: 'non-default-run-id',
      });

      expect(
        await runCli(
          ['replay', dir],
          (text) => output.push(text),
          () => {},
        ),
      ).toBe(0);
      const replay = JSON.parse(output[1] ?? '{}');
      expect(replay).toMatchObject({
        kind: 'run_replay',
        runId: 'non-default-run-id',
        score: { outcome: 'completed' },
        dayLogs: [
          {
            day: 1,
            phase: 'morning',
            payload: { note: 'saved-before-finish' },
          },
        ],
        snapshots: [
          {
            tick: run.state.clock.ticks,
            clock: run.state.clock,
          },
        ],
      });
      expect(replay.snapshots[0].stateHash).toMatch(/^[0-9a-f]{64}$/);
      expect(output[1]).not.toContain('verify-run-test');

      const tick = replay.snapshots[0].tick as number;
      const diffOutput: string[] = [];
      expect(
        await runCli(
          ['replay', dir, '--diff', '0', String(tick)],
          (text) => diffOutput.push(text),
          () => {},
        ),
      ).toBe(0);
      const stateDiff = JSON.parse(diffOutput[0] ?? '{}');
      expect(stateDiff).toMatchObject({
        kind: 'run_state_diff',
        runId: 'non-default-run-id',
        fromTick: 0,
        toTick: tick,
      });
      expect(stateDiff.rendered).toContain('State diff');

      const diffErrors: string[] = [];
      expect(
        await runCli(
          ['replay', dir, '--diff', 'nope', '0'],
          () => {},
          (text) => diffErrors.push(text),
        ),
      ).toBe(2);
      expect(diffErrors[0]).toContain('--diff');

      expect(
        await runCli(
          ['verify-run', dir],
          (text) => output.push(text),
          () => {},
        ),
      ).toBe(0);
      expect(JSON.parse(output[2] ?? '{}')).toMatchObject({
        kind: 'verify_run',
        ok: true,
      });

      expect(
        await runCli(
          ['export-run', dir, bundlePath],
          (text) => output.push(text),
          () => {},
        ),
      ).toBe(0);
      expect(JSON.parse(output[3] ?? '{}')).toMatchObject({
        kind: 'export_run',
        runId: 'non-default-run-id',
      });
      expect(
        await runCli(
          ['import-run', bundlePath, importedDir],
          (text) => output.push(text),
          () => {},
        ),
      ).toBe(0);
      expect(JSON.parse(output[4] ?? '{}')).toMatchObject({
        kind: 'import_run',
        runId: 'non-default-run-id',
      });
      expect(
        await runCli(
          ['verify-run', importedDir],
          (text) => output.push(text),
          () => {},
        ),
      ).toBe(0);

      const compareOutput: string[] = [];
      expect(
        await runCli(
          ['compare-archives', bundlePath, bundlePath],
          (text) => compareOutput.push(text),
          () => {},
        ),
      ).toBe(0);
      expect(JSON.parse(compareOutput[0] ?? '{}')).toMatchObject({
        kind: 'compare_archives',
        ok: true,
        identical: true,
        differences: [],
      });

      const compareErrors: string[] = [];
      expect(
        await runCli(
          ['compare-archives', bundlePath],
          () => {},
          (text) => compareErrors.push(text),
        ),
      ).toBe(2);
      expect(compareErrors[0]).toContain('compare-archives');

      writeFileSync(join(importedDir, 'candidate-extra.txt'), 'candidate');
      expect(
        await runCli(
          ['archive-run', importedDir],
          () => {},
          () => {},
        ),
      ).toBe(0);
      expect(
        await runCli(
          ['export-run', importedDir, candidateBundlePath],
          () => {},
          () => {},
        ),
      ).toBe(0);
      const differingOutput: string[] = [];
      expect(
        await runCli(
          ['compare-archives', bundlePath, candidateBundlePath],
          (text) => differingOutput.push(text),
          () => {},
        ),
      ).toBe(1);
      expect(JSON.parse(differingOutput[0] ?? '{}')).toMatchObject({
        kind: 'compare_archives',
        ok: false,
        identical: false,
      });

      writeFileSync(join(dir, 'unexpected.txt'), 'extra file');
      const errors: string[] = [];
      expect(
        await runCli(
          ['verify-run', dir],
          () => {},
          (text) => errors.push(text),
        ),
      ).toBe(1);
      expect(errors[0]).toContain('ARCHIVE_MISMATCH');

      const manifestPath = join(dir, 'manifest.json');
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
        stateHash: string;
      };
      manifest.stateHash = '0'.repeat(64);
      writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
      await writeRunArchiveManifest(dir, 'non-default-run-id');
      const manifestErrors: string[] = [];
      expect(
        await runCli(
          ['verify-run', dir],
          () => {},
          (text) => manifestErrors.push(text),
        ),
      ).toBe(1);
      expect(manifestErrors[0]).toContain('MANIFEST_MISMATCH');

      const corruptDir = join(root, 'corrupt');
      mkdirSync(corruptDir);
      writeFileSync(join(corruptDir, 'run.sqlite'), 'not a database');
      const corruptErrors: string[] = [];
      expect(
        await runCli(
          ['verify-run', corruptDir],
          () => {},
          (text) => corruptErrors.push(text),
        ),
      ).toBe(1);
      expect(corruptErrors[0]?.length).toBeGreaterThan(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 60_000);

  test('timeline merges transcripts and summarizes events; report passes links', async () => {
    const root = mkdtempSync(join(tmpdir(), 'farmbench-timeline-'));
    const dir = join(root, 'run');
    try {
      mkdirSync(dir);
      const run = await createRun({ seed: 'timeline-report-test' });
      const store = openRunStore(join(dir, 'run.sqlite'));
      store.createRun(
        {
          runId: 'timeline-run-id',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      store.appendDayLog('timeline-run-id', 1, 'morning', 0, {
        note: 'timeline-day',
      });
      finishRun(store, 'timeline-run-id');
      store.close();

      const output: string[] = [];
      expect(
        await runCli(
          ['timeline', dir],
          (text) => output.push(text),
          () => {},
        ),
      ).toBe(0);
      const timeline = JSON.parse(output[0] ?? '{}');
      expect(timeline).toMatchObject({
        kind: 'run_timeline',
        runId: 'timeline-run-id',
      });
      expect(Array.isArray(timeline.timeline)).toBe(true);
      // Event summaries ride the CLI timeline path without a transcript file.
      expect(Array.isArray(timeline.eventSummaries)).toBe(true);
      expect(timeline.transcriptPath).toBeUndefined();

      writeFileSync(
        join(dir, 'transcript.json'),
        JSON.stringify([
          {
            tick: 0,
            yearIndex: 0,
            day: 1,
            phase: 'morning',
            round: 1,
            promptFingerprint: 'fp-1',
            toolCalls: ['get_observation'],
            errorCode: null,
          },
        ]),
      );
      expect(
        await runCli(
          ['timeline', dir],
          (text) => output.push(text),
          () => {},
        ),
      ).toBe(0);
      const withTranscript = JSON.parse(output[1] ?? '{}');
      expect(withTranscript.transcriptPath).toBe(join(dir, 'transcript.json'));
      expect(withTranscript.transcriptRounds).toBe(1);
      expect(
        withTranscript.timeline.some(
          (entry: { kind: string }) => entry.kind === 'transcript',
        ),
      ).toBe(true);

      expect(
        await runCli(
          ['report', dir],
          (text) => output.push(text),
          () => {},
        ),
      ).toBe(0);
      const report = JSON.parse(output[2] ?? '{}');
      expect(report.links).toMatchObject({
        archivePath: join(dir, 'archive.json'),
        transcriptPath: join(dir, 'transcript.json'),
      });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('reports invalid commands without throwing', async () => {
    const errors: string[] = [];
    expect(
      await runCli(['not-a-command'], undefined, (text) => errors.push(text)),
    ).toBe(2);
    expect(errors[0]).toContain('Unknown command');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createRunResultRecord).not.toBeAny();
expectTypeOf(finishRun).not.toBeAny();
expectTypeOf(openRunStore).not.toBeAny();
expectTypeOf(runCli).not.toBeAny();
expectTypeOf(scoreFarmRun).not.toBeAny();
expectTypeOf(validateLeaderboard).not.toBeAny();
expectTypeOf(writeRunResultRecord).not.toBeAny();
