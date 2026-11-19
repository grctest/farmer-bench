/** Deterministic herd disease, vaccination and quarantine mechanics. */

import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { HerdDiseaseState, HerdState } from './state/types.ts';

// @lat: [[livestock-systems#Livestock systems#Disease and health]]
/** Provisional pathogens used by the disease model. */
export const HERD_PATHOGENS = [
  'respiratory',
  'enteric',
  'mastitis',
  'lameness',
] as const;

/** Named herd pathogen variant used across livestock disease. */
export type HerdPathogen = (typeof HERD_PATHOGENS)[number];

/** Returns true when the herd is under a movement/sale quarantine. */
export function herdQuarantined(herd: HerdState): boolean {
  return herd.disease?.quarantined === true;
}

/** Advances one herd's disease state and rolls a new infection at Night. */
export function advanceHerdDisease(
  herd: HerdState,
  input: {
    readonly seed: string;
    readonly day: number;
    readonly yearIndex: number;
    readonly phase: string;
    readonly densityRatio: number;
    readonly ranging: boolean;
    /** Optional hygiene/carcass multiplier from the predation seam. */
    readonly introductionMultiplier?: number;
  },
): { readonly herd: HerdState; readonly newInfection: HerdPathogen | null } {
  const current = herd.disease;
  if (current !== undefined) {
    const daysRemaining = current.daysRemaining - 1;
    if (daysRemaining <= 0) {
      const { disease: _disease, ...rest } = herd;
      return { herd: rest, newInfection: null };
    }
    return {
      herd: {
        ...herd,
        disease: {
          ...current,
          daysRemaining,
          severity: Math.max(0.1, current.severity - 0.01),
        },
      },
      newInfection: null,
    };
  }
  const vaccinations = herd.vaccinations ?? [];
  const vaccinationCoverage = Math.min(1, vaccinations.length * 0.25);
  const density = Math.max(0, Math.min(2, input.densityRatio));
  const housingRisk = input.ranging ? 0.4 : 1;
  const annualRisk =
    0.02 *
    housingRisk *
    (0.5 + density) *
    (1 - vaccinationCoverage) *
    Math.max(1, input.introductionMultiplier ?? 1);
  const dailyRisk = 1 - (1 - annualRisk) ** (1 / 365);
  const draw = uniform(
    input.seed,
    'livestock',
    input.day,
    rngPhaseCoordinate(input.yearIndex, input.phase, 'disease', herd.id),
    0,
  );
  if (draw >= dailyRisk) return { herd, newInfection: null };
  const pathogen =
    HERD_PATHOGENS[
      Math.abs(input.day + herd.id.length) % HERD_PATHOGENS.length
    ] ?? 'respiratory';
  const disease: HerdDiseaseState = {
    pathogen,
    severity: 0.3,
    daysRemaining: 14,
    quarantined: true,
  };
  return { herd: { ...herd, disease }, newInfection: pathogen };
}

/** Adds a one-year vaccination record, bounded to the most recent five. */
export function vaccinateHerd(
  herd: HerdState,
  pathogen: string,
  clock: { readonly day: number; readonly yearIndex: number },
): HerdState {
  const expiresDay = clock.day;
  const expiresYearIndex = clock.yearIndex + 1;
  const record = {
    pathogen,
    yearIndex: clock.yearIndex,
    day: clock.day,
    expiresDay,
    expiresYearIndex,
  };
  return {
    ...herd,
    vaccinations: [...(herd.vaccinations ?? []), record].slice(-5),
  };
}

/** Clears an active disease and quarantine; a vet visit still charges a fee. */
export function clearHerdDisease(herd: HerdState): HerdState {
  if (herd.disease === undefined) return herd;
  const { disease: _disease, ...rest } = herd;
  return rest;
}
