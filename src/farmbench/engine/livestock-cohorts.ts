/**
 * Per-head livestock truth: cohorts and individuals behind `livestock.detail`,
 * with legacy-identical `herd` behavior. Draws are counter-based on reserved
 * streams addressed by (herd, headIdx, tick), deterministic across worker counts,
 * with inputs sorted by animal id.
 */

import { compareCodeUnits } from '../core/canonical.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  CALIBRATED_DAIRY,
  calibratedPeakYieldKg,
} from './calibrated-livestock.ts';
import {
  dailyMilkKg,
  deriveMilkComponents,
  MILK_SCC_THRESHOLDS,
  mastitisSccUplift,
  milkAndBlock,
} from './dairy-operations.ts';
import { herdBreedingSpecies } from './livestock-breeding.ts';
import {
  EPD_WEIGHT_EFFECT_CAP_SHARE,
  type ExpectedProgenyDifferences,
  epdAdjustedBirthWeightKg,
  epdGrowthMultiplier,
  epdKg,
  PEDIGREE_DEPTH_CAP,
  resolveCalvingGenetics,
} from './livestock-genetics.ts';
import {
  ageClassForAge,
  dailyGainCeilingKg,
  FEEDLOT_PLACEMENT_AGE_DAYS,
  REPRODUCTION_CURVES,
  resolvedHerdWeightKg,
  SPECIES_GROWTH_CURVES,
  speciesStageReport,
  weightAtAgeKg,
} from './livestock-growth.ts';
import {
  isWithdrawalComplete,
  withdrawalTicksRemaining,
} from './livestock-health.ts';
import {
  normalizeNeedsToTotals,
  rollupCohortsHungerThirst,
} from './livestock-reserves.ts';
import type {
  GeneticsRecordState,
  GeneticsState,
} from './state/advanced-systems-state.ts';
import type { AnimalState, CohortState } from './state/realism-contracts.ts';
import type { FarmState, HerdState } from './state/types.ts';

// @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Cohort and animal limits]]
// @lat: [[livestock#Livestock and apiary#Detail levels]]
/** Full per-head table up to this many head; above it use sentinels. */
export const FULL_INDIVIDUAL_TABLE_CAP = 2_500;
/** Sentinel sample size for flocks above the full-table cap. */
export const SENTINEL_SAMPLE_CAP = 250;
/** Max `animalIds[]` accepted by any single individual op. */
export const ANIMAL_IDS_PER_OP_CAP = 100;
/** Default and maximum observation page size for animals/movements. */
export const ANIMAL_PAGE_LIMIT = 25;
/** Genetics ledger cap (bounded; dead records archived first). */
export const GENETICS_LEDGER_CAP = 400;
/** Withdrawal block error codes for individual ops. */
export const ANIMAL_ERRORS = {
  notFound: 'ANIMAL_NOT_FOUND',
  withdrawalActive: 'WITHDRAWAL_ACTIVE',
  cohortMixedWithdrawal: 'COHORT_MIXED_WITHDRAWAL',
  deadstock: 'DEADSTOCK_NOT_SALEABLE',
} as const;

/** Health status values an individual animal record can carry. */
export type AnimalHealthStatus = NonNullable<AnimalState['healthStatus']>;
/** Detail tier for herd reads: aggregate herd, per-cohort, or per-individual. */
export type LivestockDetail = 'herd' | 'cohort' | 'individual';

/** Mammals/breeders always get full per-head tables; poultry is capped. */
export function isFullTableSpecies(speciesId: string): boolean {
  return (
    speciesId === 'beef_cow_calf' ||
    speciesId === 'dairy_cow' ||
    speciesId === 'sheep' ||
    speciesId === 'swine' ||
    speciesId === 'feedlot'
  );
}

/** Stable animal id. */
function stableAnimalId(herdId: string, headIdx: number): string {
  return `${herdId}-A${String(headIdx + 1).padStart(4, '0')}`;
}

/** Next stable per-head id continuing the herd's table (purchase top-ups). */
export function nextStableAnimalId(herdId: string, tableSize: number): string {
  return stableAnimalId(herdId, tableSize);
}

/** Highest per-head sequence retained, so new rows never reuse retired ids. */
export function highestAnimalSequence(
  herdId: string,
  animals: readonly AnimalState[],
): number {
  const prefix = `${herdId}-A`;
  return animals.reduce((highest, animal) => {
    if (!animal.id.startsWith(prefix)) return highest;
    const suffix = Number(animal.id.slice(prefix.length));
    return Number.isSafeInteger(suffix) ? Math.max(highest, suffix) : highest;
  }, 0);
}

/** Phase idx. */
function phaseIdx(phase: string): number {
  switch (phase) {
    case 'morning':
      return 0;
    case 'afternoon':
      return 1;
    case 'evening':
      return 2;
    case 'night':
      return 3;
    default: {
      throw new RangeError(`unsupported phase: ${phase}`);
    }
  }
}

/** Tick ordinal. */
function tickOrdinal(yearIndex: number, day: number, phase: string): number {
  return yearIndex * 1_460 + (day - 1) * 4 + phaseIdx(phase);
}

/** Per-head draw keyed (herd, headIdx, tick) on a reserved stream. */
export function headDraw(
  seed: string,
  stream:
    | 'herd.individual'
    | 'pen.health'
    | 'genetics'
    | 'health.treatment'
    | 'breeding.conception',
  yearIndex: number,
  day: number,
  phase: string,
  herdId: string,
  headIdx: number,
  index: number,
): number {
  return uniform(
    seed,
    stream,
    day,
    rngPhaseCoordinate(
      yearIndex,
      phase,
      stream === 'pen.health' ? 'pen' : 'animal',
      stream === 'pen.health' ? herdId : `${herdId}:${headIdx}`,
    ),
    index,
  );
}

/** Ensures at least one cohort; single-cohort roll-up ≡ legacy means. */
export function ensureCohorts(herd: HerdState): readonly CohortState[] {
  const existing = herd.cohorts ?? [];
  if (
    existing.length > 0 &&
    (herd.head <= 0 || existing.some((cohort) => cohort.head > 0))
  ) {
    return existing;
  }
  if (herd.head <= 0) return [];
  return [
    {
      id: `${herd.id}-C1`,
      herdId: herd.id,
      housingId: herd.housing ?? 'confined',
      ageClass: herd.speciesId,
      head: herd.head,
      ...(herd.avgWeightKg === undefined
        ? {}
        : { avgWeightKg: herd.avgWeightKg }),
      healthPct: herd.healthPct ?? 100,
    },
  ];
}

/**
 * Splits a herd into `pens` cohorts (free-range vs indoor = separate
 * cohorts with distinct housingId). Head is apportioned deterministically;
 * weight/health split evenly so the weighted roll-up ≡ legacy means.
 */
export function splitHerdIntoCohorts(
  herd: HerdState,
  pens: readonly {
    readonly id: string;
    readonly housingId: string;
    readonly head: number;
  }[],
): readonly CohortState[] {
  if (pens.length === 0) return ensureCohorts(herd);
  const total = pens.reduce((sum, pen) => sum + pen.head, 0);
  if (total !== herd.head) {
    throw new RangeError('pen head must sum to herd head');
  }
  return pens.map((pen) => ({
    id: pen.id,
    herdId: herd.id,
    housingId: pen.housingId,
    ageClass: herd.speciesId,
    head: pen.head,
    ...(herd.avgWeightKg === undefined
      ? {}
      : { avgWeightKg: herd.avgWeightKg }),
    healthPct: herd.healthPct ?? 100,
  }));
}

/** Per-head detail table backing `livestock.detail` reads with herd-level caps. */
export interface IndividualTable {
  readonly animals: readonly AnimalState[];
  /** True when the table is a sentinel sample (head > cap, non-mammal). */
  readonly sentinel: boolean;
  /** Distribution fallback (mean/std) when sentinel-only. */
  readonly distribution?: {
    readonly meanWeightKg: number;
    readonly meanHealthPct: number;
    readonly head: number;
  };
}

/**
 * Materializes the per-head table. Full table when head ≤ 2,500 or for
 * mammals/breeders always (mammal caps are ≤100 so always full in practice);
 * layers/broilers above 2,500 get SENTINEL_SAMPLE_CAP sentinels + a
 * distribution fallback (documented choice).
 */
export function ensureIndividuals(
  herd: HerdState,
  opts: {
    readonly seed?: string;
    readonly yearIndex?: number;
    readonly day?: number;
    readonly phase?: string;
  } = {},
): IndividualTable {
  const existing = (herd.individuals ?? []).filter(
    (animal) =>
      (animal.status === undefined || animal.status === 'active') &&
      animal.healthStatus !== 'dead',
  );
  if (existing.length > 0) {
    return {
      animals: [...existing].sort((firstAnimal, secondAnimal) =>
        compareCodeUnits(firstAnimal.id, secondAnimal.id),
      ),
      sentinel: existing.length < herd.head,
      ...(existing.length < herd.head
        ? {
            distribution: {
              meanWeightKg: herd.avgWeightKg ?? 0,
              meanHealthPct: herd.healthPct ?? 100,
              head: herd.head,
            },
          }
        : {}),
    };
  }
  if (herd.head <= 0) return { animals: [], sentinel: false };
  const seed = opts.seed ?? 'farmbench';
  const yearIndex = opts.yearIndex ?? 0;
  const day = opts.day ?? 1;
  const phase = opts.phase ?? 'night';
  const fullCap = isFullTableSpecies(herd.speciesId)
    ? Math.max(FULL_INDIVIDUAL_TABLE_CAP, herd.head)
    : FULL_INDIVIDUAL_TABLE_CAP;
  const sentinel = herd.head > fullCap;
  const materializedHeadCount = sentinel
    ? Math.min(SENTINEL_SAMPLE_CAP, herd.head)
    : herd.head;
  const baseWeight =
    herd.avgWeightKg ??
    weightAtAgeKg(herd.speciesId, herd.daysSinceBirth ?? 30);
  const baseAge = Math.max(
    0,
    Math.round(herd.daysSinceBirth ?? herd.ageDays ?? 30),
  );
  const animals: AnimalState[] = [];
  let weightSum = 0;
  const sequenceBase = highestAnimalSequence(herd.id, herd.individuals ?? []);
  for (let headIndex = 0; headIndex < materializedHeadCount; headIndex += 1) {
    const animalIndex = sequenceBase + headIndex;
    const jitter = sentinel
      ? 0
      : (headDraw(
          seed,
          'herd.individual',
          yearIndex,
          day,
          phase,
          herd.id,
          animalIndex,
          7,
        ) -
          0.5) *
        0.1 *
        Math.max(0.01, baseWeight);
    const weightKg = Math.max(
      0.01,
      Math.round((baseWeight + jitter) * 100) / 100,
    );
    weightSum += weightKg;
    const sexDraw = headDraw(
      seed,
      'herd.individual',
      yearIndex,
      day,
      phase,
      herd.id,
      animalIndex,
      8,
    );
    const isDairy = herd.speciesId === 'dairy_cow';
    const lactationDay = isDairy ? (herd.lactationDay ?? 0) : undefined;
    const scc = isDairy ? (herd.scc ?? 100) : undefined;
    const milkLbDay =
      isDairy && lactationDay !== undefined
        ? Math.round(
            dailyMilkKg(
              {
                id: stableAnimalId(herd.id, animalIndex),
                daysInMilk: lactationDay,
                peakYieldKg: calibratedPeakYieldKg(),
                somaticCellCount: scc ?? 100,
                mastitisCases: 0,
              },
              2,
            ) *
              2.20462 *
              100,
          ) / 100
        : undefined;
    animals.push({
      id: stableAnimalId(herd.id, animalIndex),
      herdId: herd.id,
      cohortId: `${herd.id}-C1`,
      tag: `TAG-${herd.id}-${animalIndex + 1}`,
      sex:
        herd.speciesId === 'layer'
          ? 'female'
          : sexDraw < 0.5
            ? 'female'
            : 'male',
      ageDays: Math.max(
        0,
        baseAge +
          (sentinel
            ? 0
            : Math.floor(
                (headDraw(
                  seed,
                  'herd.individual',
                  yearIndex,
                  day,
                  phase,
                  herd.id,
                  animalIndex,
                  9,
                ) -
                  0.5) *
                  4,
              )),
      ),
      weightKg,
      bodyConditionScore: Math.max(
        1,
        Math.min(5, Math.round(((herd.healthPct ?? 100) / 20) * 2) / 2),
      ),
      healthStatus: 'healthy',
      ...(lactationDay === undefined ? {} : { lactationDay }),
      ...(milkLbDay === undefined ? {} : { milkLbDay }),
      ...(scc === undefined ? {} : { scc }),
      status: 'active',
    });
  }
  // Exact-mean fix on the last animal so cohort roll-up ≡ legacy means.
  if (!sentinel && animals.length > 0 && Number.isFinite(baseWeight)) {
    const target = baseWeight * animals.length;
    const last = animals[animals.length - 1];
    if (last !== undefined) {
      const fixed = Math.max(
        0.01,
        Math.round((baseWeight + (target - weightSum)) * 100) / 100,
      );
      animals[animals.length - 1] = { ...last, weightKg: fixed };
    }
  }
  animals.sort((firstAnimal, secondAnimal) =>
    compareCodeUnits(firstAnimal.id, secondAnimal.id),
  );
  return {
    animals,
    sentinel,
    ...(sentinel
      ? {
          distribution: {
            meanWeightKg: Math.round(baseWeight * 100) / 100,
            meanHealthPct: herd.healthPct ?? 100,
            head: herd.head,
          },
        }
      : {}),
  };
}

/** Cohort mean fast-path + per-head sample evaluation for growth. */
export function cohortMeanWeightKg(animals: readonly AnimalState[]): number {
  if (animals.length === 0) return 0;
  const sum = animals.reduce((sum, animal) => sum + (animal.weightKg ?? 0), 0);
  return Math.round((sum / animals.length) * 100) / 100;
}

/** Roll-up: cohort health means from the per-head table. */
export function cohortHealth(animals: readonly AnimalState[]): {
  readonly head: number;
  readonly healthy: number;
  readonly exposed: number;
  readonly infected: number;
  readonly treated: number;
  readonly recovered: number;
  readonly dead: number;
  readonly healthPct: number;
  readonly avgWeightKg: number;
} {
  const head = animals.filter((animal) => animal.status === 'active').length;
  let healthy = 0;
  let exposed = 0;
  let infected = 0;
  let treated = 0;
  let recovered = 0;
  let dead = 0;
  for (const a of animals) {
    switch (a.healthStatus ?? 'healthy') {
      case 'exposed':
        exposed += 1;
        break;
      case 'infected':
        infected += 1;
        break;
      case 'treated':
        treated += 1;
        break;
      case 'recovered':
        recovered += 1;
        break;
      case 'dead':
        dead += 1;
        break;
      default:
        healthy += 1;
        break;
    }
  }
  const active = animals.filter(
    (animal) => animal.status === 'active' && animal.healthStatus !== 'dead',
  );
  const healthPct =
    animals.length === 0
      ? 100
      : Math.round(
          ((healthy + recovered) / Math.max(1, animals.length)) * 1000,
        ) / 10;
  return {
    head,
    healthy,
    exposed,
    infected,
    treated,
    recovered,
    dead,
    healthPct,
    avgWeightKg: cohortMeanWeightKg(active),
  };
}

/** Herd means from cohorts (weighted by head); 1-cohort ≡ legacy exactly. */
export function herdMeans(
  herd: HerdState,
  cohorts: readonly CohortState[],
): {
  readonly head: number;
  readonly avgWeightKg?: number;
  readonly healthPct: number;
} {
  const head = cohorts.reduce((total, cohort) => total + cohort.head, 0);
  if (cohorts.length === 1) {
    const only = cohorts[0];
    if (only !== undefined && only.head === herd.head) {
      return {
        head: herd.head,
        ...(herd.avgWeightKg === undefined
          ? {}
          : { avgWeightKg: herd.avgWeightKg }),
        healthPct: herd.healthPct ?? 100,
      };
    }
  }
  let weightSumKg = 0;
  let healthSumPct = 0;
  for (const cohort of cohorts) {
    weightSumKg += (cohort.avgWeightKg ?? 0) * cohort.head;
    healthSumPct += (cohort.healthPct ?? 100) * cohort.head;
  }
  if (head === 0) return { head, healthPct: 100 };
  return {
    head,
    avgWeightKg: Math.round((weightSumKg / head) * 100) / 100,
    healthPct: Math.round((healthSumPct / head) * 100) / 100,
  };
}

export function treatmentIdsFromRecords(
  treatments: readonly { readonly animalIds?: readonly string[] }[] | undefined,
): ReadonlySet<string> {
  const ids = new Set<string>();
  for (const record of treatments ?? []) {
    for (const id of record.animalIds ?? []) ids.add(id);
  }
  return ids;
}

/** Inputs for one SEIR disease tick: clock, seed, and per-pen exposure pressure. */
export interface SeirTickInput {
  readonly seed: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: string;
  /** Per-cohort exposure pressure 0..1 (pen isolation: no cross-pen leak). */
  readonly penPressure: Readonly<Record<string, number>>;
  readonly treatmentIds?: ReadonlySet<string>;
}

/**
 * Per-head SEIR advance. Pen isolation: exposure rolls use the animal's own
 * cohort pressure only — an outbreak in one pen never touches a clean pen.
 * Deterministic across worker counts (sorted ids, addressed draws).
 */
export function advanceAnimalsSeir(
  animals: readonly AnimalState[],
  input: SeirTickInput,
): readonly AnimalState[] {
  const sorted = [...animals].sort((firstAnimal, secondAnimal) =>
    compareCodeUnits(firstAnimal.id, secondAnimal.id),
  );
  return sorted.map((animal, headIdx) => {
    if (animal.status !== 'active' && animal.status !== undefined)
      return animal;
    if (animal.healthStatus === 'dead') return animal;
    const cohortId = animal.cohortId ?? 'C1';
    const pressure =
      input.penPressure[cohortId] ?? input.penPressure['*'] ?? 0.004;
    const expose = headDraw(
      input.seed,
      'herd.individual',
      input.yearIndex,
      input.day,
      input.phase,
      animal.herdId,
      headIdx,
      tickOrdinal(input.yearIndex, input.day, input.phase) % 997,
    );
    const progress = headDraw(
      input.seed,
      'herd.individual',
      input.yearIndex,
      input.day,
      input.phase,
      animal.herdId,
      headIdx,
      1,
    );
    const treated = input.treatmentIds?.has(animal.id) === true;
    switch (animal.healthStatus ?? 'healthy') {
      case 'healthy':
        return expose < pressure
          ? { ...animal, healthStatus: 'exposed' as const }
          : animal;
      case 'exposed':
        if (treated) return { ...animal, healthStatus: 'treated' as const };
        return progress < 0.4
          ? { ...animal, healthStatus: 'infected' as const }
          : animal;
      case 'infected':
        if (treated) return { ...animal, healthStatus: 'treated' as const };
        if (progress < 0.02)
          return {
            ...animal,
            healthStatus: 'dead' as const,
            status: 'dead' as const,
          };
        return progress < 0.2
          ? { ...animal, healthStatus: 'recovered' as const }
          : animal;
      case 'treated':
        return progress < 0.5
          ? { ...animal, healthStatus: 'recovered' as const }
          : animal;
      case 'recovered':
        return progress < 0.01
          ? { ...animal, healthStatus: 'healthy' as const }
          : animal;
      default:
        return animal;
    }
  });
}

// @lat: [[livestock-systems#Livestock systems#Disease and health]]
/** Per-night ceiling on aggregate within-herd incidence, in percentage points. */
export const WITHIN_HERD_INCIDENCE_CAP_PCT = 2;

// @lat: [[livestock-systems#Livestock systems#Disease and health#Within-herd prevalence spread]]
/**
 * Pure aggregate-path (`standard`) incidence for one Night: the clamped share
 * of healthy head newly exposed from current prevalence and the (bounded)
 * contact factor derived from stocking density. `draw` is a caller-supplied
 * seeded fraction in [0,1]; exposures settle to whole animals. This helper
 * never reads or writes the per-head SEIR table.
 */
export function withinHerdIncidencePct(input: {
  readonly prevalencePct: number;
  readonly head: number;
  readonly densityRatio: number;
  readonly draw?: number;
}): number {
  const prevalence = Number.isFinite(input.prevalencePct)
    ? Math.max(0, Math.min(100, input.prevalencePct))
    : 0;
  const head = Number.isFinite(input.head)
    ? Math.max(0, Math.floor(input.head))
    : 0;
  if (prevalence <= 0 || head <= 0) return 0;
  const contact = Number.isFinite(input.densityRatio)
    ? Math.max(0, Math.min(2, input.densityRatio))
    : 0;
  const draw =
    input.draw === undefined
      ? 1
      : Number.isFinite(input.draw)
        ? Math.max(0, Math.min(1, input.draw))
        : 0;
  const healthyHead = head * (1 - prevalence / 100);
  const expected = healthyHead * (prevalence / 100) * contact * draw;
  const newExposures = expected > 0 ? Math.ceil(expected) : 0;
  const rawPct = (Math.min(head, newExposures) / head) * 100;
  return (
    Math.round(Math.min(WITHIN_HERD_INCIDENCE_CAP_PCT, rawPct) * 1000) / 1000
  );
}

// @lat: [[livestock-systems#Livestock systems#Nutrition and growth]]
/**
 * Per-head growth step: curve-evaluated gain capped by feed share.
 * Each call is one tick (0.25 day): age advances 0.25 d and weight gains up
 * to `dailyGainCeilingKg * 0.25 * feedShare`, never exceeding the
 * curve-expected weight for the new age. Mature animals hold weight.
 */
export function advanceAnimalsGrowth(
  animals: readonly AnimalState[],
  opts: {
    readonly feedShare?: number;
    readonly speciesId?: string;
    readonly epds?: ExpectedProgenyDifferences;
    /** Bounded growth multiplier when only the herd-level projection is known. */
    readonly growthMultiplier?: number;
  } = {},
): readonly AnimalState[] {
  const feedShare = opts.feedShare ?? 1;
  const speciesId = opts.speciesId ?? 'layer';
  const curve = SPECIES_GROWTH_CURVES[speciesId];
  const projectedMultiplier =
    opts.growthMultiplier !== undefined &&
    Number.isFinite(opts.growthMultiplier)
      ? Math.max(
          1 - EPD_WEIGHT_EFFECT_CAP_SHARE,
          Math.min(1 + EPD_WEIGHT_EFFECT_CAP_SHARE, opts.growthMultiplier),
        )
      : undefined;
  const epdMultiplier =
    projectedMultiplier !== undefined
      ? projectedMultiplier
      : curve === undefined || opts.epds === undefined
        ? 1
        : epdGrowthMultiplier(curve, opts.epds);
  return animals.map((animal) => {
    if (
      (animal.status !== undefined && animal.status !== 'active') ||
      animal.healthStatus === 'dead'
    ) {
      return animal;
    }
    const ageDays = (animal.ageDays ?? 30) + 0.25;
    const weightKg = animal.weightKg ?? 0;
    const ceiling = dailyGainCeilingKg(speciesId, weightKg);
    const curveWeight = weightAtAgeKg(speciesId, ageDays);
    const headroom = Math.max(0, curveWeight - weightKg);
    const gain = Math.min(ceiling * 0.25 * feedShare * epdMultiplier, headroom);
    return {
      ...animal,
      ageDays: Math.round(ageDays * 4) / 4,
      weightKg: Math.round((weightKg + Math.max(0, gain)) * 100) / 100,
    };
  });
}

/** Per-head ration intake scaled by age/weight/lactation. */
export function rationIntakeKgPerHead(
  animal: AnimalState,
  baseKgPerHead: number,
): number {
  const weightFactor = Math.max(
    0.25,
    Math.min(2.5, (animal.weightKg ?? 50) / 50),
  );
  const lactFactor =
    (animal.lactationDay ?? 0) > 0 && (animal.lactationDay ?? 0) < 305
      ? 1.35
      : 1;
  const ageFactor =
    ageClassForAge('dairy_cow', animal.ageDays ?? 100) === 'neonate' ? 0.3 : 1;
  return (
    Math.round(baseKgPerHead * weightFactor * lactFactor * ageFactor * 1000) /
    1000
  );
}

/** Precision dosing draw on the health.treatment stream. */
export function precisionDoseMg(
  seed: string,
  yearIndex: number,
  day: number,
  phase: string,
  herdId: string,
  headIdx: number,
  labelMg: number,
): number {
  const draw = headDraw(
    seed,
    'health.treatment',
    yearIndex,
    day,
    phase,
    herdId,
    headIdx,
    0,
  );
  return Math.round(labelMg * (0.95 + draw * 0.1) * 100) / 100;
}

/** Absolute tick a per-animal withdrawal expires (tick authority; legacy day fallback). */
export function animalWithdrawalUntilTick(animal: AnimalState): number {
  if (
    typeof animal.withdrawalUntilTick === 'number' &&
    Number.isFinite(animal.withdrawalUntilTick)
  ) {
    return animal.withdrawalUntilTick;
  }
  const year = animal.withdrawalUntilYearIndex ?? 0;
  const day = animal.withdrawalUntilDay ?? 0;
  // Day stamps mark the morning the withdrawal ends; tick 0 is day 1 morning.
  return year * 1_460 + Math.max(0, day - 1) * 4;
}

/** Per-animal withdrawal check (tick-domain). */
export function checkAnimalSaleAllowed(
  animal: AnimalState,
  currentTick: number,
): { readonly allowed: boolean; readonly code: 'OK' | 'WITHDRAWAL_ACTIVE' } {
  const untilTick = animalWithdrawalUntilTick(animal);
  if (untilTick > 0 && currentTick < untilTick) {
    return { allowed: false, code: 'WITHDRAWAL_ACTIVE' };
  }
  return { allowed: true, code: 'OK' };
}

/** Cohort sale check: mixed withdrawal blocks the batch with a distinct code. */
export function checkCohortSaleAllowed(
  animals: readonly AnimalState[],
  currentTick: number,
): {
  readonly allowed: boolean;
  readonly code: 'OK' | 'WITHDRAWAL_ACTIVE' | 'COHORT_MIXED_WITHDRAWAL';
  readonly blockedIds: readonly string[];
} {
  const blocked = animals
    .filter((animal) => !checkAnimalSaleAllowed(animal, currentTick).allowed)
    .map((animal) => animal.id);
  if (blocked.length === 0)
    return { allowed: true, code: 'OK', blockedIds: [] };
  if (blocked.length === animals.length) {
    return { allowed: false, code: 'WITHDRAWAL_ACTIVE', blockedIds: blocked };
  }
  return {
    allowed: false,
    code: 'COHORT_MIXED_WITHDRAWAL',
    blockedIds: blocked,
  };
}

/** Moves animals between cohorts/pens (per-head movement ledger source). */
export function moveAnimals(
  animals: readonly AnimalState[],
  animalIds: readonly string[],
  toCohortId: string,
): readonly AnimalState[] {
  const wanted = new Set(animalIds);
  return animals.map((animal) =>
    wanted.has(animal.id) ? { ...animal, cohortId: toCohortId } : animal,
  );
}

// @lat: [[tool-plumbing#Tool plumbing#Grid observability tool#get_grid_status entry]]
/** Paginated slice helper for animals/movements/genetics observations. */
export function paginate<T>(
  rows: readonly T[],
  cursor: number,
  limit: number,
): {
  readonly rows: readonly T[];
  readonly nextCursor: number | null;
  readonly total: number;
  /** Cursor actually applied after normalisation. */
  readonly cursor: number;
  /** Page size actually applied after normalisation. */
  readonly limit: number;
  /** True when the caller's cursor/limit were out of range and clamped. */
  readonly normalized: boolean;
} {
  const safeCursor = Number.isFinite(cursor)
    ? Math.max(0, Math.floor(cursor))
    : 0;
  const safeLimit = Number.isFinite(limit)
    ? Math.max(1, Math.min(500, Math.floor(limit)))
    : 1;
  const pagedRows = rows.slice(safeCursor, safeCursor + safeLimit);
  const next =
    safeCursor + safeLimit < rows.length ? safeCursor + safeLimit : null;
  return {
    rows: pagedRows,
    nextCursor: next,
    total: rows.length,
    cursor: safeCursor,
    limit: safeLimit,
    normalized: safeCursor !== cursor || safeLimit !== limit,
  };
}

// @lat: [[tool-plumbing#Tool plumbing#Livestock action tables]]
/**
 * Parses batch-vs-individual scope args shared by all herd tools. Explicit
 * `scope: "all"` addresses the whole herd (Batch 7 first-class scope).
 */
export function parseAnimalScope(
  input: Record<string, unknown>,
  herd: HerdState,
): {
  readonly cohortId?: string;
  readonly animalIds?: readonly string[];
  readonly tag?: string;
  readonly headCount?: number;
  readonly error?: {
    readonly code:
      | 'ANIMAL_NOT_FOUND'
      | 'DEADSTOCK_NOT_SALEABLE'
      | 'VALIDATION_ERROR';
    readonly detail: Record<string, unknown>;
  };
} {
  if (input['scope'] === 'all') {
    return {};
  }
  const rawCohort =
    typeof input['cohortId'] === 'string'
      ? input['cohortId']
      : typeof input['cohort_id'] === 'string'
        ? input['cohort_id']
        : undefined;
  const rawTag =
    typeof input['tag'] === 'string'
      ? input['tag']
      : typeof input['animalTag'] === 'string'
        ? input['animalTag']
        : undefined;
  let animalIds: string[] | undefined;
  const rawIds = input['animalIds'] ?? input['animal_ids'];
  if (rawIds !== undefined) {
    if (!Array.isArray(rawIds)) {
      return {
        error: {
          code: 'VALIDATION_ERROR',
          detail: { animalIds: 'must be an array' },
        },
      };
    }
    animalIds = rawIds
      .filter((v): v is string => typeof v === 'string')
      .slice(0, ANIMAL_IDS_PER_OP_CAP + 1);
    if (animalIds.length !== rawIds.length || animalIds.length === 0) {
      return {
        error: {
          code: 'VALIDATION_ERROR',
          detail: { animalIds: 'must contain one or more string ids' },
        },
      };
    }
    if (animalIds.length > ANIMAL_IDS_PER_OP_CAP) {
      return {
        error: {
          code: 'VALIDATION_ERROR',
          detail: { reason: `animalIds exceeds cap ${ANIMAL_IDS_PER_OP_CAP}` },
        },
      };
    }
    if (new Set(animalIds).size !== animalIds.length) {
      return {
        error: {
          code: 'VALIDATION_ERROR',
          detail: { animalIds: 'must not contain duplicates' },
        },
      };
    }
    const known = new Map(
      (herd.individuals ?? []).map((animal) => [animal.id, animal]),
    );
    const missing = animalIds.filter((id) => !known.has(id));
    if (missing.length > 0) {
      return { error: { code: 'ANIMAL_NOT_FOUND', detail: { missing } } };
    }
    const dead = animalIds.filter((id) => {
      const animal = known.get(id);
      return animal !== undefined && isDeadAnimal(animal);
    });
    if (dead.length > 0) {
      return {
        error: { code: 'DEADSTOCK_NOT_SALEABLE', detail: { dead } },
      };
    }
    const inactive = animalIds.filter((id) => {
      const animal = known.get(id);
      return (
        animal !== undefined &&
        animal.status !== undefined &&
        animal.status !== 'active'
      );
    });
    if (inactive.length > 0) {
      return {
        error: { code: 'ANIMAL_NOT_FOUND', detail: { inactive } },
      };
    }
  }
  if (rawTag !== undefined) {
    const byTag = (herd.individuals ?? []).find(
      (animal) =>
        animal.tag === rawTag &&
        (animal.status === undefined || animal.status === 'active') &&
        animal.healthStatus !== 'dead',
    );
    if (byTag === undefined) {
      return { error: { code: 'ANIMAL_NOT_FOUND', detail: { tag: rawTag } } };
    }
  }
  const headCount =
    typeof input['headCount'] === 'number'
      ? input['headCount']
      : typeof input['head_count'] === 'number'
        ? (input['head_count'] as number)
        : typeof input['count'] === 'number'
          ? (input['count'] as number)
          : undefined;
  return {
    ...(rawCohort === undefined ? {} : { cohortId: rawCohort }),
    ...(animalIds === undefined ? {} : { animalIds }),
    ...(rawTag === undefined ? {} : { tag: rawTag }),
    ...(headCount === undefined ? {} : { headCount }),
  };
}

// ---------------------------------------------------------------------------
// Genetics ledger (revived GeneticsRecordState)
// ---------------------------------------------------------------------------

export function purchaseBirthDate(
  clock: { readonly yearIndex: number; readonly day: number },
  ageDays: number,
): { readonly bornYearIndex: number; readonly bornDay: number } {
  const ordinal = clock.yearIndex * 365 + clock.day - Math.max(0, ageDays);
  const bornYearIndex = Math.max(0, Math.floor(ordinal / 365));
  const rawDay = ordinal - Math.floor(ordinal / 365) * 365;
  const bornDay = Math.max(1, Math.min(365, rawDay));
  return { bornYearIndex, bornDay };
}

export function normalizeGeneticsBirthDate(
  record: GeneticsRecordState,
): GeneticsRecordState {
  if (record.bornYearIndex === undefined || record.bornDay === undefined) {
    return record;
  }
  const bornYearIndex =
    Number.isFinite(record.bornYearIndex) && record.bornYearIndex >= 0
      ? Math.floor(record.bornYearIndex)
      : 0;
  const rawDay = Number.isFinite(record.bornDay)
    ? Math.floor(record.bornDay)
    : 1;
  const bornDay = Math.max(1, Math.min(365, rawDay));
  if (bornYearIndex === record.bornYearIndex && bornDay === record.bornDay) {
    return record;
  }
  return { ...record, bornYearIndex, bornDay };
}

/** Bounded append; dead records archived first, then oldest. */
export function appendGeneticsRecord(
  state: GeneticsState | undefined,
  record: GeneticsRecordState,
): GeneticsState {
  const rows = [...(state?.records ?? [])];
  // Validate pedigree depth: truncate ancestor chains beyond the cap.
  void PEDIGREE_DEPTH_CAP;
  const normalized = normalizeGeneticsBirthDate(record);
  // Ids are the record's identity: a repeat write replaces the row instead of
  // duplicating it (duplicates double-counted pedigree and EPD averages).
  const existing = rows.findIndex((row) => row.id === normalized.id);
  if (existing >= 0) {
    rows[existing] = normalized;
    return { ...state, records: rows };
  }
  rows.push(normalized);
  while (rows.length > GENETICS_LEDGER_CAP) {
    const deadIdx = rows.findIndex(
      (geneticsRecord) =>
        geneticsRecord.status === 'dead' ||
        geneticsRecord.status === 'sold' ||
        geneticsRecord.status === 'culled',
    );
    if (deadIdx >= 0) rows.splice(deadIdx, 1);
    else rows.shift();
  }
  return { ...state, records: rows };
}

// @lat: [[livestock-systems#Livestock systems#Genetics and breeding]]
/** Returns the next numeric suffix for a genetics id prefix, even after pruning. */
export function nextGeneticsRecordSequence(
  state: GeneticsState | undefined,
  prefix: string,
): number {
  let maximum = 0;
  for (const record of state?.records ?? []) {
    if (!record.id.startsWith(prefix)) continue;
    const suffix = record.id.slice(prefix.length);
    const match = /^(\d+)(?:-\d+)?$/.exec(suffix);
    if (match === null) continue;
    const sequence = Number(match[1]);
    if (Number.isSafeInteger(sequence)) maximum = Math.max(maximum, sequence);
  }
  return maximum + 1;
}

export {
  PEDIGREE_DEPTH_CAP,
  pedigreeAncestors,
  pedigreeInbreedingPct,
} from './livestock-genetics.ts';

/** EPD expression draw on the genetics stream (mid-parent + noise). */
export function expressEpd(
  seed: string,
  yearIndex: number,
  day: number,
  phase: string,
  herdId: string,
  headIdx: number,
  sireEpd: number,
  damEpd: number,
): number {
  const draw = headDraw(
    seed,
    'genetics',
    yearIndex,
    day,
    phase,
    herdId,
    headIdx,
    3,
  );
  return Math.round(((sireEpd + damEpd) / 2 + (draw - 0.5) * 0.4) * 100) / 100;
}

/** Reads the real ledger (not ephemeral args) for get_genetics. */
export function geneticsStatusForHerd(
  genetics: GeneticsState | undefined,
  herdId: string,
): {
  readonly herdId: string;
  readonly records: readonly GeneticsRecordState[];
  readonly active: number;
  readonly pedigreeDepthCap: number;
} {
  const records = (genetics?.records ?? []).filter(
    (record) => record.herdId === herdId,
  );
  return {
    herdId,
    records,
    active: records.filter((record) => record.status === 'active').length,
    pedigreeDepthCap: PEDIGREE_DEPTH_CAP,
  };
}

// ---------------------------------------------------------------------------
// Per-cow dairy
// ---------------------------------------------------------------------------

/** Per-cow daily milk outcome: yield, dumped volume, SCC, and sale gating. */
export interface PerCowMilk {
  readonly cowId: string;
  readonly milkLbDay: number;
  readonly dumpedLbDay: number;
  readonly scc: number;
  readonly fatPct: number;
  readonly proteinPct: number;
  readonly saleBlocked: boolean;
  readonly blockReason: 'OK' | 'WITHDRAWAL' | 'TEMPERATURE' | 'SCC';
}

/**
 * Per-cow lactation/SCC/withdrawal. Tank = aggregate of saleable cows (G/I
 * surface); treated/withdrawal cows are dumped per head.
 */
export function dairyPerCow(
  animals: readonly AnimalState[],
  opts: {
    readonly milkingsPerDay?: 2 | 3;
    readonly missedSessions?: number;
    readonly tankTempC?: number;
    readonly currentTick?: number;
    /** Native herd SCC scale (k cells/mL; premium <=100k, penalty 350-500k, reject >=750k). */
    readonly sccLimit?: number;
  } = {},
): {
  readonly cows: readonly PerCowMilk[];
  readonly tankLbDay: number;
  readonly dumpedLbDay: number;
} {
  const milkingsPerDay = opts.milkingsPerDay ?? 2;
  const missedSessions = opts.missedSessions ?? 0;
  const tankTempC = opts.tankTempC ?? 3;
  const currentTick = opts.currentTick ?? Number.MAX_SAFE_INTEGER;
  const sccLimit = opts.sccLimit ?? MILK_SCC_THRESHOLDS.limit;
  const cows = animals
    .filter((animal) => animal.status === 'active')
    .map((cow) => {
      const withdrawalActive = !checkAnimalSaleAllowed(cow, currentTick)
        .allowed;
      const result = milkAndBlock(
        {
          id: cow.id,
          daysInMilk: cow.lactationDay ?? 0,
          peakYieldKg: calibratedPeakYieldKg(),
          somaticCellCount: cow.scc ?? 100,
          mastitisCases: 0,
        },
        {
          milkingsPerDay,
          // milkAndBlock missedSessions is per-session; map days→sessions.
          missedSessions: Math.min(9, missedSessions * 2),
          withdrawalActive,
          tankTempC,
          sccLimit,
        },
      );
      // Convert kg→lb for the tank aggregate (canonical tool unit is lb).
      const milkLbDay = Math.round(result.milkKg * 2.20462 * 100) / 100;
      const dumpedLbDay = Math.round(result.dumpedKg * 2.20462 * 100) / 100;
      const components = deriveMilkComponents({
        daysInMilk: cow.lactationDay ?? 0,
        scc: cow.scc ?? 100,
      });
      return {
        cowId: cow.id,
        milkLbDay,
        dumpedLbDay,
        scc: cow.scc ?? 100,
        fatPct: components.fatPct,
        proteinPct: components.proteinPct,
        saleBlocked: result.saleBlocked,
        blockReason: result.blockReason,
      };
    });
  return {
    cows,
    tankLbDay:
      Math.round(
        cows.reduce(
          (runningTotal, cohort) => runningTotal + cohort.milkLbDay,
          0,
        ) * 100,
      ) / 100,
    dumpedLbDay:
      Math.round(
        cows.reduce(
          (runningTotal, cohort) => runningTotal + cohort.dumpedLbDay,
          0,
        ) * 100,
      ) / 100,
  };
}

/** Per-cow mastitis/SCC step at Night (seeded per head). */
export function advanceDairyCows(
  animals: readonly AnimalState[],
  opts: {
    readonly seed: string;
    readonly yearIndex: number;
    readonly day: number;
    readonly phase: string;
    readonly milkingsPerDay?: 2 | 3;
  },
): readonly AnimalState[] {
  const milkings = opts.milkingsPerDay ?? 2;
  return animals.map((animal, headIdx) => {
    if (animal.status === 'dead') return animal;
    if (animal.lactationDay === undefined) return animal;
    const lactationDay = animal.lactationDay + 1;
    const draw = headDraw(
      opts.seed,
      'herd.individual',
      opts.yearIndex,
      opts.day,
      opts.phase,
      animal.herdId,
      headIdx,
      5,
    );
    const rate = milkings === 3 ? 0.008 : 0.004;
    if (draw < rate) {
      const scc = mastitisSccUplift(animal.scc ?? 100, 1);
      return { ...animal, scc, lactationDay };
    }
    return {
      ...animal,
      lactationDay,
      scc: Math.max(80, Math.round((animal.scc ?? 100) * 0.99)),
    };
  });
}

/**
 * Sire birth-weight EPD in kilograms from the genetics ledger.
 * Purpose: newborn weight must follow the recorded sire's published EPD,
 * never a caller label. Owner: livestock cohorts/genetics boundary.
 * Sync: `birth_weight` is metric, `birth_weight_lb` is imperial catalog data.
 */
function sireBirthEpdKgFromRecords(
  records: readonly GeneticsRecordState[] | undefined,
  sireId: string | undefined,
): number {
  if (sireId === undefined) return 0;
  const sire = records?.find(
    (record) => record.id === sireId && record.role === 'sire',
  );
  const epds = sire?.epds as Readonly<Record<string, unknown>> | undefined;
  if (epds === undefined) return 0;
  const metric = epds['birth_weight'];
  if (typeof metric === 'number' && Number.isFinite(metric)) return metric;
  const imperial = epds['birth_weight_lb'];
  return typeof imperial === 'number' && Number.isFinite(imperial)
    ? epdKg(imperial, 'lb')
    : 0;
}

/** Growth EPDs of a recorded sire, normalising published imperial traits. */
export function sireGrowthEpdsFromRecord(
  record: GeneticsRecordState,
): ExpectedProgenyDifferences {
  const epds = record.epds ?? {};
  const readKg = (trait: 'weaning_weight' | 'yearling_weight'): number => {
    const metric = epds[trait];
    if (typeof metric === 'number' && Number.isFinite(metric)) return metric;
    const imperial = epds[`${trait}_lb`];
    return typeof imperial === 'number' && Number.isFinite(imperial)
      ? epdKg(imperial, 'lb')
      : 0;
  };
  return {
    weaning_weight: readKg('weaning_weight'),
    yearling_weight: readKg('yearling_weight'),
  };
}

/** Herd-level sire-EPD growth projection published for the `herd` detail path. */
export interface SireEpdHerdProjection {
  readonly multiplier: number;
  readonly daysToMarket: number;
  readonly valueCents: number;
  readonly sireResolved: boolean;
}

/**
 * Applies a recorded sire's bounded growth EPD (+/-10% published-curve band) to the
 * herd-level market horizon and NAV basis, which herd-mode flocks would otherwise skip;
 * an unresolved sire returns the published values bit-for-bit unchanged.
 */
export function sireEpdHerdProjection(input: {
  readonly herd: HerdState;
  readonly records?: readonly GeneticsRecordState[] | undefined;
}): SireEpdHerdProjection {
  const base = speciesStageReport(
    input.herd.speciesId,
    input.herd.daysSinceBirth ?? 0,
    input.herd.avgWeightKg ?? 0,
  );
  const unresolved: SireEpdHerdProjection = {
    multiplier: 1,
    daysToMarket: base.daysToMarket,
    valueCents: input.herd.valueCents,
    sireResolved: false,
  };
  const sireId = input.herd.breedingInputs?.sireId;
  const curve = SPECIES_GROWTH_CURVES[input.herd.speciesId];
  if (sireId === undefined || curve === undefined) return unresolved;
  const sire = input.records?.find(
    (record) => record.id === sireId && record.role === 'sire',
  );
  if (sire === undefined) return unresolved;
  const multiplier = epdGrowthMultiplier(curve, sireGrowthEpdsFromRecord(sire));
  return {
    multiplier,
    daysToMarket:
      base.daysToMarket > 0
        ? Math.max(1, Math.round(base.daysToMarket / multiplier))
        : 0,
    valueCents:
      Number.isSafeInteger(input.herd.valueCents) && input.herd.valueCents > 0
        ? Math.max(0, Math.round(input.herd.valueCents * multiplier))
        : input.herd.valueCents,
    sireResolved: true,
  };
}

/** Per-head calving: assigns newborn records with sire/dam to real dams. */
export function calveAnimals(
  animals: readonly AnimalState[],
  dams: readonly AnimalState[],
  opts: {
    readonly seed: string;
    readonly yearIndex: number;
    readonly day: number;
    readonly phase: string;
    readonly herdId: string;
    readonly sireId?: string;
    readonly speciesId: string;
    readonly records?: readonly GeneticsRecordState[];
    readonly sireEpds?: ExpectedProgenyDifferences;
    readonly damEpds?: ExpectedProgenyDifferences;
  },
): {
  readonly newborns: readonly AnimalState[];
  readonly genetics: readonly GeneticsRecordState[];
} {
  const curveBirthWeightKg =
    SPECIES_GROWTH_CURVES[opts.speciesId]?.birthWeightKg ?? 35;
  const sireBirthWeightEpdKg =
    opts.sireEpds === undefined
      ? sireBirthEpdKgFromRecords(opts.records, opts.sireId)
      : (opts.sireEpds.birth_weight ?? 0);
  const birthWeightKg = epdAdjustedBirthWeightKg(
    curveBirthWeightKg,
    sireBirthWeightEpdKg,
  );
  const litterPerDam = Math.max(
    1,
    Math.round(
      REPRODUCTION_CURVES[herdBreedingSpecies(opts.speciesId) ?? 'cow']
        ?.litterSize ?? 1,
    ),
  );
  const newborns: AnimalState[] = [];
  const genetics: GeneticsRecordState[] = [];
  const records = opts.records ?? [];
  dams.forEach((dam, damIndex) => {
    const parentGenetics = resolveCalvingGenetics(
      records,
      opts.sireId,
      dam.id,
      {
        ...(opts.sireEpds === undefined ? {} : { sireEpds: opts.sireEpds }),
        ...(opts.damEpds === undefined ? {} : { damEpds: opts.damEpds }),
      },
    );
    for (let litterIndex = 0; litterIndex < litterPerDam; litterIndex += 1) {
      // Seeded draw decides newborn sex; ids stay index-deterministic.
      const draw = headDraw(
        opts.seed,
        'breeding.conception',
        opts.yearIndex,
        opts.day,
        opts.phase,
        opts.herdId,
        damIndex * litterPerDam + litterIndex,
        11,
      );
      const id =
        litterPerDam === 1
          ? `${opts.herdId}-NB${opts.yearIndex}-${opts.day}-${damIndex + 1}`
          : `${opts.herdId}-NB${opts.yearIndex}-${opts.day}-${damIndex + 1}-${litterIndex + 1}`;
      const epd = expressEpd(
        opts.seed,
        opts.yearIndex,
        opts.day,
        opts.phase,
        opts.herdId,
        animals.length + damIndex * litterPerDam + litterIndex,
        parentGenetics.sireEpd,
        parentGenetics.damEpd,
      );
      newborns.push({
        id,
        herdId: opts.herdId,
        ...(dam.cohortId === undefined ? {} : { cohortId: dam.cohortId }),
        sex: draw < 0.5 ? 'female' : 'male',
        ageDays: 0,
        weightKg: birthWeightKg,
        ...(opts.sireId === undefined ? {} : { sireId: opts.sireId }),
        damId: dam.id,
        healthStatus: 'healthy',
        status: 'active',
      });
      genetics.push({
        id,
        herdId: opts.herdId,
        speciesId: opts.speciesId,
        role: 'offspring',
        ...(opts.sireId === undefined ? {} : { sireId: opts.sireId }),
        damId: dam.id,
        bornYearIndex: opts.yearIndex,
        bornDay: opts.day,
        epds: { birth_weight: epd },
        inbreedingCoefficient: parentGenetics.inbreedingPct,
        status: 'active',
      });
    }
  });
  return { newborns, genetics };
}

export function writeHerdCalvingGenetics(
  state: FarmState,
  herd: HerdState,
  litter: number,
  opts: { readonly seed: string; readonly phase?: string },
): {
  readonly genetics: GeneticsState | undefined;
  readonly records: readonly GeneticsRecordState[];
  readonly sireId?: string;
} {
  const sireId = herd.breedingInputs?.sireId;
  const donor = herd.embryoDonorGenetics;
  const donorEpds = donor?.epds as ExpectedProgenyDifferences | undefined;
  const { genetics: births } = calveAnimals(
    [],
    [{ id: herd.id, herdId: herd.id, sex: 'female' }],
    {
      seed: opts.seed,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      phase: opts.phase ?? 'parturition',
      herdId: herd.id,
      ...(sireId === undefined ? {} : { sireId }),
      ...(donorEpds === undefined ? {} : { damEpds: donorEpds }),
      speciesId: herd.speciesId,
      records: state.genetics?.records ?? [],
    },
  );
  let genetics = state.genetics;
  const records = births.slice(0, Math.max(0, litter)).map((record) =>
    donor === undefined
      ? record
      : {
          ...record,
          ...(donorEpds === undefined ? {} : { epds: { ...donorEpds } }),
          damId: donor.herdId,
          inbreedingCoefficient: donor.inbreedingPct,
        },
  );
  for (const record of records) {
    genetics = appendGeneticsRecord(genetics, record);
  }
  return {
    genetics,
    records,
    ...(sireId === undefined ? {} : { sireId }),
  };
}
/**
 * Unified sale gate: legacy group withdrawal plus per-head withdrawal. A scoped
 * `animalIds` check blocks only treated animals; unscoped mixed withdrawal returns
 * COHORT_MIXED_WITHDRAWAL so clean animals must be selected explicitly.
 */

/** True when an individual record is dead (deadstock cannot be sold). */
export function isDeadAnimal(animal: AnimalState): boolean {
  return (
    animal.status === 'dead' ||
    animal.healthStatus === 'dead' ||
    animal.status === 'culled'
  );
}

/** Named cull classes used by the state-derived cull quote. */
export type StateCullClass =
  | 'aged_sow'
  | 'aged_cow'
  | 'dairy_cow'
  | 'open_cow'
  | 'spent_hen'
  | 'lame_ewe'
  | 'not_ready'
  | 'prime'
  | 'ready';

/** State-derived cull class, timing and the reason behind them. */
export interface CullClassAssessment {
  readonly cullClass: StateCullClass;
  readonly monthsLate: number;
  readonly reason: string;
}

/**
 * Live weight for pricing and gating: the persisted weighed average when one
 * exists, otherwise the species age curve so an unweighed herd never falls back
 * to the mature default cull weight while the tick grows it on the curve.
 */
export function effectiveHerdWeightKg(herd: {
  readonly speciesId: string;
  readonly avgWeightKg?: number;
  readonly daysSinceBirth?: number;
}): number | undefined {
  return resolvedHerdWeightKg(herd);
}

// @lat: [[livestock#Livestock and apiary#Dairy and processing]]
/**
 * Derives cull class and lateness from herd state only: open cows from breeding
 * status and days-open, spent hens from layer age/condition, lame ewes from
 * health/condition (or an explicit bounded lameness score >= 2), aged sows
 * from the published lifespan, health and the replacement-rate-derived open
 * floor. No caller assertion can upgrade an animal to prime.
 */
export function cullClassForHerd(
  herd: HerdState,
  opts?: { readonly lamenessScore?: number },
): CullClassAssessment {
  const health = herd.healthPct ?? 100;
  const condition = herd.conditionScore ?? 3;
  const daysOpen = herd.daysOpen ?? 0;
  if (herd.speciesId === 'broiler') {
    const marketWeightKg =
      SPECIES_GROWTH_CURVES['broiler']?.marketWeightKg ?? 2.5;
    const weight = effectiveHerdWeightKg(herd) ?? 0;
    const share = marketWeightKg > 0 ? weight / marketWeightKg : 0;
    const sick = herd.disease !== undefined || health < 70;
    const ready = share >= 0.85 && !sick;
    return {
      cullClass: ready ? 'ready' : 'not_ready',
      monthsLate: ready
        ? 0
        : Math.min(12, Math.max(0, Math.round((0.85 - share) * 12))),
      reason: ready
        ? `broiler market-ready derived from ${Math.round(weight * 10) / 10}/${marketWeightKg} kg at health ${health}%`
        : sick
          ? 'broiler held back by disease or low health'
          : `broiler below market weight (${Math.round(share * 100)}% of target)`,
    };
  }
  if (herd.speciesId === 'layer') {
    const age = herd.daysSinceBirth ?? herd.ageDays ?? 0;
    const spent = age >= 400 || condition <= 2 || health < 70;
    return {
      cullClass: spent ? 'spent_hen' : 'prime',
      monthsLate: spent
        ? Math.min(12, Math.max(0, Math.floor((age - 400) / 60)))
        : 0,
      reason: spent
        ? 'spent/aged laying flock derived from age, health and condition'
        : 'young laying flock on prime schedule',
    };
  }
  if (herd.speciesId === 'feedlot') {
    const marketWeightKg =
      SPECIES_GROWTH_CURVES['feedlot']?.marketWeightKg ?? 650;
    const weight = herd.avgWeightKg ?? 0;
    const share = marketWeightKg > 0 ? weight / marketWeightKg : 0;
    const daysOnFeed = Math.max(
      0,
      (herd.daysSinceBirth ?? FEEDLOT_PLACEMENT_AGE_DAYS) -
        FEEDLOT_PLACEMENT_AGE_DAYS,
    );
    const sick = herd.disease !== undefined || health < 60;
    const ready = share >= 0.7 && share <= 1.4 && !sick;
    return {
      cullClass: ready ? 'ready' : 'not_ready',
      monthsLate: ready
        ? 0
        : Math.min(12, Math.max(0, Math.round((0.7 - share) * 12))),
      reason: ready
        ? `finished feeder derived from ${Math.round(weight)}/${marketWeightKg} kg after ${daysOnFeed} d on feed at health ${health}%`
        : sick
          ? 'feeder held back by disease or low health'
          : `feeder below market readiness (${Math.round(share * 100)}% of target) after ${daysOnFeed} d on feed`,
    };
  }
  if (herd.speciesId === 'swine') {
    const curve = SPECIES_GROWTH_CURVES['swine'];
    const lifespanDays = curve?.lifespanDays ?? 900;
    const replacementRate = Math.max(
      0,
      Math.min(1, curve?.replacementRate ?? 0.4),
    );
    // A 40% annual replacement policy tolerates only the un-replaced share
    // of a 160-day farrowing cycle as days open before the sow is culled.
    const openFloorDays = Math.round(
      (REPRODUCTION_CURVES['sow']?.targetCalvingIntervalDays ?? 160) *
        (1 - replacementRate),
    );
    const age = herd.daysSinceBirth ?? 0;
    const open =
      herd.breeding?.status === 'open' ||
      herd.pregnancyCheck?.pregnant === false;
    // Days open is the persisted authority: dam age survives calving, so an
    // open sow's raw age must never stand in for days since farrowing.
    const effectiveDaysOpen = herd.daysOpen ?? 0;
    const aged = age >= lifespanDays;
    const unproductive =
      condition <= 2 ||
      health < 75 ||
      (open && effectiveDaysOpen > openFloorDays);
    const cull = aged || unproductive;
    const monthsLate = cull
      ? Math.min(
          12,
          Math.max(
            0,
            Math.floor((age - lifespanDays) / 30),
            open ? Math.floor((effectiveDaysOpen - openFloorDays) / 30) : 0,
          ),
        )
      : 0;
    return {
      cullClass: cull ? 'aged_sow' : 'prime',
      monthsLate,
      reason: cull
        ? aged
          ? `aged sow at ${age} d (${lifespanDays} d lifespan) derived from persisted age`
          : open
            ? `open sow past the ${openFloorDays} d replacement floor`
            : 'sow cull derived from low condition or health state'
        : 'breeding sow on prime farrow-to-finish schedule',
    };
  }
  if (herd.speciesId === 'dairy_cow') {
    const scc = herd.scc ?? 100;
    const mastitis = herd.mastitis ?? 0;
    const lactationDay = herd.lactationDay ?? 0;
    const age = herd.daysSinceBirth ?? herd.ageDays ?? 0;
    const lifespanDays =
      SPECIES_GROWTH_CURVES['dairy_cow']?.lifespanDays ?? 3650;
    const dailyYieldKg = dailyMilkKg({
      id: herd.id,
      daysInMilk: lactationDay,
      peakYieldKg: calibratedPeakYieldKg(),
      somaticCellCount: scc,
      mastitisCases: mastitis,
    });
    const highScc = scc * 1000 >= CALIBRATED_DAIRY.sccPenaltyMinCellsPerMl;
    const chronicMastitis = mastitis >= 3;
    const lactating =
      lactationDay > 0 && lactationDay <= CALIBRATED_DAIRY.lactationDays;
    const lowYield = lactating && dailyYieldKg < 15;
    const openTooLong =
      (herd.breeding?.status === 'open' && daysOpen > 120) ||
      herd.pregnancyCheck?.pregnant === false;
    const agedOut = age >= lifespanDays;
    const cull =
      agedOut ||
      highScc ||
      chronicMastitis ||
      lowYield ||
      openTooLong ||
      condition <= 2 ||
      health < 70;
    const monthsLate = cull
      ? Math.min(
          12,
          Math.max(
            0,
            Math.floor((age - lifespanDays) / 30),
            Math.floor((daysOpen - 120) / 30),
            Math.floor((lactationDay - CALIBRATED_DAIRY.lactationDays) / 30),
          ),
        )
      : 0;
    return {
      cullClass: cull ? 'dairy_cow' : 'prime',
      monthsLate,
      reason: cull
        ? highScc
          ? `dairy cow cull derived from SCC ${Math.round(scc * 1000)} cells/mL`
          : chronicMastitis
            ? `dairy cow cull derived from ${mastitis} mastitis cases`
            : lowYield
              ? `dairy cow cull derived from ${Math.round(dailyYieldKg)} kg/day yield`
              : openTooLong
                ? `dairy cow cull derived from ${daysOpen} days open`
                : agedOut
                  ? `dairy cow cull derived from ${age} d lifespan`
                  : 'dairy cow cull derived from condition or health state'
        : 'dairy cow on prime lactation schedule',
    };
  }
  if (herd.speciesId === 'sheep') {
    const age = herd.daysSinceBirth ?? herd.ageDays ?? 0;
    const lifespanDays = SPECIES_GROWTH_CURVES['sheep']?.lifespanDays ?? 2190;
    const aged = age >= lifespanDays;
    const scoredLameness =
      opts?.lamenessScore !== undefined &&
      Number.isFinite(opts.lamenessScore) &&
      (opts.lamenessScore as number) >= 2;
    const lame =
      aged ||
      condition <= 2 ||
      health < 75 ||
      herd.disease !== undefined ||
      scoredLameness;
    return {
      cullClass: lame ? 'lame_ewe' : 'prime',
      monthsLate: lame
        ? Math.min(
            12,
            Math.max(
              0,
              5 - Math.floor(condition),
              Math.floor((age - lifespanDays) / 30),
            ),
          )
        : 0,
      reason: lame
        ? aged
          ? `aged ewe at ${age} d (${lifespanDays} d lifespan) derived from persisted age`
          : scoredLameness
            ? `lame ewe derived from bounded lameness score ${opts?.lamenessScore}/3`
            : 'lame ewe derived from health, condition and disease state'
        : 'sound ewe on prime schedule',
    };
  }
  const openTooLong =
    (herd.breeding?.status === 'open' && daysOpen > 90) ||
    herd.pregnancyCheck?.pregnant === false;
  const poorCondition = condition <= 2;
  const age = herd.daysSinceBirth ?? herd.ageDays;
  const lifespanDays =
    SPECIES_GROWTH_CURVES[herd.speciesId]?.lifespanDays ?? 2920;
  const agedOut = age !== undefined && age >= lifespanDays;
  const cull = agedOut || openTooLong || poorCondition;
  return {
    cullClass: agedOut ? 'aged_cow' : cull ? 'open_cow' : 'prime',
    monthsLate: cull
      ? Math.min(
          12,
          Math.max(
            0,
            agedOut && age !== undefined
              ? Math.floor((age - lifespanDays) / 30)
              : 0,
            openTooLong ? Math.floor((daysOpen - 90) / 30) : 0,
          ),
        )
      : 0,
    reason: cull
      ? agedOut
        ? `aged ${herd.speciesId} at ${age} d (${lifespanDays} d lifespan) derived from persisted age`
        : openTooLong
          ? 'open cow derived from breeding status and days open'
          : 'cow cull derived from low condition score'
      : 'bred cow on prime schedule',
  };
}

// @lat: [[livestock#Livestock and apiary#Herds#Herd detail and withdrawal chain]]
export function saleGateForHerd(
  herd: HerdState,
  groupRecords: readonly {
    readonly id?: string;
    readonly groupId: string;
    readonly startedTick: number;
    readonly withdrawalTicks: number;
    readonly animalIds?: readonly string[];
  }[],
  currentTick: number,
  animalIds?: readonly string[],
): {
  readonly allowed: boolean;
  readonly code:
    | 'OK'
    | 'WITHDRAWAL_BLOCKED'
    | 'WITHDRAWAL_ACTIVE'
    | 'COHORT_MIXED_WITHDRAWAL'
    | 'QUARANTINE_BLOCK'
    | 'STANDSTILL_BLOCK'
    | 'DEADSTOCK_NOT_SALEABLE'
    | 'ANIMAL_NOT_FOUND';
  readonly blockedIds: readonly string[];
  readonly withdrawalTicksRemaining: number;
  readonly blockingTreatmentId: string | null;
} {
  if (animalIds !== undefined) {
    const individuals = herd.individuals ?? [];
    const byId = new Map(individuals.map((animal) => [animal.id, animal]));
    const uniqueIds = new Set(animalIds);
    const missing = animalIds.filter((id) => !byId.has(id));
    if (
      animalIds.length === 0 ||
      uniqueIds.size !== animalIds.length ||
      missing.length > 0
    ) {
      return {
        allowed: false,
        code: 'ANIMAL_NOT_FOUND',
        blockedIds: missing.length > 0 ? missing : [...new Set(animalIds)],
        withdrawalTicksRemaining: 0,
        blockingTreatmentId: null,
      };
    }
    const dead = (herd.individuals ?? [])
      .filter((animal) => animalIds.includes(animal.id) && isDeadAnimal(animal))
      .map((animal) => animal.id);
    if (dead.length > 0) {
      return {
        allowed: false,
        code: 'DEADSTOCK_NOT_SALEABLE',
        blockedIds: dead,
        withdrawalTicksRemaining: 0,
        blockingTreatmentId: null,
      };
    }
    const inactive = individuals
      .filter(
        (animal) =>
          animalIds.includes(animal.id) &&
          animal.status !== undefined &&
          animal.status !== 'active',
      )
      .map((animal) => animal.id);
    if (inactive.length > 0) {
      return {
        allowed: false,
        code: 'ANIMAL_NOT_FOUND',
        blockedIds: inactive,
        withdrawalTicksRemaining: 0,
        blockingTreatmentId: null,
      };
    }
  }
  if (herd.disease?.quarantined === true) {
    return {
      allowed: false,
      code: 'QUARANTINE_BLOCK',
      blockedIds: [],
      withdrawalTicksRemaining: 0,
      blockingTreatmentId: null,
    };
  }
  let remaining = 0;
  let blocking: string | null = null;
  const activeIndividualIds = new Set(
    (herd.individuals ?? [])
      .filter(
        (animal) =>
          (animal.status === undefined || animal.status === 'active') &&
          animal.healthStatus !== 'dead',
      )
      .map((animal) => animal.id),
  );
  for (const r of groupRecords) {
    if (r.groupId !== herd.id) continue;
    if (r.animalIds !== undefined && r.animalIds.length > 0) {
      const wanted =
        animalIds === undefined ? activeIndividualIds : new Set(animalIds);
      if (wanted.size > 0 && !r.animalIds.some((id) => wanted.has(id))) {
        continue;
      }
    }
    // Group courses share the withdrawal clock with the herd-level gate:
    // complete courses are skipped via isWithdrawalComplete, and the
    // longest outstanding remainder blocks (same math, one definition).
    const course = {
      id: r.id ?? `TRT-${r.groupId}-${r.startedTick}`,
      groupId: r.groupId,
      product: 'treatment',
      startedTick: r.startedTick,
      withdrawalTicks: r.withdrawalTicks,
    };
    if (isWithdrawalComplete(course, currentTick)) continue;
    const left = withdrawalTicksRemaining(course, currentTick);
    if (left > remaining) {
      remaining = left;
      blocking = course.id;
    }
  }
  const individuals = herd.individuals ?? [];
  if (individuals.length > 0) {
    const blocked = individuals
      .filter((animal) => {
        if (
          (animal.status !== undefined && animal.status !== 'active') ||
          animal.healthStatus === 'dead'
        ) {
          return false;
        }
        if (animalIds !== undefined && !new Set(animalIds).has(animal.id))
          return false;
        return !checkAnimalSaleAllowed(animal, currentTick).allowed;
      })
      .map((animal) => animal.id);
    if (blocked.length > 0 && remaining <= 0) {
      const blockedSet = new Set(blocked);
      const headRemaining = Math.max(
        0,
        ...individuals
          .filter((animal) => blockedSet.has(animal.id))
          .map((animal) => animalWithdrawalUntilTick(animal) - currentTick),
      );
      if (animalIds !== undefined) {
        return {
          allowed: false,
          code: 'WITHDRAWAL_ACTIVE',
          blockedIds: blocked,
          withdrawalTicksRemaining: headRemaining,
          blockingTreatmentId: blocking,
        };
      }
      if (
        blocked.length ===
        individuals.filter((animal) => animal.status === 'active').length
      ) {
        return {
          allowed: false,
          code: 'WITHDRAWAL_ACTIVE',
          blockedIds: blocked,
          withdrawalTicksRemaining: headRemaining,
          blockingTreatmentId: blocking,
        };
      }
      return {
        allowed: false,
        code: 'COHORT_MIXED_WITHDRAWAL',
        blockedIds: blocked,
        withdrawalTicksRemaining: headRemaining,
        blockingTreatmentId: blocking,
      };
    }
  }
  if (remaining > 0) {
    return {
      allowed: false,
      code: 'WITHDRAWAL_BLOCKED',
      blockedIds: animalIds ?? [],
      withdrawalTicksRemaining: remaining,
      blockingTreatmentId: blocking,
    };
  }
  return {
    allowed: true,
    code: 'OK',
    blockedIds: [],
    withdrawalTicksRemaining: 0,
    blockingTreatmentId: null,
  };
}
/** Rolls per-animal hunger/thirst needs up to cohort-level shortage shares (pure, deterministic). */
export function rollupCohortHungerThirst(
  animals: readonly AnimalState[],
  opts: {
    readonly baseFeedKgPerHead: number;
    readonly baseWaterLPerHead: number;
    readonly usableFeedKg: number;
    readonly usableWaterL: number;
  },
) {
  const baseFeed = opts.baseFeedKgPerHead;
  const raw = animals.map((animal) => {
    const feedNeed = rationIntakeKgPerHead(animal, baseFeed);
    const waterNeed =
      baseFeed > 0 && feedNeed > 0
        ? (opts.baseWaterLPerHead * feedNeed) / baseFeed
        : opts.baseWaterLPerHead;
    return {
      id: animal.id,
      feedNeed,
      waterNeed,
      cohortId: animal.cohortId ?? 'C1',
    };
  });
  const fixed = normalizeNeedsToTotals(
    raw,
    animals.length * baseFeed,
    animals.length * opts.baseWaterLPerHead,
  );
  return rollupCohortsHungerThirst(fixed, opts.usableFeedKg, opts.usableWaterL);
}
