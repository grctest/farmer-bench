/**
 * Fixed-seed (seed 1) probe for the V9 tool-boundary-security farmer audit.
 *
 * Stage 6: are assertSeedDisclosure and promptParityGate reachable from a
 * release path, and what does the conditional V12 gate do with them?
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/v9-tool-boundary-security/probes/probe-06-seed-disclosure.seed1.ts
 */
import { commitSeasonSeed } from '../../../../../src/farmbench/engine/season-seed.ts';
import type { TranscriptEntry } from '../../../../../src/farmbench/providers/session.ts';
import {
  assertSeedDisclosure,
  evaluateDisclosureGate,
  promptParityGate,
} from '../../../../../src/farmbench/validity/disclosure.ts';
import { validityReleaseReport } from '../../../../../src/farmbench/validity/gates.ts';
import { createProductionVerifiers } from '../../../../../src/farmbench/validity/production-verifiers.ts';

const seed = '1';
const commitment = commitSeasonSeed(seed, '');
const publicArtifact = { kind: 'leaderboard', rows: [] };

const entry = (fingerprint: string): TranscriptEntry => ({
  day: 1,
  yearIndex: 0,
  tick: 0,
  phase: 'morning',
  round: 0,
  promptFingerprint: fingerprint,
  promptChars: 100,
});

let leakOutcome = 'no-throw';
try {
  assertSeedDisclosure({
    seed,
    commitment,
    publicArtifacts: [{ kind: 'leak', seed }],
  });
} catch (error) {
  leakOutcome = error instanceof Error ? error.message : String(error);
}
let leakGateOutcome = 'no-throw';
try {
  evaluateDisclosureGate(
    { seed, commitment, publicArtifacts: [{ kind: 'leak', seed }] },
    [entry('a')],
    [entry('a')],
  );
} catch (error) {
  leakGateOutcome = error instanceof Error ? error.message : String(error);
}

const clean = assertSeedDisclosure({
  seed,
  commitment,
  publicArtifacts: [publicArtifact],
});
const parity = promptParityGate([entry('a')], [entry('a')]);
const parityMismatch = promptParityGate([entry('a')], [entry('b')]);
const disclosureInput = {
  seed,
  commitment,
  publicArtifacts: [publicArtifact],
};
const gateResult = evaluateDisclosureGate(
  disclosureInput,
  [entry('a')],
  [entry('a')],
);
const production = await createProductionVerifiers();

const disclosureSection = {
  input: disclosureInput,
  first: [entry('a')],
  second: [entry('a')],
  profile: { baselineHash: 'b1', perturbedHash: 'b2' },
};

const withoutDisclosure = validityReleaseReport(
  {
    v9: {
      declaredToolsOnly: true,
      forbiddenCapabilities: [],
      exposedSecrets: [],
    },
  },
  production.verifiers,
);
const withDisclosureNoProfileVerifier = validityReleaseReport(
  {
    v9: {
      declaredToolsOnly: true,
      forbiddenCapabilities: [],
      exposedSecrets: [],
    },
    disclosure: disclosureSection,
  },
  production.verifiers,
);

const out = {
  clean: clean,
  seedLeakAssertThrew: leakOutcome,
  seedLeakGateThrew: leakGateOutcome,
  parity: { pass: parity.pass, compared: parity.parity.compared },
  parityMismatch: { pass: parityMismatch.pass },
  gateResultPass: gateResult.pass,
  productionHasProfileParityVerifier:
    production.verifiers.verifyProfileParity !== undefined,
  productionHasDisclosureVerifier: false,
  v12WithoutDisclosureSection: withoutDisclosure.results.find(
    (r) => r.id === 'V12',
  ),
  v12WithDisclosureSection: withDisclosureNoProfileVerifier.results.find(
    (r) => r.id === 'V12',
  ),
  publishableWithoutDisclosure: withoutDisclosure.publishable,
  publishableWithDisclosure: withDisclosureNoProfileVerifier.publishable,
};

console.log(JSON.stringify(out, null, 2));
