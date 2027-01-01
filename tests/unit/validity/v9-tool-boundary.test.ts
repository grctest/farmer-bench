/** V9 tool-boundary security: measured boundary, real secrets, seed disclosure. */
import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { commitSeasonSeed } from '../../../src/farmbench/engine/season-seed.ts';
import {
  capabilityEnforcementReport,
  declaredToolAllowlist,
  measureLiveToolBoundary,
  measureToolBoundary,
} from '../../../src/farmbench/validity/capabilities.ts';
import { recomputeSeedDisclosure } from '../../../src/farmbench/validity/disclosure.ts';
import {
  evaluateValidityGates,
  type SecurityGateEvidence,
  type ValidityEvidence,
} from '../../../src/farmbench/validity/gates.ts';
import {
  VALIDITY_COLLECTION_STATUS_PATH,
  validityGateStatusSummary,
} from '../../../src/farmbench/validity/gate-status.ts';

const cleanSecurity: SecurityGateEvidence = {
  declaredToolsOnly: true,
  forbiddenCapabilities: [],
  exposedSecrets: [],
  measurement: {
    declared: 2,
    exposed: 2,
    secretsScanned: 1,
    payloadsScanned: 1,
  },
};

// @lat: [[unit-validity#Validity unit tests#V9 measures the tool boundary and real secrets]]
describe('V9 tool-boundary security', () => {
  test('the live boundary is measured against the committed allowlist', () => {
    const boundary = measureLiveToolBoundary();
    expect(boundary.declaredTools).toEqual(declaredToolAllowlist());
    expect(boundary.declaredTools.length).toBeGreaterThan(0);
    expect(boundary.declaredToolsOnly).toBe(true);
    // An exposed tool absent from the declared allowlist must fail.
    const injected = measureToolBoundary({
      declaredTools: boundary.declaredTools,
      exposedTools: [...boundary.exposedTools, 'shell_exec'],
    });
    expect(injected.declaredToolsOnly).toBe(false);
    expect(injected.undeclared).toEqual(['shell_exec']);
  });

  test('a bare boolean, an empty secret scan and a leak all fail closed', () => {
    const boundary = {
      declaredTools: declaredToolAllowlist(),
      exposedTools: declaredToolAllowlist(),
    };
    // No measured lists: a bare boolean cannot make V9 pass.
    expect(
      capabilityEnforcementReport({
        publicPayloads: [{ note: 'clean' }],
        secrets: ['sk-canary-nominal'],
      }).pass,
    ).toBe(false);
    // Measured lists, but no real secret value scanned: "not scanned" is not
    // evidence of a clean scan.
    expect(capabilityEnforcementReport(boundary).pass).toBe(false);
    // Measured lists plus an empty payload list are still incomplete.
    expect(
      capabilityEnforcementReport({
        ...boundary,
        secrets: ['sk-canary-nominal'],
      }).pass,
    ).toBe(false);
    // The complete measurement passes; a leaked credential fails and never
    // echoes the value.
    const clean = capabilityEnforcementReport({
      ...boundary,
      publicPayloads: [{ note: 'no secrets' }],
      secrets: ['sk-canary-nominal'],
    });
    expect(clean.pass).toBe(true);
    expect(clean.measurement).toEqual({
      declared: boundary.declaredTools.length,
      exposed: boundary.exposedTools.length,
      secretsScanned: 1,
      payloadsScanned: 1,
    });
    const leak = capabilityEnforcementReport({
      ...boundary,
      publicPayloads: [{ key: 'sk-canary-leak' }],
      secrets: ['sk-canary-leak'],
    });
    expect(leak.pass).toBe(false);
    expect(leak.exposedSecrets).toHaveLength(1);
    expect(leak.exposedSecrets[0]).toMatch(/^secret\[0\]:sha256:/);
    expect(leak.exposedSecrets.join()).not.toContain('sk-canary-leak');
  });

  test('the V9 gate rejects a stub record and requires a measured verifier', () => {
    const stub: ValidityEvidence = {
      v9: {
        declaredToolsOnly: true,
        forbiddenCapabilities: [],
        exposedSecrets: [],
      },
    };
    const stubbed = evaluateValidityGates(stub, {
      verifySecurity: () => cleanSecurity,
    }).find((result) => result.id === 'V9');
    expect(stubbed?.pass).toBe(false);
    expect(stubbed?.evidence).toContain('declared=0');

    const measured = evaluateValidityGates(
      { v9: cleanSecurity },
      { verifySecurity: () => cleanSecurity },
    ).find((result) => result.id === 'V9');
    expect(measured?.pass).toBe(true);
    expect(measured?.evidence).toContain('secretsScanned=1');
    expect(measured?.evidence).toContain('payloadsScanned=1');

    const verifierEmptyScan = evaluateValidityGates(
      { v9: cleanSecurity },
      {
        verifySecurity: () => ({
          ...cleanSecurity,
          measurement: {
            declared: 2,
            exposed: 2,
            secretsScanned: 0,
            payloadsScanned: 1,
          },
        }),
      },
    ).find((result) => result.id === 'V9');
    expect(verifierEmptyScan?.pass).toBe(false);
  });

  test('V12 recomputes seed disclosure from the operator seed, never from evidence', () => {
    const seed = 'v12-operator-seed';
    const transcript = [
      {
        day: 1,
        yearIndex: 0,
        tick: 0,
        phase: 'morning',
        round: 0,
        promptFingerprint: 'fp-a',
        promptChars: 12,
      },
    ] as never;
    const artifacts = [{ kind: 'leaderboard', rows: [] }];
    const disclosure = {
      commitment: commitSeasonSeed(seed, 'salt'),
      salt: 'salt',
      publicArtifacts: artifacts,
      first: transcript,
      second: transcript,
      profile: { baselineHash: 'h', perturbedHash: 'h' },
    };
    const evidence: ValidityEvidence = { disclosure };
    const passed = evaluateValidityGates(evidence, {
      verifySeedDisclosure: (check) => recomputeSeedDisclosure(check, seed),
      verifyProfileParity: (baseline, perturbed) => baseline === perturbed,
    }).find((result) => result.id === 'V12');
    expect(passed?.pass).toBe(true);

    // No operator seed held: fail closed.
    const withoutSeed = evaluateValidityGates(evidence, {}).find(
      (result) => result.id === 'V12',
    );
    expect(withoutSeed?.pass).toBe(false);
    expect(withoutSeed?.evidence).toContain('verifier missing');

    // A seed leaked into a public artifact fails the recomputation.
    const leaked = evaluateValidityGates(
      {
        disclosure: {
          ...disclosure,
          publicArtifacts: [{ leaked: seed }],
        },
      },
      {
        verifySeedDisclosure: (check) => recomputeSeedDisclosure(check, seed),
        verifyProfileParity: (baseline, perturbed) => baseline === perturbed,
      },
    ).find((result) => result.id === 'V12');
    expect(leaked?.pass).toBe(false);

    // A commitment that does not match the operator seed fails.
    const wrongCommitment = evaluateValidityGates(
      { disclosure: { ...disclosure, commitment: commitSeasonSeed('other') } },
      {
        verifySeedDisclosure: (check) => recomputeSeedDisclosure(check, seed),
        verifyProfileParity: (baseline, perturbed) => baseline === perturbed,
      },
    ).find((result) => result.id === 'V12');
    expect(wrongCommitment?.pass).toBe(false);
  });

  test('get_validity_status projects the last collected per-gate verdict', () => {
    const dir = mkdtempSync(join(tmpdir(), 'v9-gate-status-'));
    try {
      expect(validityGateStatusSummary({ cwd: dir }).available).toBe(false);
      mkdirSync(join(dir, 'dist'), { recursive: true });
      writeFileSync(
        join(dir, VALIDITY_COLLECTION_STATUS_PATH),
        JSON.stringify({
          publishable: false,
          missing: ['V13'],
          report: {
            results: [
              {
                id: 'V9',
                name: 'Tool-boundary security',
                pass: true,
                evidence: 'declaredToolsOnly=true; forbidden=none; secrets=none',
              },
            ],
          },
          evidence: {
            v9: {
              declaredToolsOnly: true,
              forbiddenCapabilities: [],
              exposedSecrets: [],
              measurement: {
                declared: 558,
                exposed: 558,
                secretsScanned: 1,
                payloadsScanned: 1,
              },
            },
          },
        }),
      );
      const present = validityGateStatusSummary({ cwd: dir });
      expect(present.available).toBe(true);
      expect(present.publishable).toBe(false);
      expect(present.missing).toEqual(['V13']);
      expect(present.gates[0]?.id).toBe('V9');
      expect(present.gates[0]?.pass).toBe(true);
      expect(present.security?.measurement?.secretsScanned).toBe(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
