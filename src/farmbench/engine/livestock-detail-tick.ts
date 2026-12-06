/**
 * Detail-gated per-head tick advancement.
 *
 * `detail:"herd"` without any detail seam returns the herd untouched (the
 * defensive legacy no-op). A state that already carries cohorts/individuals is
 * advanced even on that tier, because the per-head table is authoritative once
 * it exists. `"cohort"` ensures pen aggregates; `"individual"` additionally
 * materializes/advances the per-head table (sentinel-sampled above the cap).
 * This module attaches detail state and resolves the two high-value loops back
 * onto herd truth: pen SEIR prevalence and per-cow dairy SCC/components.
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
  isFullTableSpecies,
  type LivestockDetail,
  nextStableAnimalId,
  treatmentIdsFromRecords,
} from './livestock-cohorts.ts';
import { REPRODUCTION_CURVES, weightAtAgeKg } from './livestock-growth.ts';
import type { GeneticsState } from './state/advanced-systems-state.ts';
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
  readonly milkingsPerDay?: 2 | 3;
  readonly sireId?: string;
  /** Feed sufficiency 0..1 scaling per-head gain. */
  readonly feedShare?: number;
  /** Absolute tick for the per-cow withdrawal check in the dairy roll-up. */
  readonly currentTick?: number;
  readonly treatmentIds?: ReadonlySet<string>;
}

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
 * Herd dairy authority from the per-cow table. The worst lactating cow's SCC
 * governs the collected lot (one high-SCC cow must downgrade it), and the
 * clinical-SCC cow count becomes the herd mastitis count; `dairyPerCow` supplies
 * the per-cow withdrawal/SCC truth and `deriveMilkComponents` derives fat and
 * protein once from that same SCC. A clean table (SCC at/below the elevated
 * band, no clinical cases) returns undefined so legacy clean herds stay
 * unchanged. All values are clamped; there are no new RNG draws.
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

// @lat: [[livestock#Livestock and apiary#Detail levels]]
/**
 * Advances cohorts + individuals for one herd tick. A legacy `detail:"herd"`
 * state with no detail seam is a defensive no-op; a state that already carries
 * a table is advanced regardless of tier. `"cohort"` ensures pen aggregates;
 * `"individual"` additionally materializes/advances the per-head table
 * (sentinel-sampled above the cap). Head/health/product math is never
 * rewritten here — this attaches detail state and resolves the per-head
 * prevalence and dairy authority back onto the herd.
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
  const existing = herd.individuals;
  let animals: AnimalState[];
  let sentinel: boolean;
  if (existing !== undefined && existing.length > 0) {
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
      for (let gapIndex = 0; gapIndex < gap; gapIndex += 1) {
        const headIdx = animals.length;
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
    return {
      herd: { ...herd, cohorts: priorCohorts },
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
    animals = [
      ...advanceAnimalsGrowth(animals, {
        feedShare: input.feedShare ?? 1,
        speciesId: herd.speciesId,
      }),
    ];
    // Attribute aggregate losses to the most vulnerable active animals first.
    const remainingDeaths = Math.max(0, Math.floor(input.deaths));
    const deadIds: string[] = [];
    if (remainingDeaths > 0) {
      const candidates = [...animals]
        .sort((firstAnimal, secondAnimal) =>
          compareCodeUnits(firstAnimal.id, secondAnimal.id),
        )
        .map((animal, headIdx) => ({
          animal,
          tieBreak: headDraw(
            input.seed,
            'herd.individual',
            input.yearIndex,
            input.day,
            input.phase,
            herd.id,
            headIdx,
            MORTALITY_SELECTION_DRAW_INDEX,
          ),
        }))
        .filter(
          ({ animal }) =>
            (animal.status === 'active' || animal.status === undefined) &&
            animal.healthStatus !== 'dead',
        )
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
      const selectedDeadIds = new Set(
        candidates
          .slice(0, remainingDeaths)
          .map(({ animal }) => animal.id),
      );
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
          speciesId: herd.speciesId,
        },
      );
      const capped = newborns.slice(0, birthGain);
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
        nextGenetics = appendGeneticsRecord(nextGenetics, record);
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
  const byCohort = new Map<string, AnimalState[]>();
  for (const animal of animals) {
    const key = animal.cohortId ?? priorCohorts[0]?.id ?? 'C1';
    const rows = byCohort.get(key);
    if (rows === undefined) byCohort.set(key, [animal]);
    else rows.push(animal);
  }
  let cohorts: readonly CohortState[] = priorCohorts.map((cohort) => {
    const rows = byCohort.get(cohort.id) ?? [];
    if (rows.length === 0) return cohort;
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
