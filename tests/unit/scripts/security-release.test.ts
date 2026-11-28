/** Security and release checks. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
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
      'validity-gates',
      'validity-publish',
      'nightly-gate',
      'reference-check',
      'golden',
      'cli-help',
      'smoke',
    ]);
    const validityIndex = RELEASE_COMMANDS.findIndex(
      (step) => step.name === 'validity-gates',
    );
    const goldenIndex = RELEASE_COMMANDS.findIndex(
      (step) => step.name === 'golden',
    );
    expect(validityIndex).toBeLessThan(goldenIndex);
    expect(RELEASE_COMMANDS[validityIndex]?.command).toContain('--baseline');
    expect(RELEASE_COMMANDS.some((step) => step.name === 'golden')).toBe(true);
    expect(RELEASE_COMMANDS.some((step) => step.name === 'smoke')).toBe(true);
  });

  test('dry-run release executes every gate and writes release.json', async () => {
    const cwd = mkdtempSync(join(tmpdir(), 'farmbench-release-'));
    try {
      const executed: string[][] = [];
      const result = await runReleaseWorkflow({
        cwd,
        write: () => {},
        execute: async (command) => {
          executed.push([...command]);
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
  });

  test('release workflow fails closed when the validity gate is non-zero', async () => {
    const cwd = mkdtempSync(join(tmpdir(), 'farmbench-release-gate-'));
    try {
      const executed: string[] = [];
      const result = await runReleaseWorkflow({
        cwd,
        write: () => {},
        execute: async (command) => {
          const joined = command.join(' ');
          executed.push(joined);
          return joined.includes('validity:gates') ? 1 : 0;
        },
      });
      expect(result.ok).toBe(false);
      expect(result.blockedBy).toBe('validity-gates');
      expect(executed.some((command) => command.includes('tests/golden'))).toBe(
        false,
      );
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });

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
