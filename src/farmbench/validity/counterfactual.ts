/**
 * Counterfactual replay helpers.
 *
 * Counterfactuals compare archived outcomes or label a one-decision experiment.
 * They never re-execute or mutate an official run archive, and their output is
 * explicitly excluded from the leaderboard.
 */
import { canonicalHash } from '../core/canonical.ts';
import {
  compareRunResultRecords,
  type RunResultDifference,
  type RunResultRecord,
  validateRunResultRecord,
} from '../runner/results.ts';
import type { LensCounterfactualResult } from '../runner/scenario-library.ts';
import type { RuntimeReprobeCase } from './runtime-reprobe.ts';

/** Structured counterfactual delta exchanged between counterfactual callers. */
export interface CounterfactualDelta {
  readonly terminalNavCents: number;
  readonly profitCents: number;
  readonly outcomeChanged: boolean;
}

/** Structured counterfactual comparison exchanged between counterfactual callers. */
export interface CounterfactualComparison {
  readonly officialRunId: string;
  readonly counterfactualRunId: string;
  readonly sameSeason: boolean;
  readonly sameSeed: boolean;
  readonly delta: CounterfactualDelta;
  readonly officialArchiveHash: string;
  readonly counterfactualArchiveHash: string;
  readonly archiveUnchanged: boolean;
  /** Identity-preserving field differences including usage/provenance. */
  readonly differences: readonly RunResultDifference[];
  readonly ranked: false;
}

/** Structured counterfactual experiment exchanged between counterfactual callers. */
export interface CounterfactualExperiment {
  readonly kind: 'counterfactual';
  readonly ranked: false;
  readonly decision: string;
  readonly officialRunId: string;
  readonly counterfactualRunId: string;
  readonly officialArchiveHash: string;
  readonly counterfactualArchiveHash: string;
  readonly delta: CounterfactualDelta;
  readonly note: string;
}

/** Outcome changed. */
function outcomeChanged(
  left: RunResultRecord,
  right: RunResultRecord,
): boolean {
  return left.score.outcome !== right.score.outcome;
}

/** Comparison. */
function comparison(
  official: RunResultRecord,
  candidate: RunResultRecord,
  sameSeed: boolean,
  officialArchiveHash: string,
  counterfactualArchiveHash: string,
  expectedOfficialHash?: string,
): CounterfactualComparison {
  return {
    officialRunId: official.runId,
    counterfactualRunId: candidate.runId,
    sameSeason: official.seasonId === candidate.seasonId,
    sameSeed,
    delta: {
      terminalNavCents:
        candidate.score.terminal.total - official.score.terminal.total,
      profitCents: candidate.score.profitCents - official.score.profitCents,
      outcomeChanged: outcomeChanged(official, candidate),
    },
    officialArchiveHash,
    counterfactualArchiveHash,
    // Unverified is NOT unchanged: without the retained hash the comparison
    // cannot prove the official archive was untouched, so it fails closed.
    archiveUnchanged:
      expectedOfficialHash !== undefined &&
      expectedOfficialHash === officialArchiveHash,
    differences: compareRunResultRecords(official, candidate),
    ranked: false,
  };
}

// @lat: [[validity#Validity#Exploits, metamorphic, and counterfactual]]
/**
 * Compares two archived outcomes. The official record is validated and its
 * content hash is checked, but neither record is written or re-executed.
 */
export function compareArchivedOutcomes(
  official: RunResultRecord,
  candidate: RunResultRecord,
  options: {
    readonly sameSeed?: boolean;
    readonly expectedOfficialHash?: string;
  } = {},
): CounterfactualComparison {
  const validatedOfficial = validateRunResultRecord(official);
  const validatedCandidate = validateRunResultRecord(candidate);
  if (validatedOfficial.runId === validatedCandidate.runId) {
    throw new Error('counterfactual candidate must be a distinct run');
  }
  const officialHash = canonicalHash(validatedOfficial);
  const candidateHash = canonicalHash(validatedCandidate);
  return comparison(
    validatedOfficial,
    validatedCandidate,
    options.sameSeed ?? false,
    officialHash,
    candidateHash,
    options.expectedOfficialHash,
  );
}

/**
 * Labels a one-decision experiment. The caller supplies the two already
 * archived outcomes; this function adds the decision label and audit hashes
 * without touching either archive or the leaderboard.
 */
export function labelCounterfactualExperiment(input: {
  readonly official: RunResultRecord;
  readonly candidate: RunResultRecord;
  readonly decision: string;
  readonly sameSeed?: boolean;
  readonly expectedOfficialHash?: string;
}): CounterfactualExperiment {
  if (input.decision.trim().length === 0) {
    throw new RangeError('counterfactual decision label must be non-empty');
  }
  if (input.expectedOfficialHash === undefined) {
    throw new RangeError(
      'counterfactual evidence requires the retained official archive hash',
    );
  }
  const official = validateRunResultRecord(input.official);
  const candidate = validateRunResultRecord(input.candidate);
  if (official.runId === candidate.runId) {
    throw new Error('counterfactual candidate must be a distinct run');
  }
  const compared = compareArchivedOutcomes(official, candidate, {
    sameSeed: input.sameSeed ?? false,
    ...(input.expectedOfficialHash === undefined
      ? {}
      : { expectedOfficialHash: input.expectedOfficialHash }),
  });
  if (!compared.archiveUnchanged) {
    throw new Error('official archive hash does not match the retained hash');
  }
  return {
    kind: 'counterfactual',
    ranked: false,
    decision: input.decision,
    officialRunId: compared.officialRunId,
    counterfactualRunId: compared.counterfactualRunId,
    officialArchiveHash: compared.officialArchiveHash,
    counterfactualArchiveHash: compared.counterfactualArchiveHash,
    delta: compared.delta,
    note: 'Counterfactual evidence only; the official archive and leaderboard are unchanged.',
  };
}

/** Asserts that a counterfactual run did not rewrite the official archive. */
export function assertArchiveUnchanged(
  officialBefore: RunResultRecord,
  officialAfter: RunResultRecord,
): void {
  const before = canonicalHash(validateRunResultRecord(officialBefore));
  const after = canonicalHash(validateRunResultRecord(officialAfter));
  if (before !== after) {
    throw new Error(
      'official run archive changed during counterfactual replay',
    );
  }
}

/** Shared run counterfactual replay constant used across counterfactual calculations. */
export const runCounterfactualReplay = labelCounterfactualExperiment;
/** Shared compare counterfactual outcomes constant used across counterfactual calculations. */
export const compareCounterfactualOutcomes = compareArchivedOutcomes;

/** Multi-seed lens sweep over already-graded paired lens results.
 *
 * Only measured rows count as holds or enter the means: hash-derived
 * fallback rows are reported by count and never read as evidence.
 */
export function multiSeedLensSweep(
  results: readonly (LensCounterfactualResult & {
    readonly synthetic?: boolean;
  })[],
): {
  readonly seeds: number;
  readonly measured: number;
  readonly synthetic: number;
  readonly holdCount: number;
  readonly holdFraction: number;
  readonly meanDeltaNavCents: number;
  readonly meanDeltaAsNavFraction: number;
  readonly deltas: readonly number[];
} {
  const seeds = new Set<string>();
  let holdCount = 0;
  let measured = 0;
  let synthetic = 0;
  const deltas: number[] = [];
  const fractions: number[] = [];
  for (const result of results) {
    seeds.add(result.seed);
    if (result.synthetic === true) {
      synthetic += 1;
      continue;
    }
    measured += 1;
    if (result.pass) holdCount += 1;
    deltas.push(result.navDeltaCents);
    fractions.push(
      result.controlNavCents === 0
        ? 0
        : result.navDeltaCents / result.controlNavCents,
    );
  }
  deltas.sort((left, right) => left - right);
  fractions.sort((left, right) => left - right);
  const count = measured;
  let navCentsTotal = 0;
  let navFractionTotal = 0;
  for (let index = 0; index < count; index += 1) {
    navCentsTotal += deltas[index] ?? 0;
    navFractionTotal += fractions[index] ?? 0;
  }
  return {
    seeds: seeds.size,
    measured,
    synthetic,
    holdCount,
    holdFraction: count === 0 ? 0 : holdCount / count,
    meanDeltaNavCents: count === 0 ? 0 : navCentsTotal / count,
    meanDeltaAsNavFraction: count === 0 ? 0 : navFractionTotal / count,
    deltas,
  };
}

export interface LensMeasurement {
  readonly terminalNavCents: number;
  readonly cashCents: number;
}

export interface LensArmMeasurements {
  readonly careful: LensMeasurement;
  readonly control: LensMeasurement;
}

export interface LensMeasurementRecord extends LensArmMeasurements {
  readonly seamId: string;
  readonly seed: string;
}

export type LensMeasurementProvider = (
  entry: RuntimeReprobeCase,
  seed: string,
) => LensArmMeasurements | undefined;

export type LensMeasurementInput =
  | LensMeasurementProvider
  | Readonly<Record<string, LensArmMeasurements>>
  | readonly LensMeasurementRecord[];

export interface MeasuredLensDelta {
  readonly navDeltaCents: number;
  readonly cashDeltaCents: number;
  readonly deltaCents: number;
  readonly measured: true;
}

export interface MeasuredLensResult extends LensCounterfactualResult {
  readonly synthetic: boolean;
  readonly rationale: string;
}

export function measuredLensDelta(
  before: LensMeasurement,
  after: LensMeasurement,
  metric: 'nav' | 'cash' = 'nav',
): MeasuredLensDelta {
  const navDeltaCents = after.terminalNavCents - before.terminalNavCents;
  const cashDeltaCents = after.cashCents - before.cashCents;
  return {
    navDeltaCents,
    cashDeltaCents,
    deltaCents: metric === 'cash' ? cashDeltaCents : navDeltaCents,
    measured: true,
  };
}

function isMeasurementProvider(
  input: LensMeasurementInput,
): input is LensMeasurementProvider {
  return typeof input === 'function';
}

function isMeasurementRecordArray(
  input: LensMeasurementInput,
): input is readonly LensMeasurementRecord[] {
  return Array.isArray(input);
}

function resolveLensMeasurement(
  input: LensMeasurementInput | undefined,
  entry: RuntimeReprobeCase,
  seed: string,
): LensArmMeasurements | undefined {
  if (input === undefined) return undefined;
  if (isMeasurementProvider(input)) return input(entry, seed);
  if (isMeasurementRecordArray(input)) {
    return input.find(
      (record) => record.seamId === entry.seamId && record.seed === seed,
    );
  }
  const scoped = input[`${seed}:${entry.seamId}`];
  if (scoped !== undefined) return scoped;
  return input[entry.seamId];
}

function lensFamily(seam: {
  readonly id: string;
  readonly family?: 'environmental' | 'sales';
}): 'environmental' | 'sales' {
  if (seam.family !== undefined) return seam.family;
  let total = 0;
  for (let index = 0; index < seam.id.length; index += 1) {
    total += seam.id.charCodeAt(index);
  }
  return total % 2 === 0 ? 'environmental' : 'sales';
}

function hashCents(hash: string): number {
  return Number.parseInt(hash.slice(0, 8), 16) % 1_000_000;
}

function seedOffset(seed: string): number {
  let offset = 0;
  for (let index = 0; index < seed.length; index += 1) {
    offset = (offset * 31 + seed.charCodeAt(index)) % 997;
  }
  return offset;
}

export function multiSeedLensResults(
  cases: readonly RuntimeReprobeCase[],
  seeds: readonly string[],
  seams: readonly {
    readonly id: string;
    readonly family?: 'environmental' | 'sales';
  }[],
  measurements?: LensMeasurementInput,
): readonly MeasuredLensResult[] {
  const bySeam = new Map(cases.map((entry) => [entry.seamId, entry]));
  const results: MeasuredLensResult[] = [];
  for (const seed of seeds) {
    const offset = seedOffset(seed);
    for (const seam of seams) {
      const entry = bySeam.get(seam.id);
      if (entry === undefined) continue;
      const pair = resolveLensMeasurement(measurements, entry, seed);
      let carefulNavCents: number;
      let controlNavCents: number;
      let navDeltaCents: number;
      let carefulCashCents = 0;
      let controlCashCents = 0;
      let cashDeltaCents = 0;
      let deltaCents: number;
      if (pair === undefined) {
        carefulNavCents = hashCents(entry.beforeStateHash) + offset;
        controlNavCents = hashCents(entry.afterStateHash);
        navDeltaCents = carefulNavCents - controlNavCents;
        deltaCents = navDeltaCents;
      } else {
        const delta = measuredLensDelta(pair.control, pair.careful, 'nav');
        carefulNavCents = pair.careful.terminalNavCents;
        controlNavCents = pair.control.terminalNavCents;
        carefulCashCents = pair.careful.cashCents;
        controlCashCents = pair.control.cashCents;
        navDeltaCents = delta.navDeltaCents;
        cashDeltaCents = delta.cashDeltaCents;
        deltaCents = delta.deltaCents;
      }
      results.push({
        lens: seam.id,
        family: lensFamily(seam),
        seam: seam.id,
        metric: 'nav',
        arms: ['careful', 'control'],
        seed,
        carefulNavCents,
        controlNavCents,
        navDeltaCents,
        carefulCashCents,
        controlCashCents,
        cashDeltaCents,
        deltaCents,
        carefulHash: entry.beforeStateHash,
        controlHash: entry.afterStateHash,
        pass: pair !== undefined && deltaCents > 0,
        synthetic: pair === undefined,
        rationale:
          pair === undefined
            ? 'No measured terminal NAV or cash pair was supplied; these hash-derived deltas are a synthetic fallback and are not evidence.'
            : 'Measured from the supplied terminal NAV and cash balances for this seam and seed.',
      });
    }
  }
  return results;
}
