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
  const days = parsed['days'];
  const years = parsed['years'];
  const attempts = parsed['attempts'];
  if (
    days !== DAYS_PER_CROP_YEAR ||
    years !== 1 ||
    !Array.isArray(attempts) ||
    attempts.length === 0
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
    attemptsHash: canonicalHash({
      domain: 'farmbench-reference-attempts-v1',
      attempts: attemptHashes.sort((first, second) =>
        first.seed < second.seed ? -1 : first.seed > second.seed ? 1 : 0,
      ),
    }),
  };
}
