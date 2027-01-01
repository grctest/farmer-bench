/**
 * Detail-gated per-head tick advancement: `herd` with no detail seam is a no-op,
 * an existing per-head table is authoritative, `cohort` ensures pen aggregates and
 * `individual` advances the capped per-head table. Resolves pen SEIR prevalence and
 * per-cow dairy SCC back onto herd truth.
 */

import { compareCodeUnits } from '../core/canonical.ts';
import { firstOrThrow } from '../core/first.ts';
import {
  deriveMilkComponents,
  MILK_SCC_THRESHOLDS,
} from './dairy-operations.ts';
import { herdBreedingSpecies } from './livestock-breeding.ts';
import {
  advanceAnimalsGrowth,
  advanceAnimalsSeir,
  advanceDairyCows,
  appendGeneticsRecord,
  calveAnimals,
  cohortHealth,
  dairyPerCow,
  ensureCohorts,
  ensureIndividuals,
  FULL_INDIVIDUAL_TABLE_CAP,
  headDraw,
  highestAnimalSequence,
  isFullTableSpecies,
  type LivestockDetail,
  nextStableAnimalId,
  sireGrowthEpdsFromRecord,
  treatmentIdsFromRecords,
} from './livestock-cohorts.ts';
import { REPRODUCTION_CURVES, weightAtAgeKg } from './livestock-growth.ts';
import type {
  GeneticsRecordState,
  GeneticsState,
} from './state/advanced-systems-state.ts';
import type { AnimalState, CohortState } from './state/realism-contracts.ts';
import type { HerdState } from './state/types.ts';

/** Structured herd detail tick input exchanged between livestock detail tick callers. */
export interface HerdDetailTickInput {
  readonly seed: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: string;
  readonly night: boolean;
  readonly detail: LivestockDetail;
  /** Herd has an active disease (pen-local spread within affected pens). */
  readonly diseaseActive: boolean;
  /** Herd rolled a new infection this tick (seeded into the first pen). */
  readonly newInfection: boolean;
  /** Newborn head added by the herd-level calving this tick. */
  readonly birthGain: number;
  /** Newborns lost at birth (dystocia): marked dead immediately. */
  readonly stillborn?: number;
  /** Head lost to mortality this tick (before births). */
  readonly deaths: number;
  /**
   * Portion of `deaths` attributed to the young-stock hazard (cold-wet,
   * brooder, creep). Those are taken from the youngest active animals first.
   */
  readonly newbornHeadLost?: number;
  readonly milkingsPerDay?: 2 | 3;
  readonly sireId?: string;
  /** Genetics ledger records: resolve parental EPDs and inbreeding at birth. */
  readonly records?: readonly GeneticsRecordState[];
  /** Embryo-transfer donor lineage: applies donor EPDs/inbreeding to calves. */
  readonly donorGenetics?: {
    readonly herdId: string;
    readonly epds: Readonly<Record<string, number>>;
    readonly inbreedingPct: number;
  };
  /** Feed sufficiency 0..1 scaling per-head gain. */
  readonly feedShare?: number;
  /** Absolute tick for the per-cow withdrawal check in the dairy roll-up. */
  readonly currentTick?: number;
  readonly treatmentIds?: ReadonlySet<string>;
}

// @lat: [[livestock#Livestock and apiary#Herds]]
/**
 * Pen SEIR prevalence from the per-head table: exposed + infected over active
 * head, clamped to 0..100. An empty or sentinel table is not a whole-herd
 * authority and reports 0. Uses no draw — the health statuses were already
 * resolved by `advanceAnimalsSeir` on the registered `herd.individual` stream.
 */
export function penSeirPrevalencePct(
  animals: readonly AnimalState[] | undefined,
): number {
  if (animals === undefined || animals.length === 0) return 0;
  const active = animals.filter(
    (animal) => animal.status === 'active' || animal.status === undefined,
  );
  if (active.length === 0) return 0;
  const cases = active.filter(
    (animal) =>
      animal.healthStatus === 'exposed' || animal.healthStatus === 'infected',
  ).length;
  return Math.round(Math.min(100, (cases / active.length) * 100) * 1000) / 1000;
}

/** Hard ceiling on the per-head SCC rolled up to the collected-lot gate. */
const PER_HEAD_SCC_CAP = 2_000;
// SEIR exposure draws use indices 0..996; keep mortality selection separate.
const MORTALITY_SELECTION_DRAW_INDEX = 997;

function mortalityHealthRisk(animal: AnimalState): number {
  switch (animal.healthStatus) {
    case 'infected':
      return 3;
    case 'exposed':
      return 2;
    case 'treated':
      return 1;
    default:
      return 0;
  }
}

function mortalityConditionScore(animal: AnimalState): number {
  return typeof animal.bodyConditionScore === 'number' &&
    Number.isFinite(animal.bodyConditionScore)
    ? animal.bodyConditionScore
    : 3;
}

/**
 * Herd dairy authority from the per-cow table: the worst lactating SCC governs the
 * collected lot, clinical cows become mastitis cases, and a clean table returns
 * undefined so legacy herds stay unchanged. Clamped, with no new RNG draws.
 */
function perHeadDairyAuthority(
  animals: readonly AnimalState[],
  opts: { readonly currentTick?: number; readonly daysInMilk: number },
):
  | {
      readonly scc: number;
      readonly mastitis: number;
      readonly milkFatPct: number;
      readonly milkProteinPct: number;
    }
  | undefined {
  const cows = animals.filter(
    (animal) =>
      (animal.status === 'active' || animal.status === undefined) &&
      (animal.scc !== undefined || animal.lactationDay !== undefined),
  );
  if (cows.length === 0) return undefined;
  const perCow = dairyPerCow(cows, {
    ...(opts.currentTick === undefined
      ? {}
      : { currentTick: opts.currentTick }),
  });
  if (perCow.cows.length === 0) return undefined;
  const worstScc = perCow.cows.reduce(
    (worst, cow) => Math.max(worst, cow.scc),
    0,
  );
  const scc = Math.max(0, Math.min(PER_HEAD_SCC_CAP, Math.round(worstScc)));
  const mastitis = Math.min(
    perCow.cows.length,
    perCow.cows.filter((cow) => cow.scc >= MILK_SCC_THRESHOLDS.mastitis).length,
  );
  if (scc <= MILK_SCC_THRESHOLDS.elevated && mastitis === 0) return undefined;
  const components = deriveMilkComponents({
    daysInMilk: Math.max(0, Math.floor(opts.daysInMilk)),
    scc,
    mastitisCases: mastitis,
  });
  return {
    scc,
    mastitis,
    milkFatPct: components.fatPct,
    milkProteinPct: components.proteinPct,
  };
}

/**
 * Generic birth/death ledger rows when no per-head table backs the counts
 * (cohort detail without individuals, or sentinel flocks): keeps the revived
 * ledger complete without inventing per-head identities.
 */
function appendDeltaGenetics(
  genetics: GeneticsState | undefined,
  herd: HerdState,
  birthGain: number,
  deaths: number,
  yearIndex: number,
  day: number,
): GeneticsState | undefined {
  let next = genetics;
  const births = Math.max(0, Math.floor(birthGain));
  for (let birthIndex = 0; birthIndex < births; birthIndex += 1) {
    next = appendGeneticsRecord(next, {
      id: `${herd.id}-B${yearIndex}-${day}-${birthIndex + 1}`,
      herdId: herd.id,
      speciesId: herd.speciesId,
      role: 'offspring',
      bornYearIndex: yearIndex,
      bornDay: day,
      status: 'active',
    });
  }
  const lost = Math.max(0, Math.floor(deaths));
  for (let deathIndex = 0; deathIndex < lost; deathIndex += 1) {
    next = appendGeneticsRecord(next, {
      id: `${herd.id}-D${yearIndex}-${day}-${deathIndex + 1}`,
      herdId: herd.id,
      speciesId: herd.speciesId,
      role: 'offspring',
      bornYearIndex: yearIndex,
      bornDay: day,
      status: 'dead',
    });
  }
  return next;
}

/** True while a per-head row still represents a live animal. */
function isTrackedAnimal(animal: AnimalState): boolean {
  return (
    (animal.status === undefined || animal.status === 'active') &&
    animal.healthStatus !== 'dead'
  );
}

// @lat: [[livestock#Livestock and apiary#Detail levels]]
// @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Reserves and mortality]]
/**
 * Advances cohorts and individuals for one herd tick, attaching detail state and
 * resolving per-head prevalence and dairy authority back onto the herd. Head,
 * health and product math is never rewritten here.
 */
export function advanceHerdDetail(
  herd: HerdState,
  genetics: GeneticsState | undefined,
  input: HerdDetailTickInput,
): {
  readonly herd: HerdState;
  readonly genetics: GeneticsState | undefined;
} {
  const hasDetailSeam =
    (herd.cohorts !== undefined && herd.cohorts.length > 0) ||
    (herd.individuals !== undefined && herd.individuals.length > 0);
  if (input.detail === 'herd' && !hasDetailSeam) return { herd, genetics };
  const priorCohorts =
    herd.cohorts !== undefined && herd.cohorts.length > 0
      ? herd.cohorts
      : ensureCohorts(herd);
  // Sentinel only above the full-table cap (mammals always keep full tables:
  // their caps sit below it). Otherwise the table tracks the whole herd;
  // pre-birth head is the comparison point because newborns are appended
  // below while the herd head already includes them.
  const birthGain = Math.max(0, Math.floor(input.birthGain));
  const preHead = Math.max(0, herd.head - birthGain);
  const fullCap = isFullTableSpecies(herd.speciesId)
    ? Math.max(FULL_INDIVIDUAL_TABLE_CAP, herd.head)
    : FULL_INDIVIDUAL_TABLE_CAP;
  const priorIndividuals = herd.individuals ?? [];
  const existing = priorIndividuals.filter(isTrackedAnimal);
  let animals: AnimalState[];
  let sentinel: boolean;
  if (existing.length > 0) {
    animals = [...existing].sort((firstAnimal, secondAnimal) =>
      compareCodeUnits(firstAnimal.id, secondAnimal.id),
    );
    sentinel = herd.head > fullCap;
    // Purchase gap (head grew without individual records): top the table up
    // with fresh active records so it keeps tracking the whole herd.
    const gap = Math.max(0, Math.min(preHead, herd.head) - animals.length);
    if (!sentinel && gap > 0) {
      const baseWeight =
        herd.avgWeightKg ??
        weightAtAgeKg(herd.speciesId, herd.daysSinceBirth ?? 30);
      const baseAge = Math.max(0, Math.round(herd.daysSinceBirth ?? 30));
      const sequenceBase = highestAnimalSequence(herd.id, priorIndividuals);
      for (let gapIndex = 0; gapIndex < gap; gapIndex += 1) {
        const headIdx = sequenceBase + gapIndex;
        const sexDraw = headDraw(
          input.seed,
          'herd.individual',
          input.yearIndex,
          input.day,
          input.phase,
          herd.id,
          headIdx,
          8,
        );
        animals.push({
          id: nextStableAnimalId(herd.id, headIdx),
          herdId: herd.id,
          cohortId: priorCohorts[0]?.id ?? `${herd.id}-C1`,
          sex: herd.speciesId === 'layer' || sexDraw < 0.5 ? 'female' : 'male',
          ageDays: baseAge,
          weightKg: Math.round(baseWeight * 100) / 100,
          healthStatus: 'healthy',
          status: 'active',
        });
      }
      animals.sort((firstAnimal, secondAnimal) =>
        compareCodeUnits(firstAnimal.id, secondAnimal.id),
      );
    }
  } else if (input.detail === 'individual' && herd.head > 0) {
    const table = ensureIndividuals(herd, {
      seed: input.seed,
      yearIndex: input.yearIndex,
      day: input.day,
      phase: input.phase,
    });
    animals = [...table.animals];
    sentinel = table.sentinel;
  } else {
    const retainedIndividuals = priorIndividuals.filter(isTrackedAnimal);
    return {
      herd: {
        ...herd,
        cohorts: priorCohorts,
        ...(herd.individuals === undefined
          ? {}
          : { individuals: retainedIndividuals }),
      },
      genetics: appendDeltaGenetics(
        genetics,
        herd,
        input.birthGain,
        input.deaths,
        input.yearIndex,
        input.day,
      ),
    };
  }

  let nextGenetics = genetics;
  let movements: HerdState['movements'] = herd.movements;
  /** Post-SEIR pen prevalence; one authority for the herd prevalence path. */
  let seirPrevalencePct = 0;
  /** Post-cow dairy authority; one authority for the collected-lot gate. */
  let dairyAuthority:
    | {
        readonly scc: number;
        readonly mastitis: number;
        readonly milkFatPct: number;
        readonly milkProteinPct: number;
      }
    | undefined;
  if (sentinel) {
    nextGenetics = appendDeltaGenetics(
      nextGenetics,
      herd,
      input.birthGain,
      input.deaths,
      input.yearIndex,
      input.day,
    );
  }
  if (!sentinel) {
    if (input.night) {
      // Pen-scoped SEIR: spread stays inside affected pens; clean pens see
      // zero pressure (no cross-pen leak). A new herd infection seeds the
      // first pen only, matching the pen-isolation acceptance test.
      const affected = new Set(
        animals
          .filter(
            (animal) =>
              animal.healthStatus === 'exposed' ||
              animal.healthStatus === 'infected',
          )
          .map((animal) => animal.cohortId ?? priorCohorts[0]?.id ?? 'C1'),
      );
      const penPressure: Record<string, number> = { '*': 0 };
      for (const cohort of priorCohorts) penPressure[cohort.id] = 0;
      const firstPen = priorCohorts[0]?.id ?? 'C1';
      if (input.newInfection) {
        penPressure[firstPen] = 0.9;
        for (const id of affected) {
          penPressure[id] = Math.max(penPressure[id] ?? 0, 0.3);
        }
      } else if (input.diseaseActive || affected.size > 0) {
        for (const id of affected) penPressure[id] = 0.3;
      }
      const treatmentIds =
        input.treatmentIds ??
        (herd.treatments === undefined
          ? undefined
          : treatmentIdsFromRecords(herd.treatments));
      animals = [
        ...advanceAnimalsSeir(animals, {
          seed: input.seed,
          yearIndex: input.yearIndex,
          day: input.day,
          phase: input.phase,
          penPressure,
          ...(treatmentIds === undefined ? {} : { treatmentIds }),
        }),
      ];
      seirPrevalencePct = penSeirPrevalencePct(animals);
      if (herd.speciesId === 'dairy_cow') {
        animals = [
          ...advanceDairyCows(animals, {
            seed: input.seed,
            yearIndex: input.yearIndex,
            day: input.day,
            phase: input.phase,
            milkingsPerDay: input.milkingsPerDay ?? 2,
          }),
        ];
        dairyAuthority = perHeadDairyAuthority(animals, {
          daysInMilk: herd.lactationDay ?? 0,
          ...(input.currentTick === undefined
            ? {}
            : { currentTick: input.currentTick }),
        });
      }
    }
    // Sire growth EPDs (weaning/yearling) must reach the live per-head growth
    // step; the persisted herd-level projection is the fallback when the
    // genetics record cannot be resolved.
    const sireIdForGrowth = input.sireId ?? herd.breedingInputs?.sireId;
    const sireRecord =
      sireIdForGrowth === undefined
        ? undefined
        : genetics?.records?.find(
            (record) => record.id === sireIdForGrowth && record.role === 'sire',
          );
    const sireGrowthEpds =
      sireRecord === undefined
        ? undefined
        : sireGrowthEpdsFromRecord(sireRecord);
    animals = [
      ...advanceAnimalsGrowth(animals, {
        feedShare: input.feedShare ?? 1,
        speciesId: herd.speciesId,
        ...(sireGrowthEpds === undefined ? {} : { epds: sireGrowthEpds }),
        ...(sireGrowthEpds !== undefined ||
        herd.sireGrowthProjection === undefined
          ? {}
          : { growthMultiplier: herd.sireGrowthProjection.multiplier }),
      }),
    ];
    // Attribute aggregate losses to the most vulnerable active animals first.
    const remainingDeaths = Math.max(0, Math.floor(input.deaths));
    const deadIds: string[] = [];
    if (remainingDeaths > 0) {
      const sortedAll = [...animals].sort((firstAnimal, secondAnimal) =>
        compareCodeUnits(firstAnimal.id, secondAnimal.id),
      );
      const indexById = new Map(
        sortedAll.map((animal, index) => [animal.id, index]),
      );
      const activeCandidates = sortedAll.filter(
        (animal) =>
          (animal.status === 'active' || animal.status === undefined) &&
          animal.healthStatus !== 'dead',
      );
      // Young-stock hazard losses (cold-wet/brooder/creep) retire the youngest
      // active animals first, so the detail table matches the cohort the model
      // meant to expose rather than generic vulnerability ordering.
      const newbornWanted = Math.max(
        0,
        Math.min(
          activeCandidates.length,
          remainingDeaths,
          Math.floor(input.newbornHeadLost ?? 0),
        ),
      );
      const newbornSelectedIds = new Set(
        [...activeCandidates]
          .sort((first, second) => {
            const ageDifference =
              (first.ageDays ?? Number.MAX_SAFE_INTEGER) -
              (second.ageDays ?? Number.MAX_SAFE_INTEGER);
            if (ageDifference !== 0) return ageDifference;
            return compareCodeUnits(first.id, second.id);
          })
          .slice(0, newbornWanted)
          .map((animal) => animal.id),
      );
      const candidates = activeCandidates
        .filter((animal) => !newbornSelectedIds.has(animal.id))
        .map((animal) => ({
          animal,
          tieBreak: headDraw(
            input.seed,
            'herd.individual',
            input.yearIndex,
            input.day,
            input.phase,
            herd.id,
            indexById.get(animal.id) ?? 0,
            MORTALITY_SELECTION_DRAW_INDEX,
          ),
        }))
        .sort((first, second) => {
          const riskDifference =
            mortalityHealthRisk(second.animal) -
            mortalityHealthRisk(first.animal);
          if (riskDifference !== 0) return riskDifference;
          const injuryDifference =
            Number(second.animal.injuryId !== undefined) -
            Number(first.animal.injuryId !== undefined);
          if (injuryDifference !== 0) return injuryDifference;
          const conditionDifference =
            mortalityConditionScore(first.animal) -
            mortalityConditionScore(second.animal);
          if (conditionDifference !== 0) return conditionDifference;
          return (
            first.tieBreak - second.tieBreak ||
            compareCodeUnits(first.animal.id, second.animal.id)
          );
        });
      const remainingNeed = Math.max(
        0,
        remainingDeaths - newbornSelectedIds.size,
      );
      const selectedDeadIds = new Set(newbornSelectedIds);
      for (const { animal } of candidates.slice(0, remainingNeed)) {
        selectedDeadIds.add(animal.id);
      }
      deadIds.push(...[...selectedDeadIds].sort(compareCodeUnits));
      animals = animals.map((animal) => {
        if (selectedDeadIds.has(animal.id)) {
          return {
            ...animal,
            healthStatus: 'dead' as const,
            status: 'dead' as const,
          };
        }
        return animal;
      });
    }
    // Births: real newborn records with sire/dam + genetics ledger rows.
    let newbornIds: readonly string[] = [];
    if (birthGain > 0) {
      const dams = animals.filter(
        (dam) =>
          (dam.status === 'active' || dam.status === undefined) &&
          (dam.sex === 'female' ||
            dam.sex === undefined ||
            dam.sex === 'unknown'),
      );
      const litterSpecies =
        herd.breeding?.species ?? herdBreedingSpecies(herd.speciesId) ?? 'cow';
      const litter =
        REPRODUCTION_CURVES[litterSpecies]?.litterSize ??
        REPRODUCTION_CURVES['cow']?.litterSize ??
        1;
      const neededDams = Math.min(
        dams.length,
        Math.max(1, Math.ceil(birthGain / Math.max(1, Math.round(litter)))),
      );
      const donor = input.donorGenetics;
      const donorEpds = donor?.epds as
        | import('./livestock-genetics.ts').ExpectedProgenyDifferences
        | undefined;
      const { newborns, genetics: birthGenetics } = calveAnimals(
        animals,
        dams.slice(0, Math.max(0, neededDams)),
        {
          seed: input.seed,
          yearIndex: input.yearIndex,
          day: input.day,
          phase: input.phase,
          herdId: herd.id,
          ...(input.sireId === undefined ? {} : { sireId: input.sireId }),
          ...(input.records === undefined ? {} : { records: input.records }),
          ...(donorEpds === undefined ? {} : { damEpds: donorEpds }),
          speciesId: herd.speciesId,
        },
      );
      const capped = newborns
        .slice(0, birthGain)
        .map((newborn) =>
          donor === undefined ? newborn : { ...newborn, damId: donor.herdId },
        );
      newbornIds = capped.map((newborn) => newborn.id);
      animals = [...animals, ...capped];
      const stillCount = Math.min(
        capped.length,
        Math.max(0, Math.floor(input.stillborn ?? 0)),
      );
      if (stillCount > 0) {
        const stillIds = new Set(
          capped.slice(0, stillCount).map((newborn) => newborn.id),
        );
        animals = animals.map((animal) =>
          stillIds.has(animal.id)
            ? {
                ...animal,
                healthStatus: 'dead' as const,
                status: 'dead' as const,
              }
            : animal,
        );
        deadIds.push(...stillIds);
      }
      for (const record of birthGenetics.slice(0, capped.length)) {
        nextGenetics = appendGeneticsRecord(
          nextGenetics,
          donor === undefined
            ? record
            : {
                ...record,
                ...(donorEpds === undefined ? {} : { epds: { ...donorEpds } }),
                damId: donor.herdId,
                inbreedingCoefficient: donor.inbreedingPct,
              },
        );
      }
      // No dams on record (e.g., purchases without individuals): keep the
      // ledger complete with generic rows for the uncovered remainder.
      const uncoveredBirths = birthGain - capped.length;
      const uncoveredDeaths =
        Math.max(0, Math.floor(input.deaths)) - deadIds.length;
      if (uncoveredBirths > 0 || uncoveredDeaths > 0) {
        nextGenetics = appendDeltaGenetics(
          nextGenetics,
          herd,
          uncoveredBirths,
          uncoveredDeaths,
          input.yearIndex,
          input.day,
        );
      }
    } else if (Math.max(0, Math.floor(input.deaths)) - deadIds.length > 0) {
      nextGenetics = appendDeltaGenetics(
        nextGenetics,
        herd,
        0,
        Math.max(0, Math.floor(input.deaths)) - deadIds.length,
        input.yearIndex,
        input.day,
      );
    }
    // Per-head movement ledger: tag today's herd-level death/birth records
    // with the actual animal ids (capped at 500). Detail mode never invents
    // herd-level records the legacy tick did not create — it only attaches
    // per-head attribution — so herd aggregates stay legacy-identical.
    if (deadIds.length > 0) {
      const deathIds = deadIds.slice(0, 500);
      const deathIdx = (movements ?? []).findIndex(
        (movement) =>
          movement.kind === 'death' &&
          movement.yearIndex === input.yearIndex &&
          movement.day === input.day,
      );
      if (deathIdx >= 0) {
        movements = (movements ?? []).map((movement, movementIndex) =>
          movementIndex === deathIdx
            ? { ...movement, animalIds: deathIds }
            : movement,
        );
      }
      if (nextGenetics?.records !== undefined) {
        const dead = new Set(deadIds);
        nextGenetics = {
          ...nextGenetics,
          records: nextGenetics.records.map((record) =>
            dead.has(record.id) && record.status === 'active'
              ? { ...record, status: 'dead' as const }
              : record,
          ),
        };
      }
    }
    if (newbornIds.length > 0) {
      const birthIds = newbornIds.slice(0, 500);
      const birthIdx = (movements ?? []).findIndex(
        (movement) =>
          movement.kind === 'birth' &&
          movement.yearIndex === input.yearIndex &&
          movement.day === input.day,
      );
      if (birthIdx >= 0) {
        movements = (movements ?? []).map((movement, movementIndex) =>
          movementIndex === birthIdx
            ? { ...movement, animalIds: birthIds }
            : movement,
        );
      }
    }
  }

  // Roll cohorts up from the per-head table; reconcile any residual (e.g.,
  // purchases without individual records) onto the first cohort so the
  // weighted roll-up stays consistent with the legacy herd head.
  animals = animals.filter(isTrackedAnimal);
  const byCohort = new Map<string, AnimalState[]>();
  for (const animal of animals) {
    const key = animal.cohortId ?? priorCohorts[0]?.id ?? 'C1';
    const rows = byCohort.get(key);
    if (rows === undefined) byCohort.set(key, [animal]);
    else rows.push(animal);
  }
  let cohorts: readonly CohortState[] = priorCohorts.map((cohort) => {
    const rows = byCohort.get(cohort.id) ?? [];
    if (rows.length === 0) {
      return sentinel ? cohort : { ...cohort, head: 0, animalIds: [] };
    }
    const roll = cohortHealth(rows);
    return {
      ...cohort,
      head: roll.head,
      avgWeightKg: roll.avgWeightKg,
      healthPct: Math.round(roll.healthPct * 10) / 10,
      animalIds: rows.map((row) => row.id).slice(0, 500),
    };
  });
  const rolledHead = cohorts.reduce(
    (runningTotal, cohort) => runningTotal + cohort.head,
    0,
  );
  if (rolledHead !== herd.head && cohorts.length > 0) {
    const first = firstOrThrow(cohorts, 'herd cohorts');
    const rest = cohorts.slice(1);
    cohorts = [
      { ...first, head: Math.max(0, first.head + (herd.head - rolledHead)) },
      ...rest,
    ];
  }
  return {
    herd: {
      ...herd,
      cohorts,
      individuals: animals,
      ...(movements === undefined ? {} : { movements }),
      // Single authority: when a per-head table exists its pen SEIR result is
      // the within-herd prevalence. The aggregate incidence computed earlier
      // in the tick is deliberately not layered on top (no double-apply).
      ...(seirPrevalencePct > 0
        ? {
            perHeadPrevalencePct: seirPrevalencePct,
            ...(herd.disease === undefined
              ? {}
              : {
                  disease: {
                    ...herd.disease,
                    withinHerdPrevalencePct: seirPrevalencePct,
                  },
                }),
          }
        : {}),
      // The worst per-cow SCC governs the collected lot; a clean table leaves
      // the aggregate SCC/components exactly as the tick settled them.
      ...(dairyAuthority === undefined ? {} : dairyAuthority),
    },
    genetics: nextGenetics,
  };
}
