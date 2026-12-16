/** Reference attestation gate: the verdict is resolved, never null. */
import { describe, expect, test } from 'bun:test';
import {
  type ReferenceSeedSample,
  resolveReferenceSampleGate,
} from '../../../src/farmbench/validity/reference-sample.ts';

// @lat: [[unit-validity#Validity unit tests#reference-attestation]]
const SAMPLE: ReferenceSeedSample = {
  seed: '1',
  outcome: 'completed',
  profitable: false,
  profitCents: -23_045_970,
  navCents: 12_064_668,
  harvestedCropLots: 0,
  finalHash: 'hash-1',
};

function artifactFor(
  sample: ReferenceSeedSample,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    kind: 'reference-year-baseline',
    attempts: [
      {
        seed: sample.seed,
        outcome: sample.outcome,
        profitable: sample.profitable,
        profitCents: sample.profitCents,
        terminalNavCents: sample.navCents,
        harvestedCropLots: sample.harvestedCropLots,
        finalHash: sample.finalHash,
        ...overrides,
      },
    ],
  };
}

describe('reference attestation gate', () => {
  test('a matching artifact resolves to a pass verdict', () => {
    const gate = resolveReferenceSampleGate(artifactFor(SAMPLE), [SAMPLE]);
    expect(gate.verdict).toBe('pass');
    expect(gate.reason).toContain('no profitability floor');
  });

  test('an unprofitable reference year is not rejected', () => {
    const gate = resolveReferenceSampleGate(artifactFor(SAMPLE), [SAMPLE]);
    expect(SAMPLE.profitable).toBe(false);
    expect(gate.verdict).toBe('pass');
  });

  test('numeric drift fails even when the profitable boolean matches', () => {
    const gate = resolveReferenceSampleGate(
      artifactFor(SAMPLE, { terminalNavCents: SAMPLE.navCents + 1 }),
      [SAMPLE],
    );
    expect(gate.verdict).toBe('fail');
    expect(gate.reason).toContain('navCents');
    expect(gate.reason).not.toContain('profitable');
  });

  test('a boolean-only difference also fails', () => {
    const gate = resolveReferenceSampleGate(
      artifactFor(SAMPLE, { profitable: true }),
      [SAMPLE],
    );
    expect(gate.verdict).toBe('fail');
    expect(gate.reason).toContain('profitable');
  });

  test('a missing recorded attempt is not evaluated rather than silently passing', () => {
    const gate = resolveReferenceSampleGate({ attempts: [] }, [SAMPLE]);
    expect(gate.verdict).toBe('not-evaluated');
    expect(gate.reason).toContain('no attempt for seed 1');
  });

  test('no samples is not evaluated', () => {
    const gate = resolveReferenceSampleGate(artifactFor(SAMPLE), []);
    expect(gate.verdict).toBe('not-evaluated');
  });
});
