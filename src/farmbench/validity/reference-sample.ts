import { canonicalHash } from '../core/canonical.ts';
import { COUNTERFACTUAL_LENSES } from '../runner/lifecycle-drivers-environmental.ts';
import {
  runLensCounterfactual,
  selectLensCounterfactualSeed,
} from '../runner/scenario-library.ts';
import { runScriptedFarmYears } from '../runner/scripted.ts';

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
  readonly profitable: boolean;
  readonly profitCents: number;
  readonly navCents: number;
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

export interface PartialReferenceAttestation {
  readonly schemaVersion: 1;
  readonly kind: 'partial_reference_attestation';
  readonly domain: typeof REFERENCE_SAMPLE_DOMAIN;
  readonly coverage: 'partial';
  readonly complete: false;
  readonly ranked: false;
  readonly gate: null;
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
  for (const sampleSeed of seeds) {
    const result = await runScriptedFarmYears(sampleSeed, 1);
    seedSamples.push({
      seed: result.seed,
      profitable: result.score.profitable,
      profitCents: result.score.profitCents,
      navCents: result.navCents,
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
    gate: null,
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
