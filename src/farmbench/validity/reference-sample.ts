import { canonicalHash } from '../core/canonical.ts';
import { COUNTERFACTUAL_LENSES } from '../runner/lifecycle-drivers-environmental.ts';
import {
  runLensCounterfactual,
  selectLensCounterfactualSeed,
} from '../runner/scenario-library.ts';
import { runScriptedFarmYears } from '../runner/scripted.ts';

// @lat: [[season-workflows#Season workflows#Reports]]
export const REFERENCE_SAMPLE_DOMAIN =
  'farmbench-partial-reference-attestation-v1';

export interface ReferenceSampleInput {
  readonly seeds: readonly string[];
  readonly lensIds: readonly string[];
  readonly committedArtifact: unknown;
  readonly generatedAt?: string;
}

export interface ReferenceSeedSample {
  readonly seed: string;
  readonly outcome: string;
  readonly profitable: boolean;
  readonly profitCents: number;
  readonly openingNavCents: number;
  readonly navCents: number;
  readonly harvestedCropLots: number;
  readonly finalHash: string;
}

export interface ReferenceLensSample {
  readonly lens: string;
  readonly seed: string;
  readonly deltaCents: number;
  readonly pass: boolean;
  readonly carefulHash: string;
  readonly controlHash: string;
}

/** The resolved V5 verdict this attestation reached, never an implicit null. */
export interface ReferenceSampleGate {
  readonly verdict: 'pass' | 'fail' | 'not-evaluated';
  readonly reason: string;
}

export interface PartialReferenceAttestation {
  readonly schemaVersion: 1;
  readonly kind: 'partial_reference_attestation';
  readonly domain: typeof REFERENCE_SAMPLE_DOMAIN;
  readonly coverage: 'partial';
  readonly complete: false;
  readonly ranked: false;
  readonly gate: ReferenceSampleGate;
  readonly generatedAt: string;
  readonly generatedAtCallerSupplied: boolean;
  readonly seedSamples: readonly ReferenceSeedSample[];
  readonly lensSamples: readonly ReferenceLensSample[];
  readonly committedArtifactFingerprint: string;
  readonly fingerprint: string;
}

const MAX_SAMPLE_SEEDS = 3;
const MAX_SAMPLE_LENSES = 5;

export function assertReferenceSampleBounds(input: ReferenceSampleInput): void {
  const { seeds, lensIds } = input;
  if (seeds.length > MAX_SAMPLE_SEEDS) {
    throw new RangeError('reference sample seeds must be at most three');
  }
  if (lensIds.length > MAX_SAMPLE_LENSES) {
    throw new RangeError('reference sample lenses must be at most five');
  }
  if (seeds.some((seed) => seed.trim().length === 0)) {
    throw new RangeError('reference sample seeds must not be blank');
  }
  if (lensIds.some((lens) => lens.trim().length === 0)) {
    throw new RangeError('reference sample lens ids must not be blank');
  }
  if (new Set(seeds).size !== seeds.length) {
    throw new RangeError('reference sample seeds must be unique');
  }
  if (new Set(lensIds).size !== lensIds.length) {
    throw new RangeError('reference sample lens ids must be unique');
  }
  if (
    input.committedArtifact === undefined ||
    input.committedArtifact === null
  ) {
    throw new TypeError(
      'reference sample requires a caller-supplied committed artifact',
    );
  }
  if (
    input.generatedAt !== undefined &&
    Number.isNaN(Date.parse(input.generatedAt))
  ) {
    throw new RangeError('reference sample generatedAt must be a valid date');
  }
}

export function partialReferenceFingerprint(payload: {
  readonly committedArtifact: unknown;
  readonly seedSamples: readonly ReferenceSeedSample[];
  readonly lensSamples: readonly ReferenceLensSample[];
}): string {
  return canonicalHash({
    domain: REFERENCE_SAMPLE_DOMAIN,
    kind: 'partial_reference_attestation',
    version: 1,
    ...payload,
  });
}

/** Artifact fields compared field by field, with the key each records under. */
const COMPARED_FIELDS: readonly (readonly [
  keyof ReferenceSeedSample,
  string,
])[] = [
  ['finalHash', 'finalHash'],
  ['outcome', 'outcome'],
  ['openingNavCents', 'openingNavCents'],
  ['navCents', 'terminalNavCents'],
  ['profitCents', 'profitCents'],
  ['harvestedCropLots', 'harvestedCropLots'],
];

function recordedAttempt(
  committedArtifact: unknown,
  seed: string,
): Record<string, unknown> | undefined {
  if (typeof committedArtifact !== 'object' || committedArtifact === null) {
    return undefined;
  }
  const attempts = (committedArtifact as { attempts?: unknown }).attempts;
  if (!Array.isArray(attempts)) return undefined;
  return attempts.find(
    (entry): entry is Record<string, unknown> =>
      typeof entry === 'object' &&
      entry !== null &&
      (entry as { seed?: unknown }).seed === seed,
  );
}

/** Lens fields compared field by field, with the key each records under. */
const COMPARED_LENS_FIELDS: readonly (readonly [
  keyof ReferenceLensSample,
  string,
])[] = [
  ['deltaCents', 'deltaCents'],
  ['pass', 'pass'],
  ['carefulHash', 'carefulHash'],
  ['controlHash', 'controlHash'],
];

function recordedLens(
  committedArtifact: unknown,
  lens: string,
): Record<string, unknown> | undefined {
  if (typeof committedArtifact !== 'object' || committedArtifact === null) {
    return undefined;
  }
  const lenses = (committedArtifact as { lensCounterfactuals?: unknown })
    .lensCounterfactuals;
  if (!Array.isArray(lenses)) return undefined;
  return lenses.find(
    (entry): entry is Record<string, unknown> =>
      typeof entry === 'object' &&
      entry !== null &&
      (entry as { lens?: unknown }).lens === lens,
  );
}

/** Resolves the attestation's gate verdict by comparing every recorded artifact field with its recomputed sample. */
export function resolveReferenceSampleGate(
  committedArtifact: unknown,
  seedSamples: readonly ReferenceSeedSample[],
  lensSamples: readonly ReferenceLensSample[] = [],
): ReferenceSampleGate {
  if (seedSamples.length === 0) {
    return {
      verdict: 'not-evaluated',
      reason: 'no reference seed samples were collected',
    };
  }
  const drifts: string[] = [];
  for (const sample of seedSamples) {
    const recorded = recordedAttempt(committedArtifact, sample.seed);
    if (recorded === undefined) {
      return {
        verdict: 'not-evaluated',
        reason: `committed artifact records no attempt for seed ${sample.seed}`,
      };
    }
    for (const [field, recordedKey] of COMPARED_FIELDS) {
      if (recorded[recordedKey] !== sample[field]) {
        drifts.push(`${field} (seed ${sample.seed})`);
      }
    }
    if (recorded['profitable'] !== sample.profitable) {
      drifts.push(`profitable (seed ${sample.seed})`);
    }
  }
  for (const sample of lensSamples) {
    const recorded = recordedLens(committedArtifact, sample.lens);
    if (recorded === undefined) {
      return {
        verdict: 'not-evaluated',
        reason: `committed artifact records no lens counterfactual for ${sample.lens}`,
      };
    }
    for (const [field, recordedKey] of COMPARED_LENS_FIELDS) {
      if (recorded[recordedKey] !== sample[field]) {
        drifts.push(`${field} (lens ${sample.lens})`);
      }
    }
  }
  if (drifts.length > 0) {
    return {
      verdict: 'fail',
      reason: `recorded and recomputed values drift: ${drifts.join(', ')}`,
    };
  }
  return {
    verdict: 'pass',
    reason: `${seedSamples.length} sampled attempts match the committed artifact on finalHash, outcome, NAV, profit, harvested lots and profitability${lensSamples.length > 0 ? `; ${lensSamples.length} sampled lens pairs match deltaCents, pass and both terminal hashes` : ''}; no profitability floor is applied`,
  };
}

export async function collectPartialReferenceEvidence(
  input: ReferenceSampleInput,
): Promise<PartialReferenceAttestation> {
  assertReferenceSampleBounds(input);
  const seed = input.seeds[0] ?? (await selectLensCounterfactualSeed());
  const seeds = input.seeds.length > 0 ? input.seeds : [seed];
  const lensIds =
    input.lensIds.length > 0
      ? input.lensIds
      : COUNTERFACTUAL_LENSES.slice(0, MAX_SAMPLE_LENSES).map(
          (spec) => spec.id,
        );
  const seedSamples: ReferenceSeedSample[] = [];
  const artifactAllFields =
    typeof input.committedArtifact === 'object' &&
    input.committedArtifact !== null &&
    (input.committedArtifact as { allFields?: unknown }).allFields === true;
  for (const sampleSeed of seeds) {
    const result = await runScriptedFarmYears(
      sampleSeed,
      1,
      'dispatcher',
      undefined,
      { allFields: artifactAllFields },
    );
    seedSamples.push({
      seed: result.seed,
      outcome: result.score.outcome,
      profitable: result.score.profitable,
      profitCents: result.score.profitCents,
      openingNavCents: result.score.opening.total,
      navCents: result.navCents,
      harvestedCropLots: result.harvestedCropLots,
      finalHash: result.finalHash,
    });
  }
  const lensSamples: ReferenceLensSample[] = [];
  for (const lensId of lensIds) {
    const result = await runLensCounterfactual(lensId, seed);
    lensSamples.push({
      lens: result.lens,
      seed: result.seed,
      deltaCents: result.deltaCents,
      pass: result.pass,
      carefulHash: result.carefulHash,
      controlHash: result.controlHash,
    });
  }
  const committedArtifactFingerprint = canonicalHash({
    domain: REFERENCE_SAMPLE_DOMAIN,
    committed: input.committedArtifact,
  });
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  return {
    schemaVersion: 1,
    kind: 'partial_reference_attestation',
    domain: REFERENCE_SAMPLE_DOMAIN,
    coverage: 'partial',
    complete: false,
    ranked: false,
    gate: resolveReferenceSampleGate(
      input.committedArtifact,
      seedSamples,
      lensSamples,
    ),
    generatedAt,
    generatedAtCallerSupplied: input.generatedAt !== undefined,
    seedSamples,
    lensSamples,
    committedArtifactFingerprint,
    fingerprint: partialReferenceFingerprint({
      committedArtifact: input.committedArtifact,
      seedSamples,
      lensSamples,
    }),
  };
}
