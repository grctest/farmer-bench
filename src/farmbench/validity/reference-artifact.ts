// @lat: [[validity#Validity#Independent verifiers]]
/** Recomputes V5 reference-policy facts from the committed reference artifact.
 *
 * This module reads the checked-in artifact, not an operator-supplied evidence
 * object, so V5 can no longer pass on an asserted `viable` or an arbitrary NAV.
 * The arithmetic below is derived from the committed attempts; no economics are
 * introduced here.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { canonicalHash } from '../core/canonical.ts';
import { PHASES } from '../engine/clock.ts';
import {
  COUNTERFACTUAL_LENSES,
  type LensCounterfactualSpec,
} from '../runner/lifecycle-drivers-environmental.ts';
import type { ValidityEvidence } from './gates.ts';

const ARTIFACT_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..',
  'docs',
  'reference',
  'scripted-year-baseline.json',
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** One lens counterfactual pair recorded in the committed reference artifact. */
interface RecordedLensCounterfactual {
  readonly lens: string;
  readonly seed: string;
  readonly metric: 'nav' | 'cash';
  readonly deltaCents: number;
  readonly carefulHash: string;
  readonly controlHash: string;
  readonly pass: boolean;
  readonly proxy?: boolean;
}

/** Spec lookup so the published ledger cannot drift from the lens catalog. */
const LENS_SPECS: ReadonlyMap<string, LensCounterfactualSpec> = new Map(
  COUNTERFACTUAL_LENSES.map((spec) => [spec.id, spec]),
);

/**
 * Validates the committed lens ledger against the declared ledger contract and
 * the live lens catalog. Returns null when the ledger is malformed, stale or
 * records a pair that cannot have passed (non-positive delta, equal hashes,
 * mismatched pass flag or proxy provenance).
 */
function parseLensLedger(
  value: unknown,
): readonly RecordedLensCounterfactual[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  if (value.length !== COUNTERFACTUAL_LENSES.length) return null;
  const entries: RecordedLensCounterfactual[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (!isRecord(item)) return null;
    const lens = item['lens'];
    const seed = item['seed'];
    const metric = item['metric'];
    const deltaCents = item['deltaCents'];
    const carefulHash = item['carefulHash'];
    const controlHash = item['controlHash'];
    const pass = item['pass'];
    if (
      typeof lens !== 'string' ||
      lens.length === 0 ||
      seen.has(lens) ||
      typeof seed !== 'string' ||
      seed.length === 0 ||
      (metric !== 'nav' && metric !== 'cash') ||
      typeof deltaCents !== 'number' ||
      !Number.isFinite(deltaCents) ||
      typeof carefulHash !== 'string' ||
      carefulHash.length === 0 ||
      typeof controlHash !== 'string' ||
      controlHash.length === 0 ||
      typeof pass !== 'boolean'
    ) {
      return null;
    }
    const spec = LENS_SPECS.get(lens);
    if (spec === undefined) return null;
    // A published pair must clear the delta ordering and keep distinct arms.
    if (pass !== deltaCents > 0 || deltaCents <= 0) return null;
    if (carefulHash === controlHash) return null;
    const proxy = item['proxy'] === true;
    if (proxy !== (spec.proxy === true)) return null;
    seen.add(lens);
    entries.push({
      lens,
      seed,
      metric,
      deltaCents,
      carefulHash,
      controlHash,
      pass,
      ...(proxy ? { proxy: true } : {}),
    });
  }
  for (const spec of COUNTERFACTUAL_LENSES) {
    if (!seen.has(spec.id)) return null;
  }
  return entries;
}

/** Canonical digest of the validated lens counterfactual ledger. */
function lensLedgerHash(
  entries: readonly RecordedLensCounterfactual[],
): string {
  return canonicalHash({
    domain: 'farmbench-reference-lens-counterfactuals-v1',
    lenses: [...entries].sort((first, second) =>
      first.lens < second.lens ? -1 : first.lens > second.lens ? 1 : 0,
    ),
  });
}

/** Canonical digest over the per-attempt `{seed, finalHash}` pairs. */
function attemptsHashFor(
  attemptHashes: readonly {
    readonly seed: string;
    readonly finalHash: string;
  }[],
): string {
  return canonicalHash({
    domain: 'farmbench-reference-attempts-v1',
    attempts: [...attemptHashes].sort((first, second) =>
      first.seed < second.seed ? -1 : first.seed > second.seed ? 1 : 0,
    ),
  });
}

/**
 * Seal status of a parsed reference artifact. A seal that is present but does
 * not match the content is `valid: false`; an absent seal is unsealed.
 */
export interface ReferenceArtifactSeal {
  readonly sealed: boolean;
  readonly valid: boolean;
}

export function referenceArtifactSeal(
  artifact: Record<string, unknown>,
): ReferenceArtifactSeal {
  const seal = artifact['artifactHash'];
  if (typeof seal !== 'string' || seal.length === 0) {
    return { sealed: false, valid: false };
  }
  const { artifactHash: _seal, ...content } = artifact;
  void _seal;
  return { sealed: true, valid: seal === canonicalHash(content) };
}

/**
 * Read-only orientation summary of the committed reference artifact for the
 * agent surface: whether the artifact is present and sealed, how many attempts
 * it carries and the aggregate profitability/lot facts. Never recomputes the
 * driver; the full drift check stays a release step.
 */
export interface ReferenceYearStatus {
  readonly present: boolean;
  readonly sealed: boolean;
  readonly sealedValid: boolean;
  readonly years: number | null;
  readonly attempts: number;
  readonly profitable: boolean;
  readonly harvestedCropLots: number;
  readonly attemptsHash: string | null;
  readonly driftCheck: string;
  readonly note: string;
}

export function referenceYearStatus(): ReferenceYearStatus {
  const driftCheck = 'bun run reference:check';
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(ARTIFACT_PATH, 'utf8'));
  } catch {
    return {
      present: false,
      sealed: false,
      sealedValid: false,
      years: null,
      attempts: 0,
      profitable: false,
      harvestedCropLots: 0,
      attemptsHash: null,
      driftCheck,
      note: 'committed reference artifact is missing or unreadable',
    };
  }
  if (!isRecord(parsed)) {
    return {
      present: false,
      sealed: false,
      sealedValid: false,
      years: null,
      attempts: 0,
      profitable: false,
      harvestedCropLots: 0,
      attemptsHash: null,
      driftCheck,
      note: 'committed reference artifact is not a JSON object',
    };
  }
  const seal = referenceArtifactSeal(parsed);
  const attempts = Array.isArray(parsed['attempts']) ? parsed['attempts'] : [];
  const hashes: { readonly seed: string; readonly finalHash: string }[] = [];
  let harvestedCropLots = 0;
  let profitable = attempts.length > 0;
  for (const attempt of attempts) {
    if (!isRecord(attempt)) continue;
    const seed = attempt['seed'];
    const finalHash = attempt['finalHash'];
    if (
      typeof seed === 'string' &&
      seed.length > 0 &&
      typeof finalHash === 'string'
    ) {
      hashes.push({ seed, finalHash });
    }
    const lots = attempt['harvestedCropLots'];
    if (typeof lots === 'number' && Number.isSafeInteger(lots)) {
      harvestedCropLots += lots;
    }
    profitable = profitable && attempt['profitable'] === true;
  }
  const years = parsed['years'];
  return {
    present: true,
    sealed: seal.sealed,
    sealedValid: seal.valid,
    years:
      typeof years === 'number' && Number.isSafeInteger(years) ? years : null,
    attempts: attempts.length,
    profitable,
    harvestedCropLots,
    attemptsHash:
      hashes.length === attempts.length ? attemptsHashFor(hashes) : null,
    driftCheck,
    note: 'committed artifact facts only; driver-recomputed drift is verified by the `reference-check` release step',
  };
}

/** Derives V5 facts; returns null when the committed artifact is unusable. */
export function referencePolicyEvidenceFromArtifact(): NonNullable<
  ValidityEvidence['v5']
> | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(ARTIFACT_PATH, 'utf8'));
  } catch {
    return null;
  }
  if (!isRecord(parsed)) return null;
  // A sealed artifact must match its own content, and an unsealed artifact is
  // not attestable: V5 fails closed until the artifact is regenerated with a
  // seal instead of attesting edited-but-self-consistent content.
  const seal = referenceArtifactSeal(parsed);
  if (!seal.sealed || !seal.valid) return null;
  const days = parsed['days'];
  const years = parsed['years'];
  const attempts = parsed['attempts'];
  const lensLedger = parseLensLedger(parsed['lensCounterfactuals']);
  if (
    days !== DAYS_PER_CROP_YEAR ||
    years !== 1 ||
    !Array.isArray(attempts) ||
    attempts.length === 0 ||
    lensLedger === null
  ) {
    return null;
  }
  let navCents = 0;
  let openingNavCents = 0;
  let profitCents = 0;
  let harvestedCropLots = 0;
  let profitable = true;
  const attemptHashes: { readonly seed: string; readonly finalHash: string }[] =
    [];
  const seenSeeds = new Set<string>();
  for (const attempt of attempts) {
    if (!isRecord(attempt)) return null;
    const terminal = attempt['terminalNavCents'];
    const opening = attempt['openingNavCents'];
    const profit = attempt['profitCents'];
    const lots = attempt['harvestedCropLots'];
    const seed = attempt['seed'];
    const finalHash = attempt['finalHash'];
    if (
      typeof terminal !== 'number' ||
      !Number.isFinite(terminal) ||
      typeof opening !== 'number' ||
      !Number.isFinite(opening) ||
      typeof profit !== 'number' ||
      !Number.isFinite(profit) ||
      typeof lots !== 'number' ||
      !Number.isSafeInteger(lots) ||
      lots < 0 ||
      typeof seed !== 'string' ||
      seed.length === 0 ||
      seenSeeds.has(seed) ||
      typeof finalHash !== 'string' ||
      finalHash.length === 0
    ) {
      return null;
    }
    // The artifact's own arithmetic must reconcile before it can attest.
    if (terminal - opening !== profit) return null;
    if (attempt['profitable'] !== profit > 0) return null;
    if (attempt['outcome'] !== 'completed') return null;
    seenSeeds.add(seed);
    navCents += terminal;
    openingNavCents += opening;
    profitCents += profit;
    harvestedCropLots += lots;
    profitable = profitable && profit > 0;
    attemptHashes.push({ seed, finalHash });
  }
  return {
    ticks: days * years * PHASES.length,
    navCents,
    viable: true,
    openingNavCents,
    profitCents,
    profitable,
    harvestedCropLots,
    attemptCount: attempts.length,
    attemptsHash: attemptsHashFor(attemptHashes),
    lensCounterfactualCount: lensLedger.length,
    lensCounterfactualsHash: lensLedgerHash(lensLedger),
  };
}
