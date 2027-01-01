/** Performance is a publication gate: a failing section denies publish. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// Imported before the validity graph on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { runCli } from '../../../src/farmbench/cli.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { evaluatePublicationGate } from '../../../src/farmbench/validity/publish-gate.ts';
import { ENGINE_VERSION } from '../../../src/farmbench/version.ts';

// @lat: [[unit-validity#Validity unit tests#evidence is verified, not trusted]]
describe('performance publication gate', () => {
  test('a failing persisted performance section blocks publish and names the failures', async () => {
    expect(typeof runCli).toBe('function');
    expect(typeof validateToolArgs).toBe('function');
    expect(typeof ENGINE_VERSION).toBe('string');
    const directory = mkdtempSync(join(tmpdir(), 'farmbench-publish-perf-'));
    try {
      const evidencePath = join(directory, 'evidence.json');
      writeFileSync(
        evidencePath,
        JSON.stringify({
          performance: {
            suitePass: false,
            suiteFailures: ['scoring: 51ms > 50ms'],
            profilePass: false,
            profileFailures: ['scoring_full: p95 751ms > 750ms'],
          },
        }),
      );
      const decision = await evaluatePublicationGate(
        ['--evidence', evidencePath],
        {},
        'default',
        { collectHarnessEvidence: false },
      );
      expect(decision.allowed).toBe(false);
      expect(decision.report.publishable).toBe(false);
      expect(decision.report.performance.pass).toBe(false);
      expect(decision.reason).toBe(
        'performance failed: scoring: 51ms > 50ms; scoring_full: p95 751ms > 750ms',
      );
      expect(decision.performance).toEqual({
        suitePass: false,
        suiteFailures: ['scoring: 51ms > 50ms'],
        profilePass: false,
        profileFailures: ['scoring_full: p95 751ms > 750ms'],
      });
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);

  test('a passing performance section cannot approve publication on its own', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'farmbench-publish-perf-'));
    try {
      const evidencePath = join(directory, 'evidence.json');
      writeFileSync(
        evidencePath,
        JSON.stringify({
          performance: {
            suitePass: true,
            suiteFailures: [],
            profilePass: true,
            profileFailures: [],
          },
        }),
      );
      const decision = await evaluatePublicationGate(
        ['--evidence', evidencePath],
        {},
        'default',
        { collectHarnessEvidence: false },
      );
      expect(decision.allowed).toBe(false);
      expect(decision.report.performance.pass).toBe(true);
      expect(decision.reason).not.toContain('performance failed');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);
});
