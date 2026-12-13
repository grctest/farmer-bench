import { describe, expect, test } from 'bun:test';
import type { ValidityGateRowView } from '../src/protocol.ts';
import {
  buildValiditySummary,
  type ValiditySummaryInput,
} from '../src/validity-summary.ts';

function row(
  rows: readonly ValidityGateRowView[],
  id: string,
): ValidityGateRowView {
  const found = rows.find((entry) => entry.id === id);
  if (found === undefined) throw new Error(`missing row ${id}`);
  return found;
}

const allPass: ValiditySummaryInput = {
  manifestPresent: true,
  manifestVerified: true,
  archivePresent: true,
  archiveVerified: true,
  ranked: true,
  excludedFromRanking: false,
  provenanceFingerprint: 'fp-123',
  scorePresent: true,
};

describe('validity summary', () => {
  test('all evidence present yields every row passing and release ready', () => {
    const summary = buildValiditySummary(allPass);
    expect(summary.rows.map((entry) => entry.state)).toEqual([
      'pass',
      'pass',
      'pass',
      'pass',
      'pass',
    ]);
    expect(summary.releaseReady).toBe(true);
    expect(summary.note).toBe(
      'Gate evidence is assembled by the release tooling; this summary reports only what the run record proves.',
    );
  });

  test('a present but unverified manifest fails instead of passing', () => {
    const summary = buildValiditySummary({
      ...allPass,
      manifestVerified: false,
    });
    expect(row(summary.rows, 'manifest').state).toBe('fail');
    expect(summary.releaseReady).toBe(false);
  });

  test('an absent manifest is not reported', () => {
    const summary = buildValiditySummary({
      manifestPresent: false,
      archivePresent: true,
      archiveVerified: true,
      ranked: true,
      provenanceFingerprint: 'fp-123',
      scorePresent: true,
    });
    expect(row(summary.rows, 'manifest').state).toBe('not-reported');
    expect(summary.releaseReady).toBe(false);
  });

  test('an excluded run is self-attested, never a ranking pass', () => {
    const summary = buildValiditySummary({
      ...allPass,
      ranked: false,
      excludedFromRanking: true,
    });
    expect(row(summary.rows, 'ranking').state).toBe('self-attested');
    expect(summary.releaseReady).toBe(false);
  });

  test('unknown ranking evidence is not reported', () => {
    const {
      ranked: _ranked,
      excludedFromRanking: _excluded,
      ...withoutRanking
    } = allPass;
    const summary = buildValiditySummary(withoutRanking);
    expect(row(summary.rows, 'ranking').state).toBe('not-reported');
    expect(summary.releaseReady).toBe(false);
  });

  test('a failed outcome reports the failure class in its detail', () => {
    const summary = buildValiditySummary({
      ...allPass,
      failureClass: 'harness_error',
    });
    const outcome = row(summary.rows, 'outcome');
    expect(outcome.state).toBe('fail');
    expect(outcome.detail).toContain('harness_error');
    expect(summary.releaseReady).toBe(false);
  });

  test('an absent archive is not reported', () => {
    const { archiveVerified: _archiveVerified, ...withoutArchive } = allPass;
    const summary = buildValiditySummary({
      ...withoutArchive,
      archivePresent: false,
    });
    expect(row(summary.rows, 'archive').state).toBe('not-reported');
    expect(summary.releaseReady).toBe(false);
  });

  test('a present but unverified archive fails', () => {
    const summary = buildValiditySummary({
      ...allPass,
      archiveVerified: false,
    });
    expect(row(summary.rows, 'archive').state).toBe('fail');
    expect(summary.releaseReady).toBe(false);
  });

  test('missing provenance is not reported', () => {
    const { provenanceFingerprint: _fingerprint, ...withoutProvenance } =
      allPass;
    const summary = buildValiditySummary(withoutProvenance);
    expect(row(summary.rows, 'provenance').state).toBe('not-reported');
    expect(summary.releaseReady).toBe(false);
  });

  test('releaseReady requires every row to pass, not merely one', () => {
    for (const patch of [
      { manifestVerified: false },
      { archiveVerified: false },
      { excludedFromRanking: true },
      { failureClass: 'context_overflow' },
      { scorePresent: false },
    ] satisfies Partial<ValiditySummaryInput>[]) {
      expect(buildValiditySummary({ ...allPass, ...patch }).releaseReady).toBe(
        false,
      );
    }
    expect(buildValiditySummary(allPass).releaseReady).toBe(true);
  });
});
