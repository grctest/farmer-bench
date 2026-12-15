import { describe, expect, test } from 'bun:test';
import { measureLiveToolBoundary } from '../src/benchmark.ts';
import {
  buildSecuritySummary,
  buildValiditySummary,
  type ValiditySecurityInput,
} from '../src/validity-summary.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#security-summary]]
function row(input: ValiditySecurityInput, id: string) {
  const found = buildSecuritySummary(input).rows.find(
    (entry) => entry.id === id,
  );
  if (found === undefined) throw new Error(`missing row ${id}`);
  return found;
}

describe('V9 security summary', () => {
  test('absent evidence is unavailable or not scanned, never clean', () => {
    const security = buildSecuritySummary();
    expect(security.declaredTools).toBeNull();
    expect(security.exposedTools).toBeNull();
    expect(security.secretScan).toBe('not-scanned');
    expect(security.verdict).toBe('not-evaluated');
    expect(row({}, 'tool-boundary').state).toBe('unavailable');
    expect(row({}, 'secret-scan').state).toBe('not-scanned');
    expect(row({}, 'secret-scan').detail).toContain('never shown as clean');
    expect(row({}, 'record-provenance').state).toBe('unavailable');
    expect(row({}, 'verdict').state).toBe('not-evaluated');
  });

  test('an exposed but undeclared tool fails the boundary row', () => {
    const mismatch = row(
      {
        boundary: {
          declaredTools: ['get_observation', 'plant_field'],
          exposedTools: ['get_observation', 'admin_reset'],
          undeclared: ['admin_reset'],
          missing: ['plant_field'],
        },
      },
      'tool-boundary',
    );
    expect(mismatch.state).toBe('fail');
    expect(mismatch.detail).toContain('admin_reset');
    expect(mismatch.detail).toContain('plant_field');
    expect(mismatch.source).toContain('boundary measurement');
    expect(
      row(
        {
          boundary: {
            declaredTools: ['get_observation'],
            exposedTools: ['get_observation'],
            undeclared: [],
            missing: [],
          },
        },
        'tool-boundary',
      ).state,
    ).toBe('pass');
  });

  test('a secret hit reports a count and never a value', () => {
    const security = buildSecuritySummary({
      secretScan: { state: 'hit', hitCount: 2 },
    });
    expect(security.secretScan).toBe('hit');
    expect(security.secretHitCount).toBe(2);
    const scan = security.rows.find((entry) => entry.id === 'secret-scan');
    expect(scan?.state).toBe('fail');
    expect(scan?.detail).toContain('2 credential-shaped hit(s)');
    expect(scan?.detail).toContain('never shown');
  });

  test('a stub record is a finding, not a pass', () => {
    const stub = row({ recordSource: 'stub' }, 'record-provenance');
    expect(stub.state).toBe('fail');
    expect(stub.source).toBe('defaulted boolean');
    expect(stub.detail).toContain('finding');
    expect(row({ recordSource: 'measured' }, 'record-provenance').state).toBe(
      'pass',
    );
  });

  test('a recorded commitment is digest-only and parity stays unevaluated', () => {
    const disclosure = row({ commitmentRecorded: true }, 'disclosure');
    expect(disclosure.state).toBe('not-evaluated');
    expect(disclosure.detail).toContain('digest only');
    expect(disclosure.detail).toContain('prompt parity not published');
  });

  test('the summary carries the section without changing releaseReady', () => {
    const summary = buildValiditySummary({
      manifestPresent: true,
      manifestVerified: true,
      archivePresent: true,
      archiveVerified: true,
      ranked: true,
      provenanceFingerprint: 'fp-123',
      scorePresent: true,
    });
    expect(summary.releaseReady).toBe(true);
    expect(summary.security?.rows).toHaveLength(5);
  });

  test('the live boundary pairs the registry allowlist with the schema export', () => {
    const boundary = measureLiveToolBoundary();
    expect(boundary.declaredTools.length).toBeGreaterThan(0);
    expect(boundary.exposedTools.length).toBeGreaterThan(0);
    expect(boundary.declaredToolsOnly).toBe(
      boundary.undeclared.length === 0 && boundary.missing.length === 0,
    );
    const exposed = new Set(boundary.exposedTools);
    const declared = new Set(boundary.declaredTools);
    for (const name of boundary.undeclared) {
      expect(exposed.has(name)).toBe(true);
      expect(declared.has(name)).toBe(false);
    }
  });
});
