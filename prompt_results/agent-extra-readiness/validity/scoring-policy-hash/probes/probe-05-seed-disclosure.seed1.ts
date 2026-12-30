/**
 * Fixed-seed (seed 1) seed-disclosure probe for the scoring-policy-hash farmer.
 *
 * Stage 7: prove `assertPublicArtifactDisclosesNoSeed` rejects a public artifact
 * that leaks an operator seed, and that a disclosure violation surfaces as a
 * blocking V12 validity-gate status rather than only a thrown error.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/scoring-policy-hash/probes/probe-05-seed-disclosure.seed1.ts
 */
import {
  assertPublicArtifactDisclosesNoSeed,
} from '../../../../../src/farmbench/runner/results.ts';
import { commitSeasonSeed } from '../../../../../src/farmbench/engine/season-seed.ts';
import {
  buildSeedDisclosure,
  evaluateDisclosureGate,
} from '../../../../../src/farmbench/validity/disclosure.ts';
import { evaluateValidityGates } from '../../../../../src/farmbench/validity/gates.ts';

const seed = '1';
const secretSeed = 'operator-secret-seed-4f9c2a';
const commitment = commitSeasonSeed(secretSeed);

function scan(label: string, artifact: unknown, seeds: readonly string[]) {
  try {
    assertPublicArtifactDisclosesNoSeed(artifact, seeds);
    return { label, result: 'accepted' };
  } catch (error) {
    return {
      label,
      result: 'threw',
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

const publicClean = {
  seasonId: 'probe-season',
  commitment,
  seedSetHash: 'abc123',
  note: 'The operator holds the season seed set.',
};
const leakUnderSeedKey = { seasonId: 'probe-season', seed: secretSeed };
const leakUnderUnknownKey = { seasonId: 'probe-season', runToken: secretSeed };
const leakInsideText = {
  seasonId: 'probe-season',
  note: `effective seed ${secretSeed} used for attempt 1`,
};
const leakAsNumber = { seasonId: 'probe-season', attempt: 1 };

const cleanScan = scan('clean artifact', publicClean, [secretSeed]);
const seedKeyScan = scan('seed under private key', leakUnderSeedKey, [secretSeed]);
const unknownKeyScan = scan(
  'seed under unknown key (value shape)',
  leakUnderUnknownKey,
  [secretSeed],
);
const textScan = scan('seed inside free text', leakInsideText, [secretSeed]);
const emptySeedSetScan = scan('empty seed set', leakUnderUnknownKey, []);
const shortSeedScan = scan('short seed "1" against attempt number', leakAsNumber, [
  seed,
]);

const transcript = [
  {
    day: 0,
    yearIndex: 0,
    tick: 0,
    phase: 'morning',
    round: 0,
    promptFingerprint: 'fingerprint-0',
    promptChars: 100,
  },
];

const disclosureInput = (artifact: unknown) => ({
  seed: secretSeed,
  commitment,
  publicArtifacts: [artifact],
});

let gateOnLeak: string;
try {
  evaluateDisclosureGate(
    disclosureInput(leakUnderUnknownKey),
    transcript,
    transcript,
  );
  gateOnLeak = 'accepted';
} catch (error) {
  gateOnLeak = `threw: ${error instanceof Error ? error.message : String(error)}`;
}

const gatesOnLeak = evaluateValidityGates(
  {
    disclosure: {
      input: disclosureInput(leakUnderUnknownKey),
      first: transcript,
      second: transcript,
    },
  } as any,
  {},
);
const v12OnLeak = gatesOnLeak.find((gate) => gate.id === 'V12');

const cleanGate = evaluateDisclosureGate(
  disclosureInput(publicClean),
  transcript,
  transcript,
);

const output = {
  seed,
  secretSeed,
  commitment,
  statement: buildSeedDisclosure(secretSeed).statement,
  scans: {
    clean: cleanScan,
    seedKey: seedKeyScan,
    unknownKey: unknownKeyScan,
    freeText: textScan,
    emptySeedSet: emptySeedSetScan,
    shortSeedValueCollision: shortSeedScan,
  },
  disclosureGate: {
    leakThrows: gateOnLeak,
    cleanPasses: cleanGate.pass,
    cleanSeedAbsent: cleanGate.seedDisclosure.seedAbsent,
  },
  validityGate: {
    v12OnLeak: v12OnLeak ?? null,
  },
};

console.log(JSON.stringify(output, null, 2));
