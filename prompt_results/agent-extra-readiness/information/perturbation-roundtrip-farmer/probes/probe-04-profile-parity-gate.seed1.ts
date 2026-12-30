/**
 * Seed-1 probe: exercise decide/gate behaviour for V12 profile parity.
 * Verifies the gate fails closed with no verifier and distinguishes match
 * from mismatch when a verifier is supplied.
 *
 * Run: bun probe-04-profile-parity-gate.seed1.ts
 */
import {
  evaluateValidityGates,
  type ValidityVerifiers,
} from '../../../../../src/farmbench/validity/gates.ts';
import { commitSeasonSeed } from '../../../../../src/farmbench/engine/season-seed.ts';

const input = {
  seed: 'probe-seed-1',
  commitment: commitSeasonSeed('probe-seed-1'),
  publicArtifacts: ['{"kind":"probe","value":42}'],
};
const first = [{ day: 1, yearIndex: 0, tick: 0, phase: 'morning', round: 0, toolCalls: ['get_observation'], errorCode: null, promptFingerprint: 'a', promptChars: 10, channel: 'text', contextSource: 'default', contextTokens: null, responseChars: 10, toolCallsLog: [] }] as any;
const disclosure = {
  input,
  first,
  second: first,
  profile: { baselineHash: 'h-base', perturbedHash: 'h-base' },
};

const evidence = { v1: undefined, disclosure };
const run = (verifiers: ValidityVerifiers) => {
  try {
    const results = evaluateValidityGates(evidence as any, verifiers);
    const v12 = results.find((r) => r.id === 'V12');
    return { id: v12?.id, pass: v12?.pass, evidence: v12?.evidence };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
};

console.log(
  JSON.stringify(
    {
      seed: '1',
      verifierMissing: run({}),
      parityMatch: run({ verifyProfileParity: () => true }),
      parityMismatch: run({ verifyProfileParity: () => false }),
      mismatchHashes: (() => {
        const evidenceMismatch = {
          disclosure: {
            input,
            first,
            second: first,
            profile: { baselineHash: 'h-base', perturbedHash: 'h-other' },
          },
        };
        const received: unknown[] = [];
        const results = evaluateValidityGates(evidenceMismatch as any, {
          verifyProfileParity: (a: string, b: string) => {
            received.push(a, b);
            return a === b;
          },
        });
        const v12 = results.find((r) => r.id === 'V12');
        return { pass: v12?.pass, evidence: v12?.evidence, received };
      })(),
    },
    null,
    2,
  ),
);
