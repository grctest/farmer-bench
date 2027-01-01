/** Reference-artifact seal and status: V5 fails closed on unsealed or edited artifacts. */
import { describe, expect, test } from 'bun:test';
import { readReferenceArtifact } from '../../../scripts/reference-year-common.ts';
import { canonicalHash } from '../../../src/farmbench/core/canonical.ts';
import {
  referenceArtifactSeal,
  referencePolicyEvidenceFromArtifact,
  referenceYearStatus,
} from '../../../src/farmbench/validity/reference-artifact.ts';

// @lat: [[unit-validity#Validity unit tests#reference attestation]]
const sealedArtifact = {
  kind: 'reference-year-baseline',
  days: 365,
  years: 1,
  attempts: [{ seed: '1', finalHash: 'a' }],
};

describe('reference artifact seal', () => {
  test('an absent seal is unsealed, not valid', () => {
    expect(referenceArtifactSeal(sealedArtifact)).toEqual({
      sealed: false,
      valid: false,
    });
  });

  test('a matching seal is valid and a tampered body is not', () => {
    const sealed = {
      ...sealedArtifact,
      artifactHash: canonicalHash(sealedArtifact),
    };
    expect(referenceArtifactSeal(sealed)).toEqual({
      sealed: true,
      valid: true,
    });
    expect(referenceArtifactSeal({ ...sealed, days: 366 })).toEqual({
      sealed: true,
      valid: false,
    });
  });

  test('V5 evidence fails closed while the committed artifact is unsealed', () => {
    const artifact = readReferenceArtifact();
    const seal = referenceArtifactSeal(artifact);
    const evidence = referencePolicyEvidenceFromArtifact();
    if (seal.sealed && seal.valid) {
      expect(evidence).not.toBeNull();
    } else {
      expect(evidence).toBeNull();
    }
  });

  test('the reference-year status orients an agent on the committed artifact', () => {
    const status = referenceYearStatus();
    expect(status.present).toBe(true);
    expect(status.attempts).toBe(3);
    expect(status.years).toBe(1);
    expect(status.driftCheck).toBe('bun run reference:check');
    expect(status.attemptsHash).toMatch(/^[0-9a-f]{64}$/);
    expect(status.harvestedCropLots).toBe(0);
  });
});
