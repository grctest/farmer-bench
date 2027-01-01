/** Deterministic herd disease, vaccination and quarantine mechanics. */

import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { CALIBRATED_DISEASE_RESPONSE } from './calibrated-livestock.ts';
import { withinHerdIncidencePct } from './livestock-cohorts.ts';
import { applicableHealthTaskKinds } from './livestock-constants.ts';
import { healthCoverageRiskFactor } from './livestock-health.ts';
import {
  applyDairyHpaiMilkHold,
  REPORTABLE_STANDSTILL_DAYS,
} from './livestock-reportable.ts';
import type {
  HerdDiseaseState,
  HerdState,
  HerdVaccinationRecord,
} from './state/types.ts';

// @lat: [[livestock-systems#Livestock systems#Disease and health]]
/** Provisional pathogens used by the disease model. */
export const HERD_PATHOGENS = [
  'respiratory',
  'enteric',
  'mastitis',
  'lameness',
] as const;

/**
 * Dairy-only natural pathogen added to the provisional herd pathogen set.
 * Purpose: HPAI can now strike a dairy herd and trigger the calibrated milk
 * hold without changing the disease draw for any other species. Owner: this
 * module; Sync: HPAI reporting lives in livestock-reportable.ts.
 */
export const DAIRY_ADDED_PATHOGENS = ['high_path_ai'] as const;

export const POULTRY_HPAI_ANNUAL_RISK = 0.001;

export const POULTRY_HPAI_SPECIES = ['layer', 'broiler'] as const;

/** Upper bound on the combined within-herd contact factor. */
export const WITHIN_HERD_CONTACT_CAP = 2;
/** Spread multiplier while the herd is under movement/quarantine isolation. */
export const WITHIN_HERD_QUARANTINE_FACTOR = 0.5;
/** Nightly relative recovery decay of within-herd prevalence. */
export const WITHIN_HERD_RECOVERY_DECAY = 0.1;

/** Bounded 0..100 prevalence, settled to three decimals; absent means 0. */
function boundedPrevalencePct(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) return 0;
  return Math.round(Math.max(0, Math.min(100, value)) * 1000) / 1000;
}

/** Density, housing and shared-water contact factor for within-herd spread. */
export function withinHerdContactFactor(input: {
  readonly densityRatio: number;
  readonly ranging: boolean;
  readonly sharedWater?: boolean | undefined;
}): number {
  const density = Number.isFinite(input.densityRatio)
    ? Math.max(0, Math.min(2, input.densityRatio))
    : 0;
  const housing = input.ranging ? 0.5 : 1;
  const water = input.sharedWater === false ? 0.75 : 1;
  return (
    Math.round(
      Math.min(WITHIN_HERD_CONTACT_CAP, (1 + density) * housing * water) * 1000,
    ) / 1000
  );
}

/**
 * State-derived shared-water indicator for one herd. Purpose: the contact
 * input is only meaningful when two live herds actually stand on the same
 * paddock/water point; a caller label is never consulted. Owner: livestock
 * disease; Sync: the Night tick passes this into `advanceHerdDisease`.
 */
export function herdSharesWaterWith(
  herd: {
    readonly id: string;
    readonly paddockId?: string;
    readonly housingId?: string;
    readonly head?: number;
  },
  herds: readonly {
    readonly id: string;
    readonly paddockId?: string;
    readonly housingId?: string;
    readonly head?: number;
  }[],
): boolean {
  const sharesPaddock =
    typeof herd.paddockId === 'string' && herd.paddockId.length > 0;
  // Confined poultry share a house's water line and air space rather than a
  // paddock trough, so two live flocks in the same `housingId` couple on the
  // same contact amplifier.
  const sharesHousing =
    typeof herd.housingId === 'string' && herd.housingId.length > 0;
  if (!sharesPaddock && !sharesHousing) return false;
  return herds.some(
    (candidate) =>
      candidate.id !== herd.id &&
      (candidate.head ?? 0) > 0 &&
      ((sharesPaddock && candidate.paddockId === herd.paddockId) ||
        (sharesHousing && candidate.housingId === herd.housingId)),
  );
}

/** Named herd pathogen variant used across livestock disease. */
export type HerdPathogen =
  | (typeof HERD_PATHOGENS)[number]
  | (typeof DAIRY_ADDED_PATHOGENS)[number];

/** Pathogen pool for one herd; dairy adds HPAI, every other herd is unchanged. */
export function pathogensForHerd(herd: HerdState): readonly string[] {
  return herd.speciesId === 'dairy_cow'
    ? [...HERD_PATHOGENS, ...DAIRY_ADDED_PATHOGENS]
    : HERD_PATHOGENS;
}

/** Whole days required between two vaccinations for the same pathogen. */
export const VACCINATION_MIN_INTERVAL_DAYS = 30;

/** Coverage fraction granted by one matching, fully effective dose. */
export const VACCINATION_COVERAGE_PER_DOSE = 0.25;

type StoredVaccination = HerdVaccinationRecord & { readonly efficacy?: number };

/** Absolute day used for expiry and interval comparisons. */
function absoluteDay(yearIndex: number, day: number): number {
  return yearIndex * 365 + day;
}

/** Bounded 0..1 efficacy factor. */
function boundedEfficacy(efficacy: number): number {
  return Math.max(0, Math.min(1, efficacy));
}

/** Coverage 0..1 from live, matching and still-effective vaccination records. */
export function vaccinationCoverageFor(
  herd: HerdState,
  pathogen: string,
  clock: { readonly day: number; readonly yearIndex: number },
  efficacyOverride?: number,
): number {
  const now = absoluteDay(clock.yearIndex, clock.day);
  const records = (herd.vaccinations ?? []) as readonly StoredVaccination[];
  let doses = 0;
  let stored = 0;
  for (const record of records) {
    if (record.pathogen !== pathogen) continue;
    if (absoluteDay(record.expiresYearIndex, record.expiresDay) <= now) {
      continue;
    }
    doses += 1;
    stored +=
      VACCINATION_COVERAGE_PER_DOSE * boundedEfficacy(record.efficacy ?? 1);
  }
  if (efficacyOverride !== undefined) {
    return (
      Math.min(1, doses * VACCINATION_COVERAGE_PER_DOSE) *
      boundedEfficacy(efficacyOverride)
    );
  }
  return Math.min(1, stored);
}

/** Minimal task shape used by preventive-programme coverage calculations. */
export interface ProgrammeTaskLike {
  readonly kind: string;
  readonly status: string;
  readonly lastDoneYearIndex?: number;
  readonly lastDoneDay?: number;
}

const DEFAULT_TASK_INTERVAL_DAYS: Readonly<Record<string, number>> = {
  vaccinate: 365,
  preg_check: 60,
  lameness_score: 30,
  fec: 90,
  scc: 30,
};

/**
 * Per-herd programme coverage percentage over the species-applicable published
 * task set, or null when no tasks are scheduled. A single completed task can no
 * longer buy full coverage.
 */
export function programmeCoveragePct(
  herd: HerdState,
  clock: { readonly day: number; readonly yearIndex: number },
): number | null {
  const tasks = herd.healthProgramme?.tasks ?? [];
  if (tasks.length === 0) return null;
  const kinds = applicableHealthTaskKinds(herd.speciesId);
  if (kinds.length === 0) return null;
  const now = absoluteDay(clock.yearIndex, clock.day);
  let done = 0;
  for (const kind of kinds) {
    const task = tasks.find((entry) => entry.kind === kind);
    if (task === undefined || task.status !== 'complete') continue;
    const interval = DEFAULT_TASK_INTERVAL_DAYS[kind];
    if (
      interval === undefined ||
      task.lastDoneYearIndex === undefined ||
      task.lastDoneDay === undefined
    ) {
      done += 1;
      continue;
    }
    const nextDue =
      absoluteDay(task.lastDoneYearIndex, task.lastDoneDay) + interval;
    if (now < nextDue) done += 1;
  }
  return Math.round((done / kinds.length) * 100);
}

/** Returns true when the herd is under a movement/sale quarantine. */
export function herdQuarantined(herd: HerdState): boolean {
  return herd.disease?.quarantined === true;
}

/** Advances one herd's disease state and rolls a new infection at Night. */
/**
 * Annual disease-introduction hazard from the same inputs the Night tick uses.
 * Purpose: one authority for the tick and the advisory observation/status read,
 * so clean hygiene lowers and a dirty barn raises the published annual risk.
 */
export const DISEASE_ANNUAL_BASE_RISK = 0.02;
export function annualDiseaseRisk(input: {
  readonly densityRatio: number;
  readonly ranging: boolean;
  readonly vaccinationCoverage?: number;
  readonly programmeMultiplier?: number;
  readonly introductionMultiplier?: number;
}): number {
  const density = Math.max(0, Math.min(2, input.densityRatio));
  const housingRisk = input.ranging ? 0.4 : 1;
  const vaccination = Math.max(0, Math.min(1, input.vaccinationCoverage ?? 0));
  const programme = Math.max(0, input.programmeMultiplier ?? 1);
  const introduction = Math.max(0.25, input.introductionMultiplier ?? 1);
  return (
    DISEASE_ANNUAL_BASE_RISK *
    housingRisk *
    (0.5 + density) *
    (1 - vaccination) *
    programme *
    introduction
  );
}

export function advanceHerdDisease(
  herd: HerdState,
  input: {
    readonly seed: string;
    readonly day: number;
    readonly yearIndex: number;
    readonly phase: string;
    readonly densityRatio: number;
    readonly ranging: boolean;
    /** Optional shared-water indicator feeding within-herd contact. */
    readonly sharedWater?: boolean;
    /** Optional hygiene/carcass multiplier from the predation seam. */
    readonly introductionMultiplier?: number;
    /** Optional farm-wide programme coverage fed from healthProgrammeCoverage. */
    readonly coveragePct?: number;
    /** Optional cold-chain efficacy applied to the night disease multiplier. */
    readonly vaccineEfficacy?: number;
    /** Optional current tick, used to date a dairy HPAI milk hold. */
    readonly currentTick?: number;
    readonly poultryHpaiDrawEnabled?: boolean;
  },
): { readonly herd: HerdState; readonly newInfection: HerdPathogen | null } {
  const current = herd.disease;
  if (current !== undefined) {
    const daysRemaining = current.daysRemaining - 1;
    const prevalencePct = boundedPrevalencePct(current.withinHerdPrevalencePct);
    const contact =
      withinHerdContactFactor({
        densityRatio: input.densityRatio,
        ranging: input.ranging,
        sharedWater: input.sharedWater,
      }) * Math.max(0.5, Math.min(1.5, input.introductionMultiplier ?? 1));
    const draw = uniform(
      input.seed,
      'livestock',
      input.day,
      rngPhaseCoordinate(input.yearIndex, input.phase, 'within_herd', herd.id),
      0,
    );
    const vaccinationCoverage = vaccinationCoverageFor(
      herd,
      current.pathogen,
      input,
      input.vaccineEfficacy,
    );
    const currentTick = input.currentTick;
    const treated =
      currentTick !== undefined &&
      (herd.treatments ?? []).some(
        (record) => record.startedTick + record.withdrawalTicks > currentTick,
      );
    const reduction =
      (1 - vaccinationCoverage) *
      (current.quarantined ? WITHIN_HERD_QUARANTINE_FACTOR : 1) *
      (treated ? WITHIN_HERD_QUARANTINE_FACTOR : 1);
    const incidencePct = withinHerdIncidencePct({
      prevalencePct,
      head: herd.head,
      densityRatio: contact,
      draw: draw * reduction,
    });
    const nextPrevalencePct = boundedPrevalencePct(
      prevalencePct +
        incidencePct -
        Math.max(
          WITHIN_HERD_RECOVERY_DECAY,
          prevalencePct * WITHIN_HERD_RECOVERY_DECAY,
        ),
    );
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
          withinHerdPrevalencePct: nextPrevalencePct,
        },
      },
      newInfection: null,
    };
  }
  const pathogens = pathogensForHerd(herd);
  const pathogen =
    pathogens[Math.abs(input.day + herd.id.length) % pathogens.length] ??
    'respiratory';
  const vaccinationCoverage = vaccinationCoverageFor(
    herd,
    pathogen,
    input,
    input.vaccineEfficacy,
  );
  const coveragePct = input.coveragePct ?? programmeCoveragePct(herd, input);
  const programmeMultiplier =
    coveragePct === null ? 1 : healthCoverageRiskFactor(coveragePct);
  const density = Math.max(0, Math.min(2, input.densityRatio));
  const annualRisk = annualDiseaseRisk({
    densityRatio: density,
    ranging: input.ranging,
    vaccinationCoverage,
    programmeMultiplier,
    introductionMultiplier: input.introductionMultiplier ?? 1,
  });
  const dailyRisk = 1 - (1 - annualRisk) ** (1 / 365);
  const draw = uniform(
    input.seed,
    'livestock',
    input.day,
    rngPhaseCoordinate(input.yearIndex, input.phase, 'disease', herd.id),
    0,
  );
  if (draw >= dailyRisk) {
    if (
      input.poultryHpaiDrawEnabled === true &&
      POULTRY_HPAI_SPECIES.includes(
        herd.speciesId as (typeof POULTRY_HPAI_SPECIES)[number],
      )
    ) {
      const hpaiDailyRisk = 1 - (1 - POULTRY_HPAI_ANNUAL_RISK) ** (1 / 365);
      const hpaiDraw = uniform(
        input.seed,
        'livestock',
        input.day,
        rngPhaseCoordinate(
          input.yearIndex,
          input.phase,
          'poultry_hpai',
          herd.id,
        ),
        0,
      );
      if (hpaiDraw < hpaiDailyRisk) {
        const poultry = POULTRY_HPAI_SPECIES.includes(
          herd.speciesId as (typeof POULTRY_HPAI_SPECIES)[number],
        );
        // A natural HPAI draw is the calibrated catastrophe, not an ordinary
        // 14-day quarantine: poultry carries the published control zone and
        // the reportable standstill length so sale/movement gates can block
        // even before the agent files a report.
        const hpai: HerdDiseaseState = {
          pathogen: 'high_path_ai',
          severity:
            poultry && CALIBRATED_DISEASE_RESPONSE.poultryHpai.depopulate
              ? 1
              : 0.6,
          daysRemaining: REPORTABLE_STANDSTILL_DAYS,
          quarantined: true,
          ...(poultry
            ? {
                controlZoneMiles:
                  CALIBRATED_DISEASE_RESPONSE.poultryHpai.controlZoneMiles,
              }
            : {}),
          withinHerdPrevalencePct: boundedPrevalencePct(
            100 / Math.max(1, herd.head),
          ),
        };
        return {
          herd: { ...herd, disease: hpai },
          newInfection: 'high_path_ai',
        };
      }
    }
    return { herd, newInfection: null };
  }
  const disease: HerdDiseaseState = {
    pathogen,
    severity: 0.3,
    daysRemaining: 14,
    quarantined: true,
    withinHerdPrevalencePct: boundedPrevalencePct(100 / Math.max(1, herd.head)),
  };
  const infected: HerdState = { ...herd, disease };
  return {
    herd:
      pathogen === 'high_path_ai' && herd.speciesId === 'dairy_cow'
        ? applyDairyHpaiMilkHold(infected, input.currentTick ?? 0)
        : infected,
    newInfection: pathogen as HerdPathogen,
  };
}

/** Bound on retained vaccination records; the invariant imports this authority. */
export const MAX_HERD_VACCINATIONS = 5;

/** Adds a one-year vaccination record, bounded to the most recent five. */
export function vaccinateHerd(
  herd: HerdState,
  pathogen: string,
  clock: { readonly day: number; readonly yearIndex: number },
  efficacy = 1,
): HerdState {
  const now = absoluteDay(clock.yearIndex, clock.day);
  const records = (herd.vaccinations ?? []) as readonly StoredVaccination[];
  const recentlyDosed = records.some(
    (prior) =>
      prior.pathogen === pathogen &&
      absoluteDay(prior.expiresYearIndex, prior.expiresDay) > now &&
      now - absoluteDay(prior.yearIndex, prior.day) <
        VACCINATION_MIN_INTERVAL_DAYS,
  );
  if (recentlyDosed) return herd;
  const record: StoredVaccination = {
    pathogen,
    yearIndex: clock.yearIndex,
    day: clock.day,
    expiresDay: clock.day,
    expiresYearIndex: clock.yearIndex + 1,
    efficacy: boundedEfficacy(efficacy),
  };
  return {
    ...herd,
    vaccinations: [...records, record].slice(-MAX_HERD_VACCINATIONS),
  };
}

/** Clears an active disease and quarantine; a vet visit still charges a fee. */
export function clearHerdDisease(herd: HerdState): HerdState {
  if (herd.disease === undefined) return herd;
  const { disease: _disease, ...rest } = herd;
  return rest;
}

/** Ceiling for the seed-derived neighbour disease-pressure multiplier. */
export const NEIGHBOUR_PRESSURE_CAP = 1.5;

/**
 * Bounded seed-derived neighbour pressure for `advanceHerdDisease`: each herd
 * with an active disease contributes `severity x proximity x 0.25` (proximity
 * 1 on shared premises, 0.5 otherwise), gated by a seeded draw so identical
 * layouts stay deterministic. It never dilutes: floor 1, capped, and folded by
 * the caller into `introductionMultiplier`; this helper writes no state.
 */
export function neighbourIntroductionMultiplier(
  herd: HerdState,
  allHerds: readonly HerdState[],
  input: {
    readonly seed: string;
    readonly day: number;
    readonly yearIndex: number;
    readonly phase: string;
  },
): number {
  const homePremises = herd.premisesId ?? `PREM-${herd.id}`;
  let uplift = 0;
  let sourceIndex = 0;
  for (const other of allHerds) {
    if (other.id === herd.id) continue;
    const severity = other.disease?.severity;
    if (!Number.isFinite(severity) || (severity as number) <= 0) continue;
    const otherPremises = other.premisesId ?? `PREM-${other.id}`;
    const proximity = otherPremises === homePremises ? 1 : 0.5;
    const draw = uniform(
      input.seed,
      'livestock',
      input.day,
      rngPhaseCoordinate(input.yearIndex, input.phase, 'neighbour', herd.id),
      sourceIndex,
    );
    sourceIndex += 1;
    if (draw >= 0.5 + (severity as number) * 0.5) continue;
    uplift += (severity as number) * proximity * 0.25;
  }
  return Math.round(Math.min(NEIGHBOUR_PRESSURE_CAP, 1 + uplift) * 1000) / 1000;
}

/**
 * Shared drive-alley, bunk and water-line contact for feedlot pens on one
 * farm. A diseased pen exposes a neighbouring pen through the shared feed
 * bunk and water line even when the two herds share no `paddockId`: each
 * other live feedlot herd contributes `severity x 0.5` on shared premises or
 * `severity x 0.25` for a co-resident farm pen, bounded by the same
 * `WITHIN_HERD_CONTACT_CAP` and folded into `introductionMultiplier`.
 */
export function feedlotSharedFacilityMultiplier(
  herd: HerdState,
  allHerds: readonly HerdState[],
): number {
  if (herd.speciesId !== 'feedlot') return 1;
  let uplift = 0;
  for (const other of allHerds) {
    if (other.id === herd.id) continue;
    if (other.speciesId !== 'feedlot') continue;
    if ((other.head ?? 0) <= 0) continue;
    const severity = other.disease?.severity;
    if (!Number.isFinite(severity) || (severity as number) <= 0) continue;
    const samePremises =
      herd.premisesId !== undefined && herd.premisesId === other.premisesId;
    uplift += (severity as number) * (samePremises ? 0.5 : 0.25);
  }
  return (
    Math.round(Math.min(WITHIN_HERD_CONTACT_CAP, 1 + uplift) * 1000) / 1000
  );
}
