/**
 * Post-fix probe (seed 1) for the V9 tool-boundary-security audit.
 *
 * Confirms V12 recomputes seed disclosure from the operator-held seed: the
 * published evidence carries only the commitment and the artifacts, and a
 * leaked seed or missing operator seed fails closed.
 */
import { createProductionVerifiers } from '../../../../../src/farmbench/validity/production-verifiers.ts';
import { buildSeedDisclosure } from '../../../../../src/farmbench/validity/disclosure.ts';
import { evaluateValidityGates } from '../../../../../src/farmbench/validity/gates.ts';

const seed = 'v12-probe-seed-1';
const disclosure = buildSeedDisclosure(seed, 'probe-salt');
const transcript = [
  {
    day: 1,
    yearIndex: 0,
    tick: 0,
    phase: 'morning',
    round: 0,
    promptFingerprint: 'fp-a',
    promptChars: 10,
  },
] as never;
const baseEvidence = {
  disclosure: {
    commitment: disclosure.commitment,
    salt: 'probe-salt',
    publicArtifacts: [{ kind: 'leaderboard', rows: [] }],
    first: transcript,
    second: transcript,
    profile: { baselineHash: 'h', perturbedHash: 'h' },
  },
};

const withSeed = await createProductionVerifiers({
  seasonSeed: seed,
  seasonSeedSalt: 'probe-salt',
});
const withoutSeed = await createProductionVerifiers({});
const parityVerifiers = {
  ...withSeed.verifiers,
  // The profile-parity verifier needs two persisted runs; this probe asserts
  // the disclosure recomputation with an explicit matching verifier.
  verifyProfileParity: (baseline: string, perturbed: string) =>
    baseline === perturbed,
};
const v12WithSeed = evaluateValidityGates(baseEvidence, parityVerifiers).find(
  (result) => result.id === 'V12',
);
const v12WithoutSeed = evaluateValidityGates(baseEvidence, {
  ...withoutSeed.verifiers,
  verifyProfileParity: (baseline: string, perturbed: string) =>
    baseline === perturbed,
}).find((result) => result.id === 'V12');
const leakedEvidence = {
  disclosure: {
    ...baseEvidence.disclosure,
    publicArtifacts: [{ leaked: seed }],
  },
};
const v12Leaked = evaluateValidityGates(leakedEvidence, parityVerifiers).find(
  (result) => result.id === 'V12',
);
const evidenceCarriesSeed = JSON.stringify(baseEvidence).includes(seed);

console.log(
  JSON.stringify(
    {
      evidenceCarriesSeed,
      commitment: disclosure.commitment,
      v12WithSeed: { pass: v12WithSeed?.pass, evidence: v12WithSeed?.evidence },
      v12WithoutSeed: {
        pass: v12WithoutSeed?.pass,
        evidence: v12WithoutSeed?.evidence,
      },
      v12Leaked: { pass: v12Leaked?.pass, evidence: v12Leaked?.evidence },
    },
    null,
    2,
  ),
);
