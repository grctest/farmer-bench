/** Reference attestation gate: the verdict is resolved, never null. */
import { describe, expect, test } from 'bun:test';
import {
  type ReferenceLensSample,
  type ReferenceSeedSample,
  resolveReferenceSampleGate,
} from '../../../src/farmbench/validity/reference-sample.ts';

// @lat: [[unit-validity#Validity unit tests#reference-attestation]]
const SAMPLE: ReferenceSeedSample = {
  seed: '1',
  outcome: 'completed',
  profitable: false,
  profitCents: -23_045_970,
  openingNavCents: 35_110_638,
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
        openingNavCents: sample.openingNavCents,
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

  test('opening NAV drift fails the gate alongside the other fields', () => {
    const gate = resolveReferenceSampleGate(
      artifactFor(SAMPLE, { openingNavCents: SAMPLE.openingNavCents - 1 }),
      [SAMPLE],
    );
    expect(gate.verdict).toBe('fail');
    expect(gate.reason).toContain('openingNavCents');
  });

  test('a harvested-lot count is compared, not just recorded', () => {
    // F6 fixture: a seed that actually harvests a lot. The published
    // mismatch must fail the gate even when every other field agrees.
    const harvested: ReferenceSeedSample = {
      ...SAMPLE,
      seed: 'harvest-fixture',
      harvestedCropLots: 7,
      profitCents: 1,
      profitable: true,
      openingNavCents: 1000,
      navCents: 1001,
    };
    const matching = resolveReferenceSampleGate(artifactFor(harvested), [
      harvested,
    ]);
    expect(matching.verdict).toBe('pass');
    const drifted = resolveReferenceSampleGate(
      artifactFor(harvested, { harvestedCropLots: 6 }),
      [harvested],
    );
    expect(drifted.verdict).toBe('fail');
    expect(drifted.reason).toContain('harvestedCropLots');
  });
});

const LENS_SAMPLE: ReferenceLensSample = {
  lens: 'sunlight-day-length-farmer',
  seed: '3',
  deltaCents: 100,
  pass: true,
  carefulHash: 'careful-hash',
  controlHash: 'control-hash',
};

function artifactWithLens(
  lens: Record<string, unknown>,
): Record<string, unknown> {
  return {
    ...artifactFor(SAMPLE),
    lensCounterfactuals: [{ ...LENS_SAMPLE, ...lens }],
  };
}

describe('reference attestation lens samples', () => {
  test('matching lens samples pass alongside the seed samples', () => {
    const gate = resolveReferenceSampleGate(
      artifactWithLens({}),
      [SAMPLE],
      [LENS_SAMPLE],
    );
    expect(gate.verdict).toBe('pass');
    expect(gate.reason).toContain('lens pairs');
  });

  test('a drifted lens delta fails on the lens id', () => {
    const gate = resolveReferenceSampleGate(
      artifactWithLens({ deltaCents: 99 }),
      [SAMPLE],
      [LENS_SAMPLE],
    );
    expect(gate.verdict).toBe('fail');
    expect(gate.reason).toContain(
      'deltaCents (lens sunlight-day-length-farmer)',
    );
  });

  test('a drifted lens hash fails the gate', () => {
    const gate = resolveReferenceSampleGate(
      artifactWithLens({ carefulHash: 'other-hash' }),
      [SAMPLE],
      [LENS_SAMPLE],
    );
    expect(gate.verdict).toBe('fail');
    expect(gate.reason).toContain(
      'carefulHash (lens sunlight-day-length-farmer)',
    );
  });

  test('a lens missing from the artifact is not evaluated', () => {
    const gate = resolveReferenceSampleGate(
      artifactFor(SAMPLE),
      [SAMPLE],
      [LENS_SAMPLE],
    );
    expect(gate.verdict).toBe('not-evaluated');
    expect(gate.reason).toContain(
      'no lens counterfactual for sunlight-day-length-farmer',
    );
  });
});
