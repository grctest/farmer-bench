import { uniqueNoticeId } from '../core/ids.ts';
import { CALIBRATED_DISEASE_RESPONSE } from './calibrated-livestock.ts';
import { extremeSeverityMidpoint } from './calibrated-weather.ts';
import type { SimClock } from './clock.ts';
import { droughtActiveForState, isEventActive } from './events.ts';
import { syncForageProvenance } from './forage.ts';

export {
  cohortSurvivorProjection,
  feedForGainKg,
  manureForDays,
  SPECIES_LIFECYCLE_BASELINES,
  survivorsAfterDays,
} from './calibrated-livestock.ts';

import {
  advancePaddocksNight,
  droughtForageFactor,
  isPastureGrowingSeason,
  winterRationForHousing,
} from './grazing.ts';
import { pastureGrowthKgHa } from './housing-grazing.ts';
import { postLedgerEntry } from './ledger.ts';
import { milkResponseToFeedKg } from './livestock-breeding.ts';
import {
  type LivestockDetail,
  rollupCohortHungerThirst,
} from './livestock-cohorts.ts';
import {
  FEEDLOT_PURCHASE_WEIGHT_KG,
  SPECIES_GROWTH_CURVES,
} from './livestock-growth.ts';
import {
  herdValueAfterMortality,
  PICKUP_GRADE_DOWNGRADE_PCT,
  processorPickupOutcome,
  processorPickupPenaltyPct,
} from './livestock-health.ts';
import { postBedding } from './livestock-nutrition.ts';
import { moveProcessorSlotBookingForDay } from './livestock-processing.ts';
import {
  advanceDiseaseControlZonesNight,
  depopulationPlan,
  recordDiseaseControlZone,
} from './livestock-reportable.ts';
import { conditionDrift } from './livestock-reserves.ts';
import {
  advanceHerdForTick,
  type LivestockHerdTickContext,
} from './livestock-tick.ts';
import {
  livestockWriteOffEntries,
  removeHeadAndValue,
} from './livestock-value.ts';
import { herdWelfare } from './livestock-welfare.ts';
import { powerAvailable } from './power-system.ts';
import { adjustReputation, COUNTERPARTY } from './reputation.ts';
import type { FarmState, HerdState, NoticeState } from './state/types.ts';
import { systemSeed } from './system-seed.ts';
import { unattendedLossCoverFactor } from './task-assignments.ts';
import { weatherForRunDay } from './weather.ts';

export { HERD_HOUSING_CAPS } from './livestock-constants.ts';

/** Growth species share the published curve rather than inline magic numbers. */
export const GROWTH_SPECIES = [
  'feedlot',
  'swine',
  'swine_nursery',
  'swine_sow',
  'broiler',
  'beef_cow_calf',
] as const;

function growthCurve(id: (typeof GROWTH_SPECIES)[number]) {
  const curve = SPECIES_GROWTH_CURVES[id];
  if (curve === undefined) {
    throw new RangeError(`no growth curve for species: ${id}`);
  }
  return curve;
}

export const CALIBRATED_GROWTH_RATIO: Readonly<Record<string, number>> =
  Object.fromEntries(
    GROWTH_SPECIES.map((id) => [id, growthCurve(id).feedConversionRatio]),
  );

export const CALIBRATED_START_WEIGHT_KG: Readonly<Record<string, number>> =
  Object.fromEntries(
    GROWTH_SPECIES.map((id) => [
      id,
      id === 'feedlot'
        ? FEEDLOT_PURCHASE_WEIGHT_KG
        : growthCurve(id).weanWeightKg,
    ]),
  );

export const CALIBRATED_CAP_WEIGHT_KG: Readonly<Record<string, number>> =
  Object.fromEntries(
    GROWTH_SPECIES.map((id) => [id, growthCurve(id).marketWeightKg]),
  );

// @lat: [[livestock#Livestock and apiary#Herds]]

/** Aggregate herd group: headcount, feed/water reserves, and product output. */
export interface LivestockGroup {
  readonly id: string;
  readonly speciesId: string;
  readonly head: number;
  readonly feedReserveKg: number;
  readonly waterReserveL: number;
  readonly healthPct: number;
  readonly feedReserveValueCents?: number;
  /** Optional herd book value; written down proportionally with mortality. */
  readonly valueCents?: number;
  readonly productUnits?: number;
  readonly manureKg?: number;
  /** Optional 1..5 body-condition score; derived from health when absent. */
  readonly conditionScore?: number;
}

/** Per-head daily herd update: rations, water, mortality, and output rates. */
export interface LivestockUpdate {
  readonly feedKgPerHead: number;
  readonly waterLPerHead: number;
  readonly mortalityRate: number;
  readonly productUnitsPerHead?: number;
  readonly manureKgPerHead?: number;
  /** Usable feed share 0..1 (spoilage/mould discount). Defaults to 1. */
  readonly feedQuality?: number;
  /** Share of the water reserve that is drinkable (unfrozen). Defaults to 1. */
  readonly waterAvailability?: number;
  /** Total ration sufficiency, including pasture intake, when already resolved. */
  readonly feedSufficiency?: number;
  /** Total drinkable-water sufficiency when already resolved. */
  readonly waterSufficiency?: number;
  /** Thermal/disease stress 0..1 used by condition drift. Defaults to 0. */
  readonly stressLoad?: number;
  /** Active husbandry/thermal health penalty; suppresses recovery while > 0. */
  readonly healthPenalty?: number;
  /** Explicit integer head loss settled by the live tick's dailyMortality path. */
  readonly mortalityHeadLost?: number;
}

/** Age of the group in days since inception. */
export interface LivestockGroupExtended extends LivestockGroup {
  readonly ageDays: number;
  readonly conditionScore: number; // 1–5, 1=poor, 5=excellent
  readonly reproductionStatus: 'open' | 'bred' | 'dry' | 'lactating';
}

/** Advances a livestock group by one day, updating reserves, health, and product output. */
export function updateLivestockExtended(
  group: LivestockGroupExtended,
  update: LivestockUpdate,
): LivestockGroupExtended {
  const { ageDays, conditionScore, reproductionStatus } = group;
  const { feedKgPerHead, waterLPerHead } = update;
  const head = group.head ?? 1;
  const newAge = ageDays + 1;
  let newCondition = conditionScore;
  const newRepro = reproductionStatus;

  /** Simple condition drift: each day without adequate feed/water lowers condition. */
  const deficit =
    Math.max(0, feedKgPerHead - 5) + Math.max(0, waterLPerHead - 30);
  if (deficit > 0) {
    newCondition = Math.max(1, conditionScore - Math.floor(deficit / 10));
  }

  /** Product yield only from lactating groups. */
  const productUnits =
    reproductionStatus === 'lactating' ? Math.floor(head * 2.5) : 0;

  /** Bedding use: 0.5 kg per head per day. */
  const manureKg = Math.floor(head * 1.5);

  /** Water reserve update. */
  const newWater = Math.max(0, group.waterReserveL - waterLPerHead * head + 30);

  /** Feed reserve update. */
  const newFeed = Math.max(0, group.feedReserveKg - feedKgPerHead * head + 10);

  return {
    ...group,
    ageDays: newAge,
    conditionScore: newCondition,
    reproductionStatus: newRepro,
    feedReserveKg: newFeed,
    waterReserveL: newWater,
    manureKg,
    productUnits,
    head,
  };
}

/** Potential product units given current group state. */
export function productYield(group: LivestockGroupExtended): number {
  return group.productUnits || 0;
}

/** Advances a livestock group by one day. */
export function updateLivestock(
  group: LivestockGroup,
  update: LivestockUpdate,
): LivestockGroup {
  const groupQuantities = [
    group.feedReserveKg,
    group.waterReserveL,
    group.feedReserveValueCents ?? 0,
    group.productUnits ?? 0,
    group.manureKg ?? 0,
  ];
  if (
    !Number.isSafeInteger(group.head) ||
    group.head < 0 ||
    groupQuantities.some((value) => !Number.isFinite(value) || value < 0) ||
    !Number.isSafeInteger(group.feedReserveValueCents ?? 0) ||
    !Number.isFinite(group.healthPct) ||
    group.healthPct < 0 ||
    group.healthPct > 100
  ) {
    throw new RangeError('livestock group state is invalid');
  }
  const updateRates = [
    update.feedKgPerHead,
    update.waterLPerHead,
    update.mortalityRate,
    update.productUnitsPerHead ?? 0,
    update.manureKgPerHead ?? 0,
    update.feedQuality ?? 1,
    update.waterAvailability ?? 1,
    update.stressLoad ?? 0,
  ];
  if (
    updateRates.some((value) => !Number.isFinite(value) || value < 0) ||
    update.mortalityRate > 1 ||
    (update.mortalityHeadLost !== undefined &&
      (!Number.isSafeInteger(update.mortalityHeadLost) ||
        update.mortalityHeadLost < 0))
  ) {
    throw new RangeError(
      'livestock update values are outside supported ranges',
    );
  }

  const feedNeeded = group.head * update.feedKgPerHead;
  const waterNeeded = group.head * update.waterLPerHead;
  if (!Number.isFinite(feedNeeded) || !Number.isFinite(waterNeeded)) {
    throw new RangeError('livestock requirements must be finite');
  }
  const feedQuality = Math.max(0, Math.min(1, update.feedQuality ?? 1));
  const waterAvailability = Math.max(
    0,
    Math.min(1, update.waterAvailability ?? 1),
  );
  const usableFeedReserveKg = group.feedReserveKg * feedQuality;
  const usableWaterReserveL = group.waterReserveL * waterAvailability;
  // Animals still eat the physical ration, but only the usable share counts
  // toward production and condition.
  const feedConsumedKg = Math.min(group.feedReserveKg, feedNeeded);
  // Frozen or otherwise undrinkable water remains in the physical reserve.
  const waterConsumedL = Math.min(usableWaterReserveL, waterNeeded);
  const feedSufficiency =
    update.feedSufficiency ??
    (feedNeeded === 0
      ? 1
      : Math.min(usableFeedReserveKg, feedNeeded) / feedNeeded);
  const waterSufficiency =
    update.waterSufficiency ??
    (waterNeeded === 0
      ? 1
      : Math.min(usableWaterReserveL, waterNeeded) / waterNeeded);
  if (
    !Number.isFinite(feedSufficiency) ||
    feedSufficiency < 0 ||
    feedSufficiency > 1 ||
    !Number.isFinite(waterSufficiency) ||
    waterSufficiency < 0 ||
    waterSufficiency > 1
  ) {
    throw new RangeError('livestock sufficiency must be between 0 and 1');
  }
  const productionSufficiency =
    group.speciesId === 'dairy_cow' && update.feedKgPerHead > 0
      ? Math.min(
          milkResponseToFeedKg(
            feedSufficiency * update.feedKgPerHead,
            update.feedKgPerHead,
            1,
          ),
          waterSufficiency,
        )
      : Math.min(feedSufficiency, waterSufficiency);
  const feedReserveKg = group.feedReserveKg - feedConsumedKg;
  const waterReserveL = group.waterReserveL - waterConsumedL;
  // Fractional rations (winter cold uplift) draw whole-kilogram lots, so the
  // tick need can carry a float tail the reserve cannot exactly match.
  const starved =
    group.feedReserveKg + 1e-9 < feedNeeded ||
    group.waterReserveL + 1e-9 < waterNeeded;
  const shortfallMortalityRate =
    (1 - feedSufficiency) * 0.02 + (1 - waterSufficiency) * 0.035;
  const effectiveMortalityRate = Math.min(
    1,
    update.mortalityRate + shortfallMortalityRate,
  );
  const mortality =
    update.mortalityHeadLost !== undefined
      ? Math.min(group.head, update.mortalityHeadLost)
      : starved
        ? Math.ceil(group.head * effectiveMortalityRate)
        : Math.floor(group.head * effectiveMortalityRate);
  const head = Math.max(0, group.head - mortality);
  const feedValueConsumed =
    group.feedReserveKg > 0
      ? feedConsumedKg >= group.feedReserveKg
        ? (group.feedReserveValueCents ?? 0)
        : Math.round(
            (group.feedReserveValueCents ?? 0) *
              (feedConsumedKg / group.feedReserveKg),
          )
      : 0;
  // Recovery is debt-aware: an active husbandry/thermal penalty caps the
  // +0.25/tick healing so the three non-night ticks cannot erase the daily
  // husbandry debit.
  const healthPenalty = update.healthPenalty ?? 0;
  const recovery = Math.max(0, 0.25 - healthPenalty);
  let healthPct = starved
    ? Math.max(0, group.healthPct - 2.5)
    : recovery > 0
      ? Math.min(100, group.healthPct + recovery)
      : group.healthPct;
  let conditionScore = group.conditionScore;
  if (conditionScore !== undefined) {
    const drift = conditionDrift({
      conditionScore,
      feedSufficiency,
      waterSufficiency,
      healthPct,
      thermalStress: update.stressLoad ?? 0,
      husbandryStress: healthPenalty,
    });
    conditionScore = drift.conditionScore;
    healthPct = Math.max(0, Math.min(100, healthPct + drift.healthDelta));
  }
  const productUnits =
    (group.productUnits ?? 0) +
    head * (update.productUnitsPerHead ?? 0) * productionSufficiency;
  const manureKg = (group.manureKg ?? 0) + head * (update.manureKgPerHead ?? 0);
  if (!Number.isFinite(productUnits) || !Number.isFinite(manureKg)) {
    throw new RangeError('livestock outputs must be finite');
  }
  const valueCents =
    group.valueCents === undefined
      ? undefined
      : removeHeadAndValue(group as HerdState, group.head - head).herd
          .valueCents;
  return {
    ...group,
    ...(valueCents === undefined ? {} : { valueCents }),
    head,
    feedReserveKg,
    feedReserveValueCents: Math.max(
      0,
      (group.feedReserveValueCents ?? 0) - feedValueConsumed,
    ),
    waterReserveL,
    healthPct,
    ...(conditionScore === undefined ? {} : { conditionScore }),
    productUnits,
    manureKg,
  };
}

/** Returns egg/milk production estimate for the group. */
export function productionEstimate(group: LivestockGroup): number {
  if (group.speciesId === 'layer') {
    return Math.round(group.head * 0.85);
  }
  if (group.speciesId === 'dairy_cow') {
    return Math.round(group.head * 25);
  }
  return 0;
}

/** Birth head appended during one tick, read from the new movement rows. */
function birthsAddedThisTick(before: HerdState, after: HerdState): number {
  const prior = new Set(
    (before.movements ?? []).map((movement) => movement.id),
  );
  return (after.movements ?? []).reduce(
    (total, movement) =>
      !prior.has(movement.id) && movement.kind === 'birth'
        ? total + movement.head
        : total,
    0,
  );
}

/**
 * Settles post-tick herd value from gross losses. Births raise head without
 * raising book value, so they are added back before the write-down is priced;
 * the tick's own value reduction is never overwritten upward.
 */
export function settleHerdBookValue(
  herd: HerdState,
  advanced: HerdState,
  births: number,
): HerdState {
  const grossLost = Math.max(
    0,
    herd.head + Math.max(0, births) - advanced.head,
  );
  if (grossLost === 0 || advanced.valueCents === undefined) return advanced;
  return {
    ...advanced,
    valueCents: Math.min(
      advanced.valueCents,
      herdValueAfterMortality(herd, grossLost).valueCents,
    ),
  };
}

/**
 * Executes the calibrated poultry HPAI depopulation order on the Night pass:
 * a severity-1 high-path avian influenza flock is removed, its remaining head
 * is indemnified at the published share exactly once, the book value written
 * off, and the farm-level control zone recorded so product sales stay blocked
 * after the flock leaves the herd list.
 */
function autoDepopulatePoultryHpai(input: {
  readonly state: FarmState;
  readonly livestock: readonly HerdState[];
  readonly ledger: FarmState['ledger'];
  readonly notices: NoticeState[];
  readonly clock: SimClock;
}): {
  readonly state: FarmState;
  readonly livestock: readonly HerdState[];
  readonly ledger: FarmState['ledger'];
} {
  let ledger = input.ledger;
  let zoneState = input.state;
  const kept: HerdState[] = [];
  for (const herd of input.livestock) {
    const isPoultry =
      herd.speciesId === 'layer' || herd.speciesId === 'broiler';
    const disease = herd.disease;
    if (
      !isPoultry ||
      disease === undefined ||
      disease.pathogen !== 'high_path_ai' ||
      !CALIBRATED_DISEASE_RESPONSE.poultryHpai.depopulate
    ) {
      kept.push(herd);
      continue;
    }
    const zoned = recordDiseaseControlZone(
      { ...zoneState, clock: input.clock },
      herd,
    );
    zoneState = { ...zoneState, extendedSystems: zoned.extendedSystems };
    const plan = depopulationPlan(herd, {
      headCount: herd.head,
      reason: 'calibrated poultry HPAI depopulation',
    });
    if (plan.allowed && plan.headCount > 0) {
      const onceKey = `AUTO-DEPOP:${herd.id}:${input.clock.yearIndex}-${input.clock.day}`;
      if (plan.indemnityCents > 0) {
        ledger = postLedgerEntry(
          ledger,
          input.clock,
          `Depopulation indemnity: ${herd.id}`,
          [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: plan.indemnityCents,
            },
            {
              accountId: 'gov_payments',
              direction: 'credit',
              amountCents: plan.indemnityCents,
            },
          ],
          `${onceKey}:indemnity`,
        );
      }
      const writeOff = livestockWriteOffEntries(plan.valueRemovedCents);
      if (writeOff.length > 0) {
        ledger = postLedgerEntry(
          ledger,
          input.clock,
          `Depopulation livestock write-off: ${herd.id}`,
          writeOff,
          `${onceKey}:writeoff`,
        );
      }
      input.notices.push({
        id: uniqueNoticeId(
          `NOTICE-DEPOP-${herd.id}-${input.clock.yearIndex}-${input.clock.day}`,
          input.notices,
        ),
        day: input.clock.day,
        yearIndex: input.clock.yearIndex,
        phase: input.clock.phase,
        code: 'DEPOPULATION_ORDER',
        message: `${herd.id} depopulated ${plan.headCount} head under poultry HPAI control order`,
      });
    }
  }
  return { state: zoneState, livestock: kept, ledger };
}

/** Creates the daily system that updates herds, feed reserves, and livestock finances. */
export function createLivestockSystem(
  catalog: import('../catalog/schemas.ts').AnimalCatalog,
): import('./tick.ts').TickSystem {
  const animalById = new Map<string, (typeof catalog.animals)[number]>(
    catalog.animals.map((animal) => [animal.id, animal]),
  );
  return {
    name: 'livestock',
    run: (state, context) => {
      const drought = droughtActiveForState(state, context.completedClock);
      const wildlife = isEventActive(
        state.events,
        'wildlife',
        context.completedClock.ticks,
      );
      const foxRaid = isEventActive(
        state.events,
        'fox_raid',
        context.completedClock.ticks,
      );
      const diseaseOutbreak = isEventActive(
        state.events,
        'livestock_disease',
        context.completedClock.ticks,
      );
      const coolerFailure =
        isEventActive(
          state.events,
          'cooler_failure',
          context.completedClock.ticks,
        ) || !powerAvailable(state);
      const seed = systemSeed(context);
      // Single regime-aware weather source for the tick.
      const runWx = weatherForRunDay({
        seed,
        climate: state.climate,
        yearIndex: context.completedClock.yearIndex,
        day: context.completedClock.day,
        events: state.events,
        tick: context.completedClock.ticks,
      });
      const night = context.completedClock.phase === 'night';
      const heatDomeMortality = isEventActive(
        state.events,
        'heat_dome',
        context.completedClock.ticks,
      )
        ? extremeSeverityMidpoint('heat_dome', 'livestockHeatMortality')
        : 0;
      let ledger = state.ledger;
      // Bedding draw for housed species, peaking in winter at 1.5x the 0.5
      // kg/day baseline. Range stock does not consume indoor bedding; the draw
      // is allocated in herd order so a shortfall can name the herds that ran
      // short instead of one farm-wide boolean.
      const beddingNeeds: { readonly id: string; readonly needKg: number }[] =
        [];
      for (const herd of state.livestock) {
        if (herd.head <= 0) continue;
        if ((herd.housing ?? 'confined') === 'range') continue;
        const ration = winterRationForHousing({
          speciesId: herd.speciesId,
          housing: herd.housing ?? 'confined',
          cropYearDay: context.completedClock.day,
          tMinC: runWx.tMinC,
        });
        const needKg = Math.ceil((herd.head * ration.beddingKgPerHeadDay) / 4);
        if (needKg > 0) beddingNeeds.push({ id: herd.id, needKg });
      }
      const beddingShortHerdIds: string[] = [];
      {
        let availableKg = state.inventory.reduce(
          (total, lot) =>
            lot.productId === 'straw-bedding'
              ? total + Math.max(0, lot.quantity)
              : total,
          0,
        );
        for (const entry of beddingNeeds) {
          if (availableKg + 1e-9 < entry.needKg) {
            beddingShortHerdIds.push(entry.id);
          }
          availableKg = Math.max(0, availableKg - entry.needKg);
        }
      }
      const beddingShortByHerd = new Set(beddingShortHerdIds);
      const beddingNeedKg = beddingNeeds.reduce(
        (total, entry) => total + entry.needKg,
        0,
      );
      let beddingShort = beddingShortByHerd.size > 0;
      let inventory = state.inventory;
      let fields = state.fields;
      let paddocks = state.paddocks;
      if (night && paddocks !== undefined) {
        paddocks = advancePaddocksNight(paddocks, {
          cropYearDay: context.completedClock.day,
          rainMm: runWx.precipMm,
          windMs: runWx.windMs,
          drought,
          occupiedPaddockIds: new Set(
            state.livestock
              .map((herd) => herd.paddockId)
              .filter((id): id is string => id !== undefined),
          ),
        });
      }
      if (night && isPastureGrowingSeason(context.completedClock.day)) {
        const stage =
          context.completedClock.day < 150
            ? 'early'
            : context.completedClock.day < 260
              ? 'peak'
              : 'late';
        fields = fields.map((field) =>
          (field.pastureAcres ?? 0) > 0
            ? {
                ...field,
                forageKgHa: Math.min(
                  4_000,
                  (field.forageKgHa ?? 0) +
                    pastureGrowthKgHa(
                      runWx.precipMm,
                      field.soil.nitrogenKgHa,
                      stage,
                      droughtForageFactor(drought),
                    ),
                ),
              }
            : field,
        );
      }
      if (beddingNeedKg > 0) {
        let remaining = beddingNeedKg;
        let valueTaken = 0;
        inventory = state.inventory.map((lot) => {
          if (
            lot.productId !== 'straw-bedding' ||
            remaining <= 1e-9 ||
            lot.quantity <= 1e-9
          ) {
            return lot;
          }
          const take = Math.min(lot.quantity, remaining);
          remaining -= take;
          valueTaken +=
            lot.quantity <= take + 1e-9
              ? lot.valueCents
              : Math.round((lot.valueCents * take) / lot.quantity);
          return {
            ...lot,
            quantity: lot.quantity - take,
            valueCents:
              lot.valueCents -
              (lot.quantity <= take + 1e-9
                ? lot.valueCents
                : Math.round((lot.valueCents * take) / lot.quantity)),
          };
        });
        if (remaining > 1e-9) beddingShort = true;
        if (valueTaken > 0) {
          ledger = postBedding(ledger, context.completedClock, valueTaken);
        }
      }
      const notices = [...state.notices];
      if (beddingShort && night) {
        notices.push({
          id: uniqueNoticeId(
            `NOTICE-BEDDING-${context.completedClock.yearIndex}-${context.completedClock.day}`,
            notices,
          ),
          day: context.completedClock.day,
          yearIndex: context.completedClock.yearIndex,
          phase: context.completedClock.phase,
          code: isPastureGrowingSeason(context.completedClock.day)
            ? 'BEDDING_SHORT'
            : 'WINTER_BEDDING_SHORT',
          message:
            beddingShortHerdIds.length > 0
              ? `Bedding ran short for ${beddingShortHerdIds.join(', ')}; bedding-sensitive stock health is slipping`
              : 'Bedding ran short; housed stock health is slipping',
        });
      }
      const GROWTH_RATIO = CALIBRATED_GROWTH_RATIO;
      const START_WEIGHT_KG = CALIBRATED_START_WEIGHT_KG;
      const CAP_WEIGHT_KG = CALIBRATED_CAP_WEIGHT_KG;
      const livestockCoverFactor = night
        ? unattendedLossCoverFactor(
            state,
            context.completedClock.yearIndex,
            context.completedClock.day,
          )
        : 1;
      // livestock detail mode: `herd` keeps the legacy path; cohort/individual additionally advances per-head state (never rewriting herd aggregates).
      const livestockDetail: LivestockDetail =
        state.runConfig?.livestock?.detail ?? 'herd';
      let detailGenetics = state.genetics;
      const tickContext: LivestockHerdTickContext = {
        state,
        context,
        animalById,
        beddingShort,
        beddingShortHerdIds: beddingShortByHerd,
        night,
        runWx,
        foxRaid,
        drought,
        coolerFailure,
        diseaseOutbreak,
        wildlife,
        livestockCoverFactor,
        livestockDetail,
        seed,
        heatDomeMortality,
        heatedTroughs:
          state.extendedSystems?.waterOps?.heatedTroughs?.slice() ?? [],
        growthRatio: GROWTH_RATIO,
        startWeightKg: START_WEIGHT_KG,
        capWeightKg: CAP_WEIGHT_KG,
        fields,
        paddocks,
        inventory,
        notices,
        ledger,
        detailGenetics,
        pastureFeedKgByHerd: new Map(),
        updateLivestock,
      };
      let livestockBookValueWrittenDownCents = 0;
      const livestock = state.livestock.map((herd) => {
        const advanced = advanceHerdForTick(herd, tickContext);
        const settled = settleHerdBookValue(
          herd,
          advanced,
          birthsAddedThisTick(herd, advanced),
        );
        livestockBookValueWrittenDownCents += Math.max(
          0,
          (herd.valueCents ?? 0) - (settled.valueCents ?? 0),
        );
        return settled;
      });
      if (night && livestockDetail !== 'herd') {
        livestock.forEach((herd, index) => {
          const before = state.livestock[index];
          if (before === undefined) return;
          const animals = herd.individuals ?? [];
          const animal = animalById.get(herd.speciesId);
          if (animals.length === 0 || animal === undefined) return;
          const pastureKg = tickContext.pastureFeedKgByHerd.get(herd.id) ?? 0;
          const hungerThirst = rollupCohortHungerThirst(animals, {
            baseFeedKgPerHead: animal.daily_feed_kg_per_head,
            baseWaterLPerHead: animal.daily_water_l_per_head,
            usableFeedKg:
              (before.feedReserveKg ?? 0) *
                (before.feedQuality?.qualityScore ?? 1) +
              pastureKg * Math.max(1, before.head),
            usableWaterL:
              (before.waterReserveL ?? 0) *
              (before.waterQuality?.qualityScore ?? 1) *
              (1 - (before.waterQuality?.frozenFraction ?? 0)),
          });
          if (
            hungerThirst.flags.feedShortfall ||
            hungerThirst.flags.waterShortfall
          ) {
            notices.push({
              id: uniqueNoticeId(
                `NOTICE-HUNGER-THIRST-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
                notices,
              ),
              day: context.completedClock.day,
              yearIndex: context.completedClock.yearIndex,
              phase: context.completedClock.phase,
              code: 'HERD_HUNGER_THIRST',
              message: `${herd.id}: ${hungerThirst.flags.hungryHeads} hungry, ${hungerThirst.flags.thirstyHeads} thirsty after pasture and reserves`,
            });
          }
        });
      }
      if (night) {
        state.livestock.forEach((before, index) => {
          const after = livestock[index];
          if (after === undefined) return;
          const recordedDeaths = (after.movements ?? []).reduce(
            (total, movement) =>
              movement.kind === 'death' &&
              movement.yearIndex === context.completedClock.yearIndex &&
              movement.day === context.completedClock.day
                ? total + movement.head
                : total,
            0,
          );
          const lost = Math.max(before.head - after.head, recordedDeaths);
          if (lost <= 0) return;
          const pastureKg = tickContext.pastureFeedKgByHerd.get(before.id) ?? 0;
          const cause =
            before.disease?.quarantined === true
              ? 'disease'
              : (before.feedReserveKg ?? 0) <= 0 && pastureKg <= 0
                ? 'feed shortage'
                : (before.waterReserveL ?? 0) <= 0
                  ? 'water shortage'
                  : (before.healthPct ?? 100) < 60
                    ? 'poor health'
                    : 'age and background loss';
          notices.push({
            id: uniqueNoticeId(
              `NOTICE-HERD-ATTRITION-${before.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
              notices,
            ),
            day: context.completedClock.day,
            yearIndex: context.completedClock.yearIndex,
            phase: context.completedClock.phase,
            code: 'HERD_ATTRITION',
            message: `${before.id} lost ${lost} head overnight (${cause})`,
          });
        });
      }
      fields = tickContext.fields;
      paddocks = tickContext.paddocks;
      inventory = tickContext.inventory;
      ledger = tickContext.ledger;
      const livestockWriteOffs = livestockWriteOffEntries(
        livestockBookValueWrittenDownCents,
      );
      if (livestockWriteOffs.length > 0) {
        ledger = postLedgerEntry(
          ledger,
          context.completedClock,
          'Livestock mortality book-value write-down',
          livestockWriteOffs,
          `LIVESTOCK-MORTALITY:${context.completedClock.yearIndex}-${context.completedClock.day}-${context.completedClock.phase}`,
        );
      }
      detailGenetics = tickContext.detailGenetics;
      let scheduled = state.scheduled;
      // A resolved pregnancy (calving or loss) retires its forecast-only due
      // row so the next cycle cannot read a stale parturition date.
      const resolvedBreedingHerds = new Set(
        state.livestock
          .filter((before, index) => {
            const after = livestock[index];
            return (
              before.breeding?.status === 'bred' &&
              after !== undefined &&
              after.breeding?.status !== 'bred'
            );
          })
          .map((herd) => herd.id),
      );
      if (resolvedBreedingHerds.size > 0) {
        scheduled = scheduled.filter((item) => {
          if (item.kind !== 'parturition' || item.forecastOnly !== true) {
            return true;
          }
          if (item.sourceHerdId !== undefined) {
            return !resolvedBreedingHerds.has(item.sourceHerdId);
          }
          return ![...resolvedBreedingHerds].some((herdId) =>
            item.id.startsWith(`BREED-${herdId}-`),
          );
        });
      }
      let pickupMisses = 0;
      const pickupMissesByHerd = new Map<string, number>();
      const pickupSlotMoves: {
        readonly from: { readonly yearIndex: number; readonly day: number };
        readonly to: { readonly yearIndex: number; readonly day: number };
        readonly head: number;
      }[] = [];
      if (night) {
        const wx = { precipMm: runWx.precipMm, tMaxC: runWx.tMaxC };
        const todayOrdinal =
          context.completedClock.yearIndex * 365 + context.completedClock.day;
        scheduled = scheduled.map((item) => {
          if (item.kind !== 'processing') return item;

          const dueOrdinal =
            (item.dueYearIndex ?? context.completedClock.yearIndex) * 365 +
            (item.dueDay ?? 0);
          if (dueOrdinal !== todayOrdinal) return item;
          const speciesHerds = livestock.filter(
            (candidate) => candidate.speciesId === item.productId,
          );
          const welfareScore =
            speciesHerds.length === 0
              ? 60
              : Math.round(
                  speciesHerds.reduce(
                    (total, candidate) =>
                      total +
                      herdWelfare(state, candidate, context.completedClock)
                        .score,
                    0,
                  ) / speciesHerds.length,
                );
          const outcome = processorPickupOutcome({
            seed,
            day: context.completedClock.day,
            yearIndex: context.completedClock.yearIndex,
            phase: context.completedClock.phase,
            itemId: item.id,
            welfareScore,
            ...wx,
          });
          if (!outcome.missed) return item;
          pickupMisses += 1;
          if (item.sourceHerdId !== undefined) {
            pickupMissesByHerd.set(
              item.sourceHerdId,
              (pickupMissesByHerd.get(item.sourceHerdId) ?? 0) + 1,
            );
          }
          const amount = item.amountCents ?? 0;
          const priorMissCount = item.pickupMissCount ?? 0;
          const effectivePenaltyPct = processorPickupPenaltyPct(
            outcome.penaltyPct,
            priorMissCount,
          );
          const effectiveShrinkPct =
            outcome.reason === 'WEATHER' ? outcome.shrinkPct : 0;
          const priorQuantity = item.quantity;
          const shrunkQuantity =
            priorQuantity === undefined
              ? undefined
              : Math.max(
                  1,
                  priorQuantity -
                    Math.round((priorQuantity * effectiveShrinkPct) / 100),
                );
          const gradeDowngradePct =
            priorMissCount === 0 && outcome.gradeDowngrade
              ? PICKUP_GRADE_DOWNGRADE_PCT
              : 0;
          const totalPenaltyPct = effectivePenaltyPct + gradeDowngradePct;
          const reducedAmount = Math.max(
            0,
            Math.round(amount * (1 - totalPenaltyPct / 100)),
          );
          const rescheduledOrdinal = dueOrdinal + 3;
          const pickupMissCount = priorMissCount + 1;
          const missedCents = amount - reducedAmount;
          // The slot reservation moves with the rescheduled pickup so the
          // processor ledger does not keep blocking the missed day.
          pickupSlotMoves.push({
            from: {
              yearIndex: item.dueYearIndex ?? context.completedClock.yearIndex,
              day: item.dueDay ?? 0,
            },
            to: {
              yearIndex: Math.floor((rescheduledOrdinal - 1) / 365),
              day: ((rescheduledOrdinal - 1) % 365) + 1,
            },
            head: shrunkQuantity ?? item.quantity ?? 0,
          });
          const cumulativeMissedCents =
            (item.missedPickupCents ?? 0) + missedCents;
          notices.push({
            id: uniqueNoticeId(
              `NOTICE-PICKUP-${item.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
              notices,
            ),
            day: context.completedClock.day,
            yearIndex: context.completedClock.yearIndex,
            phase: context.completedClock.phase,
            code: 'PROCESSOR_PICKUP_MISSED',
            message:
              `Processor pickup missed (${outcome.reason}); delivery rescheduled` +
              (totalPenaltyPct > 0
                ? ` and payment cut ${totalPenaltyPct}%`
                : ' with no further payment cut') +
              (effectiveShrinkPct > 0
                ? `, shrink ${effectiveShrinkPct}%`
                : '') +
              (gradeDowngradePct > 0 ? ', grade downgraded' : '') +
              ` (${cumulativeMissedCents}c written off, ${reducedAmount}c remaining)`,
          });
          return {
            ...item,
            amountCents: reducedAmount,
            ...(shrunkQuantity === undefined
              ? {}
              : { quantity: shrunkQuantity }),
            ...(effectiveShrinkPct > 0
              ? { shrinkPct: effectiveShrinkPct }
              : {}),
            ...(gradeDowngradePct > 0 ? { gradeDowngrade: true } : {}),
            // The Night processor-miss path is authoritative too: accumulate
            // the value removed from this receivable so `settleProcessingItems`
            // posts the matching once-keyed `losses` write-off. The count keys
            // that posting per miss, so a second miss before settlement is not
            // swallowed by the first key.
            ...(missedCents > 0
              ? {
                  missedPickupCents: cumulativeMissedCents,
                }
              : {}),
            pickupMissCount,
            dueYearIndex: Math.floor((rescheduledOrdinal - 1) / 365),
            dueDay: ((rescheduledOrdinal - 1) % 365) + 1,
          };
        });
        // Parturition rows are forecasts: real calving is driven by
        // `breeding.daysBred`, so clear a due row once the herd is open again.
        scheduled = scheduled.filter((item) => {
          if (item.kind !== 'parturition') return true;
          const dueOrdinal =
            (item.dueYearIndex ?? context.completedClock.yearIndex) * 365 +
            (item.dueDay ?? 0);
          if (dueOrdinal > todayOrdinal) return true;
          const sourceHerd =
            item.sourceHerdId === undefined
              ? livestock.find(
                  (candidate) => candidate.speciesId === item.productId,
                )
              : livestock.find(
                  (candidate) => candidate.id === item.sourceHerdId,
                );
          return sourceHerd?.breeding?.status === 'bred';
        });
      }
      // livestock: the genetics ledger is revived per-head inside
      // advanceHerdDetail (birth rows carry sire/dam + EPDs, deaths mark
      // matched records and tag movement animalIds). Gated behind
      // livestock.detail: `herd` stays legacy-exact (hashes unchanged).
      const genetics = detailGenetics;
      const livestockAfterPickupMisses =
        pickupMissesByHerd.size === 0
          ? livestock
          : livestock.map((herd) => {
              const missed = pickupMissesByHerd.get(herd.id);
              return missed === undefined
                ? herd
                : {
                    ...herd,
                    pickupMisses: (herd.pickupMisses ?? 0) + missed,
                  };
            });
      let diseaseControlZones = night
        ? advanceDiseaseControlZonesNight(
            state.extendedSystems?.diseaseControlZones,
          )
        : state.extendedSystems?.diseaseControlZones;
      // A natural HPAI draw (or any standstill order that is not filed through
      // `report_disease`) stamps the radius on the infected herd only. Mirror
      // it onto the farm-level seam each Night so depopulating that flock
      // cannot lift a zone that still restricts every other premises.
      if (night) {
        let zoned = {
          ...state,
          clock: context.completedClock,
          extendedSystems: {
            ...state.extendedSystems,
            diseaseControlZones,
          },
        } as FarmState;
        for (const candidate of livestockAfterPickupMisses) {
          zoned = recordDiseaseControlZone(zoned, candidate);
        }
        diseaseControlZones = zoned.extendedSystems?.diseaseControlZones;
      }
      let finalLivestock = livestockAfterPickupMisses;
      if (night) {
        const depopulated = autoDepopulatePoultryHpai({
          state: {
            ...state,
            extendedSystems: {
              ...state.extendedSystems,
              diseaseControlZones,
            },
          },
          livestock: livestockAfterPickupMisses,
          ledger,
          notices,
          clock: context.completedClock,
        });
        finalLivestock = depopulated.livestock;
        ledger = depopulated.ledger;
        diseaseControlZones =
          depopulated.state.extendedSystems?.diseaseControlZones;
      }
      let pickupSlotLedger = state.extendedSystems?.processorSlotLedger;
      let pickupSlotUsage = state.extendedSystems?.processorDeliveryUsage;
      for (const move of pickupSlotMoves) {
        if (move.head <= 0) continue;
        const moved = moveProcessorSlotBookingForDay(
          {
            ...state,
            extendedSystems: {
              ...state.extendedSystems,
              ...(pickupSlotLedger === undefined
                ? {}
                : { processorSlotLedger: pickupSlotLedger }),
              ...(pickupSlotUsage === undefined
                ? {}
                : { processorDeliveryUsage: pickupSlotUsage }),
            },
          },
          move.from,
          move.to,
          move.head,
        );
        pickupSlotLedger = moved.ledger ?? pickupSlotLedger;
        pickupSlotUsage = moved.usage ?? pickupSlotUsage;
      }
      const diseaseZonesChanged =
        diseaseControlZones !== undefined &&
        diseaseControlZones !== state.extendedSystems?.diseaseControlZones;
      const slotLedgerChanged =
        pickupSlotLedger !== state.extendedSystems?.processorSlotLedger ||
        pickupSlotUsage !== state.extendedSystems?.processorDeliveryUsage;
      const nextState = {
        ...state,
        ledger,
        inventory,
        notices,
        livestock: finalLivestock,
        fields,
        scheduled,
        ...(paddocks === undefined ? {} : { paddocks }),
        ...(genetics === state.genetics ? {} : { genetics }),
        ...(diseaseZonesChanged || slotLedgerChanged
          ? {
              extendedSystems: {
                ...state.extendedSystems,
                ...(diseaseZonesChanged ? { diseaseControlZones } : {}),
                ...(pickupSlotLedger === undefined ||
                pickupSlotLedger === state.extendedSystems?.processorSlotLedger
                  ? {}
                  : { processorSlotLedger: pickupSlotLedger }),
                ...(pickupSlotUsage === undefined ||
                pickupSlotUsage ===
                  state.extendedSystems?.processorDeliveryUsage
                  ? {}
                  : { processorDeliveryUsage: pickupSlotUsage }),
              },
            }
          : {}),
      };
      // A winter ration draw spends stored hay/silage out of the ordinary
      // inventory row, so the provenance lot is reconciled right away rather
      // than waiting for the next Night pass.
      const reconciled = syncForageProvenance(nextState);
      return pickupMisses === 0
        ? reconciled
        : adjustReputation(
            reconciled,
            COUNTERPARTY.processor,
            -Math.min(6, pickupMisses * 3),
            'processor pickup missed',
          );
    },
  };
}

export {
  auctionPriceCents,
  bodyConditionScore,
  COLD_DANGER_WINDCHILL_C,
  coldStressIndex,
  contractQualityGrade,
  feedHazard,
  HEAT_DANGER_THI,
  heatStressIndex,
  lactationYieldPct,
  milkPriceCents,
  mineralDeficiency,
  processorDeliveryAccepted,
  sccDiscountFactor,
  stressIsDangerous,
  withdrawalComplete,
} from './livestock-depth.ts';
