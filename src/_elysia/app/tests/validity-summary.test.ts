import { describe, expect, test } from 'bun:test';
import type { ValidityGateRowView } from '../src/protocol.ts';
import {
  buildValidityRelease,
  buildValiditySummary,
  RELEASE_GATE_IDS,
  type ValidityReleaseInput,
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

  test('run-artifact rows carry their verifier, evidence and artifact ref', () => {
    const summary = buildValiditySummary(allPass);
    const manifest = row(summary.rows, 'manifest');
    expect(manifest.verifierClass).toBe('run-manifest verifier');
    expect(manifest.artifactRef).toBe('manifest.json');
    expect(manifest.evidence).toContain('manifest.json');
    expect(row(summary.rows, 'archive').artifactRef).toBe('archive.json');
    expect(row(summary.rows, 'ranking').verifierClass).toBe(
      'rankability policy',
    );
  });

  test('without a release report every V1-V13 gate is not evaluated', () => {
    const release = buildValidityRelease(buildValiditySummary(allPass));
    expect(release.gates.map((gate) => gate.id)).toEqual(RELEASE_GATE_IDS);
    expect(release.gates.every((gate) => gate.state === 'not-evaluated')).toBe(
      true,
    );
    expect(release.gates.map((gate) => gate.id)).toContain('V10');
    expect(release.gates.map((gate) => gate.id)).toContain('V11');
    expect(release.gates.map((gate) => gate.id)).toContain('V12');
    expect(release.publishable).toBe(false);
    expect(release.reason).toContain('No release report');
    expect(release.missingGateIds).toEqual(RELEASE_GATE_IDS);
  });

  const fullRelease: ValidityReleaseInput = {
    publishable: true,
    results: RELEASE_GATE_IDS.map((id) => ({
      id,
      name: `gate ${id}`,
      pass: true,
      evidence: `${id} evidence`,
    })),
  };

  test('a complete passing release report can make the run publishable', () => {
    const release = buildValidityRelease(
      buildValiditySummary(allPass),
      fullRelease,
    );
    expect(release.publishable).toBe(true);
    expect(release.missingGateIds).toEqual([]);
    expect(release.gates.every((gate) => gate.state === 'pass')).toBe(true);
    expect(release.reason).toContain('passed every gate');
  });

  test('a failing gate stays visible and blocks publication', () => {
    const release = buildValidityRelease(buildValiditySummary(allPass), {
      publishable: false,
      results: fullRelease.results.map((result) =>
        result.id === 'V10' ? { ...result, pass: false } : result,
      ),
    });
    const v10 = release.gates.find((gate) => gate.id === 'V10');
    expect(v10?.state).toBe('fail');
    expect(v10?.evidence).toBe('V10 evidence');
    expect(release.publishable).toBe(false);
    expect(release.reason).toContain('V10');
  });

  test('a release report alone cannot mask a failing run artifact', () => {
    const release = buildValidityRelease(
      buildValiditySummary({ ...allPass, manifestVerified: false }),
      fullRelease,
    );
    expect(release.publishable).toBe(false);
    expect(release.reason).toContain('manifest');
  });
});
