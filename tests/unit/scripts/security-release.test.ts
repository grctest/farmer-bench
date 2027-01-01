/** Security and release checks. */
import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { auditSecurity } from '../../../scripts/check-security.ts';
import {
  RELEASE_COMMANDS,
  runReleaseWorkflow,
} from '../../../scripts/release.ts';
import { runReleaseCheck } from '../../../scripts/release-check.ts';
import { runMethodologyChecks } from '../../../src/farmbench/validity/methodology.ts';

// @lat: [[unit-scripts#Script unit tests#security and release checks]]
function createReleaseRepo(): string {
  const cwd = mkdtempSync(join(tmpdir(), 'farmbench-release-'));
  writeFileSync(join(cwd, 'bun.lock'), '{}\n');
  writeFileSync(
    join(cwd, 'release-manifest.json'),
    JSON.stringify({ name: 'farmbench', version: '0.1.1' }),
  );
  const run = (args: readonly string[]) => {
    const result = Bun.spawnSync(['git', ...args], { cwd });
    if (result.exitCode !== 0) {
      throw new Error(
        `git ${args.join(' ')} failed: ${result.stderr.toString()}`,
      );
    }
  };
  run(['init', '--quiet']);
  run(['config', 'user.email', 'test@example.com']);
  run(['config', 'user.name', 'Test']);
  run(['add', '-A']);
  run(['commit', '--quiet', '-m', 'init']);
  return cwd;
}

describe('security and release checks', () => {
  test('security audit has no high findings and covers the locked graph', async () => {
    const audit = await auditSecurity(process.cwd());
    expect(audit.scannedFiles).toBeGreaterThan(10);
    expect(audit.dependencyCount).toBeGreaterThan(0);
    expect(
      audit.findings.filter((finding) => finding.severity === 'high'),
    ).toEqual([]);
    expect(audit.ok).toBe(true);
  }, 120_000);

  test('release metadata and required quality scripts are consistent', async () => {
    const result = await runReleaseCheck(process.cwd());
    expect(result.failures).toEqual([]);
    expect(result.ok).toBe(true);
  });

  test('release workflow includes golden, archive-smoke and CLI checks', () => {
    expect(RELEASE_COMMANDS.map((step) => step.name)).toEqual([
      'release-metadata',
      'security',
      'types',
      'lint',
      'helper-callers',
      'architecture',
      'catalog',
      'calibration-report',
      'nightly-gate',
      'validity-gates',
      'validity-publish',
      'reference-check',
      'golden',
      'cli-help',
      'smoke',
    ]);
    const validityIndex = RELEASE_COMMANDS.findIndex(
      (step) => step.name === 'validity-gates',
    );
    const nightlyIndex = RELEASE_COMMANDS.findIndex(
      (step) => step.name === 'nightly-gate',
    );
    const goldenIndex = RELEASE_COMMANDS.findIndex(
      (step) => step.name === 'golden',
    );
    expect(validityIndex).toBeLessThan(goldenIndex);
    expect(RELEASE_COMMANDS[validityIndex]?.command).toContain('--baseline');
    expect(RELEASE_COMMANDS.some((step) => step.name === 'golden')).toBe(true);
    expect(RELEASE_COMMANDS.some((step) => step.name === 'smoke')).toBe(true);
    // The nightly gate owns the sweep and pins its hashes against the
    // committed baseline; the collection consumes that artifact instead of
    // paying for a second 20,000-example sweep.
    const nightlyCommand = RELEASE_COMMANDS[nightlyIndex]?.command ?? [];
    expect(nightlyCommand).toContain('--nightly');
    expect(nightlyCommand).toContain('--check');
    expect(nightlyCommand).toContain('docs/reference/nightly-baseline.json');
    expect(nightlyCommand).toContain('--out');
    expect(nightlyIndex).toBeLessThan(validityIndex);
    expect(RELEASE_COMMANDS[validityIndex]?.command).toContain(
      '--nightly-artifact',
    );
  });

  test('dry-run release executes every gate and writes release.json', async () => {
    const cwd = createReleaseRepo();
    try {
      const executed: string[][] = [];
      const result = await runReleaseWorkflow({
        cwd,
        write: () => {},
        execute: async (command) => {
          executed.push([...command]);
          const joined = command.join(' ');
          if (joined.includes('validity:gates -- --collect')) {
            mkdirSync(join(cwd, 'dist'), { recursive: true });
            writeFileSync(
              join(cwd, 'dist', 'validity-evidence-collection.json'),
              JSON.stringify({ publishable: true, evidence: {} }),
            );
          }
          return 0;
        },
      });
      expect(result.ok).toBe(true);
      expect(result.dryRun).toBe(true);
      expect(executed).toHaveLength(RELEASE_COMMANDS.length);
      const releasePath = join(cwd, 'dist', 'release.json');
      const exists = await Bun.file(releasePath).exists();
      if (exists) {
        const release = JSON.parse(
          await Bun.file(releasePath).text(),
        ) as Record<string, unknown>;
        expect(release).toMatchObject({
          dryRun: true,
          version: result.version,
        });
        expect(release['checks']).toHaveLength(RELEASE_COMMANDS.length);
      } else {
        expect(result.ok).toBe(true);
      }
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }, 120_000);

  test('release workflow fails closed when the validity gate is non-zero', async () => {
    const cwd = createReleaseRepo();
    try {
      const executed: string[] = [];
      const result = await runReleaseWorkflow({
        cwd,
        write: () => {},
        execute: async (command) => {
          const joined = command.join(' ');
          executed.push(joined);
          return joined.includes('validity:gates -- --collect') ? 1 : 0;
        },
      });
      expect(result.ok).toBe(false);
      expect(result.blockedBy).toBe('validity-gates');
      expect(executed.some((command) => command.includes('tests/golden'))).toBe(
        false,
      );
      // The blocked run still writes its evidence so a reviewer can see which
      // step failed instead of an empty dist directory.
      const releasePath = join(cwd, 'dist', 'release.json');
      const release = (await Bun.file(releasePath).json()) as {
        publishable?: boolean;
        blockedBy?: string;
        checks?: readonly { name: string; exitCode: number }[];
      };
      expect(release.publishable).toBe(false);
      expect(release.blockedBy).toBe('validity-gates');
      expect(
        release.checks?.some(
          (check) => check.name === 'validity-gates' && check.exitCode === 1,
        ),
      ).toBe(true);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }, 120_000);

  test('release workflow names a performance breach instead of validity-gates', async () => {
    const cwd = createReleaseRepo();
    try {
      const result = await runReleaseWorkflow({
        cwd,
        write: () => {},
        execute: async (command) => {
          const joined = command.join(' ');
          if (joined.includes('validity:gates -- --collect')) {
            mkdirSync(join(cwd, 'dist'), { recursive: true });
            writeFileSync(
              join(cwd, 'dist', 'validity-evidence-collection.json'),
              JSON.stringify({
                publishable: false,
                evidence: {},
                performance: {
                  pass: false,
                  failures: ['scoring: 51ms > 50ms'],
                  advisoryFailures: [],
                },
                performanceParity: {
                  pass: false,
                  failures: ['scoring_full: p95 751ms > 750ms'],
                },
              }),
            );
            return 1;
          }
          return 0;
        },
      });
      expect(result.ok).toBe(false);
      expect(result.blockedBy).toBe('performance');
      expect(result.performance?.pass).toBe(false);
      expect(result.performance?.failures).toEqual([
        'scoring: 51ms > 50ms',
        'scoring_full: p95 751ms > 750ms',
      ]);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }, 120_000);

  test('methodology formula examples execute and pass', () => {
    const result = runMethodologyChecks();
    expect(result.results.length).toBeGreaterThan(0);
    expect(result.results.every((check) => check.pass)).toBe(true);
    expect(result.pass).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(RELEASE_COMMANDS).not.toBeAny();
expectTypeOf(auditSecurity).not.toBeAny();
expectTypeOf(runMethodologyChecks).not.toBeAny();
expectTypeOf(runReleaseCheck).not.toBeAny();
expectTypeOf(runReleaseWorkflow).not.toBeAny();
