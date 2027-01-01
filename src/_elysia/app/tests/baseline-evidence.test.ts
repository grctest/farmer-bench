import { describe, expect, test } from 'bun:test';
import {
  BASELINE_GATE_LABEL,
  BASELINE_RERUN_COMMAND,
  BASELINE_SEED_DIGEST_SCHEME,
  buildBaselineEvidence,
} from '../src/baseline-evidence.ts';
import {
  COMMITTED_BASELINE_GATE_INPUT,
  sha256HexUtf8,
} from '../src/benchmark.ts';
import { buildValiditySummary } from '../src/validity-summary.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#baseline-evidence]]
const committedSeeds = [
  ...COMMITTED_BASELINE_GATE_INPUT.baselines.map((entry) => entry.seed),
  ...Object.keys(COMMITTED_BASELINE_GATE_INPUT.survivalistNavBySeed),
];

const serialized = JSON.stringify(buildBaselineEvidence());

describe('baseline evidence', () => {
  test('supplied NAV and finalHash are claims, never recomputed', () => {
    const evidence = buildBaselineEvidence();
    expect(evidence.state).toBe('not-recomputed');
    expect(evidence.gate).toBe('fail-closed');
    expect(evidence.gateLabel).toBe(BASELINE_GATE_LABEL);
    expect(evidence.rows.length).toBe(
      COMMITTED_BASELINE_GATE_INPUT.baselines.length +
        Object.keys(COMMITTED_BASELINE_GATE_INPUT.survivalistNavBySeed).length,
    );
    for (const row of evidence.rows) {
      expect(row.state).toBe('not-recomputed');
      for (const field of row.fields) {
        expect(field.state).toBe('not-recomputed');
        expect(field.recomputedNavCents).toBeUndefined();
        expect(field.recomputedHash).toBeUndefined();
        expect(field.detail).toContain('no rerun artifact');
      }
    }
  });

  test('every baseline row carries a NAV row and operators also a hash row', () => {
    const rows = buildBaselineEvidence().rows;
    const operator = rows.find((row) => row.driverId === 'null');
    expect(operator?.fields.map((field) => field.field)).toEqual([
      'nav',
      'finalHash',
    ]);
    const survivalist = rows.find((row) => row.driverId === 'survivalist');
    expect(survivalist?.fields.map((field) => field.field)).toEqual(['nav']);
  });

  test('seeds appear only as one-way sha256 digests', () => {
    const evidence = buildBaselineEvidence();
    expect(evidence.seedDigestScheme).toBe(BASELINE_SEED_DIGEST_SCHEME);
    expect(evidence.digestCheck).toBe('verified');
    expect(evidence.artifactDigest).toMatch(/^[0-9a-f]{64}$/);
    expect(serialized).not.toContain('"seed"');
    for (const seed of committedSeeds) {
      expect(serialized).not.toContain(`"${seed}"`);
      expect(evidence.rows.map((row) => row.seedDigest)).toContain(
        sha256HexUtf8(seed),
      );
    }
  });

  test('the rerun artifact is not reported, never a match', () => {
    const evidence = buildBaselineEvidence();
    expect(evidence.rerun.state).toBe('not-reported');
    expect(evidence.rerun.command).toBe(BASELINE_RERUN_COMMAND);
    expect(evidence.rerun.command).toContain('validity:gates');
    expect(evidence.rerun.reason).toContain('not stored');
  });

  test('the summary carries baselines without changing releaseReady', () => {
    const withoutBaselines = buildValiditySummary({
      manifestPresent: true,
      manifestVerified: true,
      archivePresent: true,
      archiveVerified: true,
      ranked: true,
      provenanceFingerprint: 'fp-123',
      scorePresent: true,
    });
    expect(withoutBaselines.releaseReady).toBe(true);
    expect(withoutBaselines.baselines?.state).toBe('not-recomputed');
    expect(withoutBaselines.baselines?.gate).toBe('fail-closed');
  });
});
