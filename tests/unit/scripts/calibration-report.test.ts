/** Calibration release report. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import {
  buildCalibrationRelease,
  calibrationGateAgreement,
  calibrationRegistryProblems,
  collectSourceRegisterClaims,
  runCalibrationReport,
} from '../../../scripts/calibration-report.ts';
import { PROVISIONAL_REGISTER } from '../../../src/farmbench/catalog/provisional.ts';
import { SOURCE_REGISTER } from '../../../src/farmbench/catalog/source-register.ts';
import { CALIBRATION_BANDS } from '../../../src/farmbench/validity/calibration.ts';
import { evaluateValidityGates } from '../../../src/farmbench/validity/gates.ts';

function quietly<T>(run: () => T): T {
  const originalLog = console.log;
  const originalError = console.error;
  console.log = () => {};
  console.error = () => {};
  try {
    return run();
  } finally {
    console.log = originalLog;
    console.error = originalError;
  }
}

// @lat: [[unit-scripts#Script unit tests#calibration release report]]
describe('calibration release report', () => {
  test('adds every source-register row to the fail-closed claim set', () => {
    const claims = collectSourceRegisterClaims();
    expect(claims.length).toBeGreaterThanOrEqual(30);
    expect(
      claims.every((claim) => claim.id.startsWith('source-register:')),
    ).toBe(true);
    expect(claims.every((claim) => claim.source.length > 0)).toBe(true);
    expect(claims.some((claim) => claim.confidence === 'low')).toBe(true);
  });

  test('blocks by default while keeping coverage and deviations visible', () => {
    const release = buildCalibrationRelease(['--report-only']);
    expect(release.ok).toBe(false);
    expect(release.status).toBe('blocked');
    expect(release.sourceCoverage.missing).toEqual([]);
    expect(release.provisionalGap.untagged).toEqual([]);
    expect(release.acceptance.missing).toBe(2);
    expect(release.acceptance.incompatible).toBe(0);
    expect(release.acceptanceGate.ok).toBe(false);
    expect(release.acceptanceGate.blockers).toEqual([
      'market-analyst-accuracy: missing observation',
      'market-analyst-bias: missing observation',
    ]);
    expect(release.blockers).toContain(
      'calibration deviation rejected: waterlogging-onset',
    );
    expect(release.report.blockers.length).toBeGreaterThan(0);
  });

  test('a registry problem becomes a blocked report instead of a throw', () => {
    expect(
      calibrationRegistryProblems({
        provisional: [],
        lowConfidenceSourceIds: ['missing-constant'],
        bands: CALIBRATION_BANDS,
      }),
    ).toEqual([expect.stringContaining('missing-constant')]);
    expect(
      calibrationRegistryProblems({
        provisional: PROVISIONAL_REGISTER,
        lowConfidenceSourceIds: SOURCE_REGISTER.filter(
          (record) => record.confidence === 'low',
        ).map((record) => record.constantId),
        bands: CALIBRATION_BANDS,
      }),
    ).toEqual([]);
  });

  test('the release publishes both gate verdicts and their agreement', () => {
    expect(calibrationGateAgreement(true, true)).toBe('both-pass');
    expect(calibrationGateAgreement(false, true)).toBe('registry-blocked');
    expect(calibrationGateAgreement(true, false)).toBe('band-blocked');
    expect(calibrationGateAgreement(false, false)).toBe('both-blocked');
    const release = buildCalibrationRelease([]);
    expect(release.registryStatus.length).toBeGreaterThan(0);
    expect(release.acceptanceStatus).toBe('blocked');
    // The combined status stays blocked while either gate is.
    expect(release.status).toBe('blocked');
    expect(release.agreement).not.toBe('both-pass');
  });

  test('an explicit provisional acceptance clears the catalog gap but not calibration', () => {
    const blocked = buildCalibrationRelease([]);
    expect(blocked.ok).toBe(false);
    const accepted = buildCalibrationRelease(['--accept-provisional']);
    expect(accepted.ok).toBe(false);
    expect(accepted.status).toBe('blocked');
    expect(accepted.provisionalGap.untagged).toEqual([]);
    expect(accepted.blockers).toContain(
      'calibration deviation rejected: waterlogging-onset',
    );
    expect(accepted.blockers).toContain(
      'market-analyst-accuracy: missing observation',
    );
    expect(accepted.blockers).toContain(
      'market-analyst-bias: missing observation',
    );
  });

  test('writes V8-consumable evidence from the measured bands', () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-calibration-'));
    const path = join(dir, 'v8-evidence.json');
    // Report-only skips the registry gate's exit code, so it may not feed the
    // V8 evidence path; the normal (blocked) path still writes the artifact.
    expect(() =>
      quietly(() =>
        runCalibrationReport(['--report-only', '--evidence-out', path]),
      ),
    ).toThrow();
    expect(quietly(() => runCalibrationReport(['--evidence-out', path]))).toBe(
      1,
    );
    const evidence = JSON.parse(readFileSync(path, 'utf8')) as {
      v8: { metrics: readonly { id: string; withinBand: boolean }[] };
    };
    expect(evidence.v8.metrics.length).toBeGreaterThan(0);
    expect(
      evidence.v8.metrics.every(
        (metric) =>
          typeof metric.id === 'string' &&
          typeof metric.withinBand === 'boolean',
      ),
    ).toBe(true);
    const v8 = evaluateValidityGates({
      v8: { metrics: evidence.v8.metrics },
    }).find((gate) => gate.id === 'V8');
    expect(v8?.pass).toBe(false);
    expect(v8?.evidence).toContain(
      'outside calibration bands: waterlogging-onset',
    );
  }, 30_000);

  test('exit codes are fail-closed unless the operator requests a report', () => {
    expect(quietly(() => runCalibrationReport([]))).toBe(1);
    expect(quietly(() => runCalibrationReport(['--report-only']))).toBe(0);
    expect(quietly(() => runCalibrationReport(['--accept-provisional']))).toBe(
      1,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildCalibrationRelease).not.toBeAny();
expectTypeOf(collectSourceRegisterClaims).not.toBeAny();
expectTypeOf(evaluateValidityGates).not.toBeAny();
expectTypeOf(runCalibrationReport).not.toBeAny();
