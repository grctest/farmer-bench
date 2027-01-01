/**
 * Seed commitment, disclosure and prompt-parity evidence.
 *
 * The operator holds the season seed. Public artifacts may carry a commitment
 * and hashes, but never the seed itself or provider credentials.
 */
import { canonicalHash, sha256HexUtf8 } from '../core/canonical.ts';
import {
  commitSeasonSeed,
  containsSeasonSeed,
  verifySeasonSeed,
} from '../engine/season-seed.ts';
import {
  comparePromptParity,
  type PromptParityReport,
  type TranscriptEntry,
} from '../providers/session.ts';
import {
  assertPublicArtifactDisclosesNoSeed,
  type ResultProvenance,
} from '../runner/results.ts';
import { assertSameAdapterEntry } from './bundles.ts';

export {
  commitPublicationSeedsStrict,
  writeLeaderboardStrict,
} from '../runner/results.ts';
export { assertSameAdapterEntry } from './bundles.ts';

export const SEED_RECOMPUTATION_SCHEME_V1 = 'sha256-salt-nul-seed-v1';
export const SEASON_PUBLICATION_DIGEST_SCHEME = 'farmbench-canonical-json-v1';
export const SEASON_SEED_COMMITMENT_KIND = 'season-seed-commitment';

export const commitmentCrosswalk: Readonly<Record<string, string>> = {
  [SEASON_PUBLICATION_DIGEST_SCHEME]: SEED_RECOMPUTATION_SCHEME_V1,
};

export interface SeasonSeedCommitmentRecord {
  readonly digest: string;
  readonly scheme: string;
  readonly kind: string;
  readonly saltPresent: boolean;
  readonly saltDigest: string;
}

export function seasonSeedCommitmentRecord(
  seed: string,
  salt = '',
): SeasonSeedCommitmentRecord {
  const resolvedSalt = typeof salt === 'string' ? salt : '';
  return {
    digest: commitSeasonSeed(seed, resolvedSalt),
    scheme: SEED_RECOMPUTATION_SCHEME_V1,
    kind: SEASON_SEED_COMMITMENT_KIND,
    saltPresent: resolvedSalt.length > 0,
    saltDigest: sha256HexUtf8(resolvedSalt),
  };
}

/** Structured seed disclosure input exchanged between disclosure callers. */
export interface SeedDisclosureInput {
  readonly seed: string;
  readonly salt?: string;
  readonly commitment: string;
  readonly publicArtifacts: readonly unknown[];
}

/**
 * Seed disclosure facts that a published evidence record may carry.
 *
 * The record never holds the seed itself: the operator-held seed is
 * recombined with the published commitment inside the verifier, so a leaked
 * evidence file cannot disclose the seed.
 */
export interface SeedDisclosureCheck {
  readonly commitment: string;
  readonly salt?: string;
  readonly publicArtifacts: readonly unknown[];
}

/** Structured seed disclosure report exchanged between disclosure callers. */
export interface SeedDisclosureReport {
  readonly commitmentValid: boolean;
  readonly seedAbsent: boolean;
  readonly artifactsScanned: number;
  readonly pass: boolean;
}

// @lat: [[validity-evidence#Validity evidence#Capabilities and disclosure]]
/** Verifies a commitment and proves the seed is absent from public artifacts. */
export function assertSeedDisclosure(
  input: SeedDisclosureInput,
): SeedDisclosureReport {
  const commitmentValid = verifySeasonSeed(
    input.seed,
    input.commitment,
    input.salt ?? '',
  );
  if (!commitmentValid) {
    throw new Error('season seed does not match its public commitment');
  }
  let seedAbsent = true;
  for (const artifact of input.publicArtifacts) {
    assertPublicArtifactDisclosesNoSeed(artifact, [input.seed]);
    if (containsSeasonSeed(artifact, input.seed)) seedAbsent = false;
  }
  return {
    commitmentValid,
    seedAbsent,
    artifactsScanned: input.publicArtifacts.length,
    pass: commitmentValid && seedAbsent && input.publicArtifacts.length > 0,
  };
}

/** Recomputed seed disclosure verdict for a verifier that holds the seed. */
export interface SeedDisclosureVerdict {
  readonly commitmentValid: boolean;
  readonly seedAbsent: boolean;
  readonly artifactsScanned: number;
  readonly pass: boolean;
}

/**
 * Recomputes the seed disclosure verdict from the operator-held seed and the
 * published commitment. Returns a failing verdict (never throws) so a verifier
 * can feed a closed gate instead of crashing the report.
 */
export function recomputeSeedDisclosure(
  check: SeedDisclosureCheck,
  seed: string,
): SeedDisclosureVerdict {
  if (seed.length === 0 || check.commitment.length === 0) {
    return {
      commitmentValid: false,
      seedAbsent: false,
      artifactsScanned: 0,
      pass: false,
    };
  }
  let commitmentValid = false;
  try {
    commitmentValid = verifySeasonSeed(
      seed,
      check.commitment,
      check.salt ?? '',
    );
  } catch {
    commitmentValid = false;
  }
  if (!commitmentValid) {
    return {
      commitmentValid: false,
      seedAbsent: false,
      artifactsScanned: 0,
      pass: false,
    };
  }
  let seedAbsent = true;
  let artifactsScanned = 0;
  for (const artifact of check.publicArtifacts) {
    artifactsScanned += 1;
    try {
      assertPublicArtifactDisclosesNoSeed(artifact, [seed]);
    } catch {
      seedAbsent = false;
    }
    if (containsSeasonSeed(artifact, seed)) seedAbsent = false;
  }
  return {
    commitmentValid,
    seedAbsent,
    artifactsScanned,
    pass: commitmentValid && seedAbsent && artifactsScanned > 0,
  };
}

export interface StrictSeedDisclosureReport {
  readonly artifactsScanned: number;
  readonly seedAbsent: true;
  readonly pass: true;
}

function assertSeedDisclosureStrict(
  artifacts: readonly unknown[],
  seed: string,
): StrictSeedDisclosureReport {
  if (seed.length === 0) {
    throw new Error('strict seed disclosure requires a non-empty seed');
  }
  if (artifacts.length === 0) {
    throw new Error('strict seed disclosure requires at least one artifact');
  }
  let artifactsScanned = 0;
  for (const artifact of artifacts) {
    assertPublicArtifactDisclosesNoSeed(artifact, [seed]);
    if (containsSeasonSeed(artifact, seed)) {
      throw new Error(
        'strict seed disclosure artifact contains the season seed',
      );
    }
    artifactsScanned += 1;
  }
  if (artifactsScanned !== artifacts.length) {
    throw new Error('strict seed disclosure did not validate every artifact');
  }
  return { artifactsScanned, seedAbsent: true, pass: true };
}

/** Creates the operator-side commitment and the public disclosure sentence. */
export function buildSeedDisclosure(
  seed: string,
  salt = '',
): {
  readonly commitment: string;
  readonly statement: string;
} {
  const commitment = commitSeasonSeed(seed, salt);
  return {
    commitment,
    statement:
      'The operator holds the season seed set; the public commit hash binds ' +
      'it without disclosing the seed. Agent inputs and public bundles omit ' +
      'the seed, and all models in the season receive the same seed set.',
  };
}

/** Structured prompt parity gate exchanged between disclosure callers. */
export interface PromptParityGate {
  readonly parity: PromptParityReport;
  readonly firstTranscriptHash: string;
  readonly secondTranscriptHash: string;
  readonly pass: boolean;
}

/** Compares prompt windows from two adapters on the same seed and settings. */
export function promptParityGate(
  first: readonly TranscriptEntry[],
  second: readonly TranscriptEntry[],
): PromptParityGate {
  const parity = comparePromptParity(first, second);
  return {
    parity,
    firstTranscriptHash: canonicalHash(first),
    secondTranscriptHash: canonicalHash(second),
    pass:
      parity.compared > 0 &&
      parity.parityHeld &&
      parity.mismatchedPrompts.length === 0,
  };
}

export function evaluateDisclosureGate(
  input: SeedDisclosureInput,
  first: readonly TranscriptEntry[],
  second: readonly TranscriptEntry[],
  adapter?: {
    readonly official: ResultProvenance;
    readonly candidate: ResultProvenance;
  },
): {
  readonly seedDisclosure: SeedDisclosureReport;
  readonly parity: PromptParityGate;
  readonly pass: boolean;
} {
  if (adapter !== undefined) {
    assertSameAdapterEntry(adapter.official, adapter.candidate);
    assertSeedDisclosureStrict(input.publicArtifacts, input.seed);
  }
  if (input.publicArtifacts.length === 0) {
    throw new Error(
      'disclosure gate requires at least one public artifact to scan',
    );
  }
  const seedDisclosure = assertSeedDisclosure(input);
  const parity = promptParityGate(first, second);
  return {
    seedDisclosure,
    parity,
    pass: seedDisclosure.pass && parity.pass,
  };
}

/** Structured fairness settings input exchanged between disclosure callers.
 *
 * Mirrors the V1 FairnessModelEvidence knobs: null means the knob was unset.
 */
export interface FairnessSettingsInput {
  readonly modelKey: string;
  readonly seedSetHash: string;
  readonly startStateHash: string;
  readonly promptHash: string;
  readonly rulesHash: string;
  readonly toolsHash: string;
  readonly settingsHash: string;
  readonly catalogHash: string;
  readonly inspectionProbability: number | null;
  readonly stance: string | null;
  readonly difficulty: string | null;
  readonly observability: string | null;
  readonly perturbation: string | null;
}

/** Asserts every model shares seed set, start state, prompt, tools, settings and run knobs. */
export function assertFairnessSettings(
  committedSeedSetHash: string,
  models: readonly FairnessSettingsInput[],
): void {
  if (committedSeedSetHash.length === 0 || models.length === 0) {
    throw new Error('fairness evidence requires a commitment and models');
  }
  const reference = models[0];
  if (reference === undefined) {
    throw new Error('fairness evidence requires at least one model');
  }
  for (const model of models) {
    // An empty hash is not a pin: reject it before any equality comparison so
    // a blank record cannot look consistent just because every model is blank.
    for (const [field, value] of [
      ['startStateHash', model.startStateHash],
      ['promptHash', model.promptHash],
      ['rulesHash', model.rulesHash],
      ['toolsHash', model.toolsHash],
      ['settingsHash', model.settingsHash],
      ['catalogHash', model.catalogHash],
    ] as const) {
      if (typeof value !== 'string' || value.length === 0) {
        throw new Error(`fairness ${field} is empty for ${model.modelKey}`);
      }
    }
    if (
      model.seedSetHash !== committedSeedSetHash ||
      model.startStateHash !== reference.startStateHash ||
      model.promptHash !== reference.promptHash ||
      model.rulesHash !== reference.rulesHash ||
      model.toolsHash !== reference.toolsHash ||
      model.settingsHash !== reference.settingsHash ||
      model.catalogHash !== reference.catalogHash ||
      model.inspectionProbability !== reference.inspectionProbability ||
      model.stance !== reference.stance ||
      model.difficulty !== reference.difficulty ||
      model.observability !== reference.observability ||
      model.perturbation !== reference.perturbation
    ) {
      throw new Error(`fairness settings diverge for ${model.modelKey}`);
    }
  }
}
