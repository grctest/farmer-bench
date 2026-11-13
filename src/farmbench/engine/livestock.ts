/** Simulates animal health, feeding, reproduction, and livestock product output. */
// NOTE (audit 2026-11-09): believed-unused dead code, kept intentionally.
// updateLivestockExtended/mortalityCheck are superseded stubs (the live tick
// uses updateLivestock); milkPriceCents, auctionPriceCents,
// contractQualityGrade, and processorDeliveryAccepted have no callers.
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { careStatus } from './care.ts';
import {
  dailyMilkKg,
  dairyTankTick,
  mastitisSccUplift,
  missedMilkingFactor,
  rebreedingStatus,
  shouldDryOff,
  tankDumpNotice,
} from './dairy-operations.ts';
import { isEventActive } from './events.ts';
import {
  isPastureGrowingSeason,
  MONOGASTRIC_COLD_UPLIFT,
  RUMINANT_COLD_UPLIFT,
  winterRationForHousing,
} from './grazing.ts';
import {
  auPerHeadForSpecies,
  CONFINED_OUTBREAK_MORTALITY_PER_DAY,
  FOX_RAID_TAKE_SHARE,
  overstockingConditionPenalty,
  overstockingMortalityUplift,
  pastureGrowthKgHa,
  RANGE_HEALTH_BONUS,
  stockingDensityAuHa,
} from './housing-grazing.ts';
import { type LedgerState, postLedgerEntry } from './ledger.ts';
import {
  advanceHerdGestation,
  BREEDING_WINDOWS,
  feedConversionGainKg,
  herdBreedingSpecies,
  milkResponseToFeedKg,
} from './livestock-breeding.ts';
import type { LivestockDetail } from './livestock-cohorts.ts';
import {
  bodyConditionScore,
  feedHazard,
  feedHazardLotNotice,
  nextBcsHistory,
} from './livestock-depth.ts';
import { advanceHerdDetail } from './livestock-detail-tick.ts';
import { advanceHerdDisease } from './livestock-disease.ts';
import {
  COHORT_START_WEIGHT_KG,
  cohortDailyMortalityRate,
  cohortGrowthPotentialKg,
  feedHazardHealthFactor,
  processorPickupOutcome,
} from './livestock-health.ts';
import { dystociaAtCalving, herdDiscipline } from './livestock-husbandry.ts';
import { appendHerdMovement } from './livestock-movements.ts';
import { applyMineralTick, recordHerdBirth } from './livestock-nutrition.ts';
import { mitigateThermalLoad, thermalBandsForDay } from './livestock-ration.ts';
import {
  conditionDrift,
  conditionScoreFromHealth,
  dailyMortality,
  feedQualityFromValue,
  waterFreezeFraction,
} from './livestock-reserves.ts';
import { adjustReputation, COUNTERPARTY } from './reputation.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type { HerdState } from './state/types.ts';
import { unattendedLossCoverFactor } from './task-assignments.ts';
import { dailyWeather } from './weather.ts';

/**
 * Housing capacity caps per species (head). Mirrors the buy-side caps in
 * tools/livestock/registry-livestock-sales.ts; duplicated (not imported) to
 * keep the engine/tools architecture boundary.
 */
export const HERD_HOUSING_CAPS: Readonly<Record<string, number>> = {
  layer: 1500,
  broiler: 2500,
  beef_cow_calf: 40,
  feedlot: 60,
  sheep: 80,
  swine: 100,
  dairy_cow: 40,
};

/** Aggregate herd group: headcount, feed/water reserves, and product output. */
export interface LivestockGroup {
  readonly id: string;
  readonly speciesId: string;
  readonly head: number;
  readonly feedReserveKg: number;
  readonly waterReserveL: number;
  readonly healthPct: number;
  readonly feedReserveValueCents?: number;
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
  /** Thermal/disease stress 0..1 used by condition drift. Defaults to 0. */
  readonly stressLoad?: number;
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
  const head = group.head || 1;
  const newAge = ageDays + 1;
  let newCondition = conditionScore;
  const newRepro = reproductionStatus;
  let _mortality = 0;

  /** Simple condition drift: each day without adequate feed/water lowers condition. */
  const deficit =
    Math.max(0, feedKgPerHead - 5) + Math.max(0, waterLPerHead - 30);
  if (deficit > 0) {
    newCondition = Math.max(1, conditionScore - Math.floor(deficit / 10));
  }

  /** Mortality risk rises as condition drops below 3. */
  if (newCondition < 3) {
    _mortality = Math.floor((3 - newCondition) * head * 0.02);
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

/** Returns the number of animals lost to mortality this tick. */
export function mortalityCheck(group: LivestockGroupExtended): number {
  const result = dailyMortality({
    head: group.head,
    conditionScore: group.conditionScore,
    healthPct: group.healthPct,
    feedSufficiency: group.feedReserveKg > 0 ? 1 : 0,
    waterSufficiency: group.waterReserveL > 0 ? 1 : 0,
  });
  return result.headLost;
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
    update.mortalityRate > 1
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
  const waterConsumedL = Math.min(group.waterReserveL, waterNeeded);
  const feedSufficiency =
    feedNeeded === 0
      ? 1
      : Math.min(usableFeedReserveKg, feedNeeded) / feedNeeded;
  const waterSufficiency =
    waterNeeded === 0
      ? 1
      : Math.min(usableWaterReserveL, waterNeeded) / waterNeeded;
  const productionSufficiency = Math.min(feedSufficiency, waterSufficiency);
  const feedReserveKg = group.feedReserveKg - feedConsumedKg;
  const waterReserveL = group.waterReserveL - waterConsumedL;
  const starved =
    group.feedReserveKg < feedNeeded || group.waterReserveL < waterNeeded;
  const mortality = starved
    ? Math.ceil(group.head * update.mortalityRate)
    : Math.floor(group.head * update.mortalityRate);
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
  let healthPct = starved
    ? Math.max(0, group.healthPct - 2.5)
    : Math.min(100, group.healthPct + 0.25);
  let conditionScore = group.conditionScore;
  if (conditionScore !== undefined) {
    const drift = conditionDrift({
      conditionScore,
      feedSufficiency,
      waterSufficiency,
      healthPct,
      thermalStress: update.stressLoad ?? 0,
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
  return {
    ...group,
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

/** Posts bedding consumption: inventory credit against the bedding expense debit. */
function postBedding(
  ledger: LedgerState,
  clock: Parameters<typeof postLedgerEntry>[1],
  valueCents: number,
): LedgerState {
  return postLedgerEntry(ledger, clock, 'Coop bedding', [
    { accountId: 'bedding', direction: 'debit', amountCents: valueCents },
    { accountId: 'inventory', direction: 'credit', amountCents: valueCents },
  ]);
}

/** Consumes one stored-forage product (hay/silage) from inventory lots, FIFO. */
function consumeStoredForage(
  inventory: readonly InventoryLotState[],
  productId: string,
  wantKg: number,
): {
  readonly inventory: readonly InventoryLotState[];
  readonly takenKg: number;
  readonly takenCents: number;
} {
  let remaining = Math.max(0, wantKg);
  let takenKg = 0;
  let takenCents = 0;
  const next = inventory.map((lot) => {
    if (
      lot.productId !== productId ||
      lot.unit !== 'kg' ||
      remaining <= 1e-9 ||
      lot.quantity <= 1e-9
    ) {
      return lot;
    }
    const take = Math.min(lot.quantity, remaining);
    remaining -= take;
    takenKg += take;
    const valueTaken =
      lot.quantity <= take + 1e-9
        ? lot.valueCents
        : Math.round((lot.valueCents * take) / lot.quantity);
    takenCents += valueTaken;
    return {
      ...lot,
      quantity: lot.quantity - take,
      valueCents: lot.valueCents - valueTaken,
    };
  });
  return { inventory: takenKg > 0 ? next : inventory, takenKg, takenCents };
}

/**
 * Winter reserve top-up: moves the herd's hay/silage shortfall from stored
 * forage lots into the feed reserve (no ledger posting — the feed expense
 * books at consumption, matching the feed tool). Returns the topped-up
 * inventory plus the credited kilograms and value.
 */
function topUpWinterReserve(
  inventory: readonly InventoryLotState[],
  shortfallKg: number,
  hayKgPerHead: number,
  silageKgPerHead: number,
): {
  readonly inventory: readonly InventoryLotState[];
  readonly topUpKg: number;
  readonly topUpCents: number;
} {
  const totalPerHead = hayKgPerHead + silageKgPerHead;
  if (!(shortfallKg > 1e-9) || !(totalPerHead > 0)) {
    return { inventory, topUpKg: 0, topUpCents: 0 };
  }
  const hayWant = (shortfallKg * hayKgPerHead) / totalPerHead;
  const silageWant = shortfallKg - hayWant;
  const hay = consumeStoredForage(inventory, 'hay', hayWant);
  const silage = consumeStoredForage(hay.inventory, 'silage', silageWant);
  return {
    inventory: silage.inventory,
    topUpKg: hay.takenKg + silage.takenKg,
    topUpCents: hay.takenCents + silage.takenCents,
  };
}
/** Creates the daily system that updates herds, feed reserves, and livestock finances. */
export function createLivestockSystem(
  catalog: import('../catalog/schemas.ts').AnimalCatalog,
): import('./tick.ts').TickSystem {
  const animalById = new Map(
    catalog.animals.map((animal) => [animal.id, animal]),
  );
  return {
    name: 'livestock',
    run: (state, context) => {
      const drought = isEventActive(
        state.events,
        'drought',
        context.completedClock.ticks,
      );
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
      const coolerFailure = isEventActive(
        state.events,
        'cooler_failure',
        context.completedClock.ticks,
      );
      const seed =
        typeof context.seed === 'string' ? context.seed : 'farmbench';
      const night = context.completedClock.phase === 'night';
      let ledger = state.ledger;
      // Coop bedding draw for litter species (provisional 0.5 kg/head/day).
      // Lots are consumed farm-wide once per tick; a nightly shortfall costs
      // health and raises a notice instead of blocking.
      const BEDDING_KG_PER_HEAD_DAY = 0.5;
      const beddingNeedKg = state.livestock
        .filter(
          (herd) => herd.speciesId === 'layer' || herd.speciesId === 'broiler',
        )
        .reduce(
          (total, herd) =>
            total + Math.ceil((herd.head * BEDDING_KG_PER_HEAD_DAY) / 4),
          0,
        );
      let beddingShort = false;
      let inventory = state.inventory;
      let fields = state.fields;
      if (night) {
        try {
          const wx = dailyWeather(seed, context.completedClock.day);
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
                        wx.precipMm,
                        field.soil.nitrogenKgHa,
                        stage,
                      ),
                  ),
                }
              : field,
          );
        } catch {
          // weather unavailable in unit tests without a seed; skip growth
        }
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
          id: `NOTICE-BEDDING-${context.completedClock.yearIndex}-${context.completedClock.day}`,
          day: context.completedClock.day,
          phase: context.completedClock.phase,
          code: 'BEDDING_SHORT',
          message: 'Coop bedding ran short; flock health is slipping',
        });
      }
      const GROWTH_RATIO: Readonly<Record<string, number>> = {
        feedlot: 7.0,
        swine: 3.2,
        broiler: 1.9,
      };
      const START_WEIGHT_KG: Readonly<Record<string, number>> = {
        feedlot: 380,
        swine: 60,
        broiler: 0.05,
      };
      const CAP_WEIGHT_KG: Readonly<Record<string, number>> = {
        feedlot: 650,
        swine: 140,
        broiler: 3.5,
      };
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
      const livestock = state.livestock.map((herd) => {
        const animal = animalById.get(herd.speciesId);
        if (animal === undefined) {
          throw new TypeError(`unknown livestock species: ${herd.speciesId}`);
        }
        // Ranging fox raids take FOX_RAID_TAKE_SHARE/Night (provisional); confined safe, proofing holds.
        let headAfterFox = herd.head;
        const foxProofed = herd.predatorProofed === true;
        if (
          night &&
          foxRaid &&
          (herd.speciesId === 'layer' || herd.speciesId === 'broiler') &&
          (herd.housing ?? 'confined') === 'range' &&
          !foxProofed
        ) {
          const taken = Math.max(1, Math.ceil(herd.head * FOX_RAID_TAKE_SHARE));
          headAfterFox = Math.max(0, herd.head - taken);
          notices.push({
            id: `NOTICE-FOX-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
            day: context.completedClock.day,
            phase: context.completedClock.phase,
            code: 'FOX_RAID',
            message: `Foxes took ${taken} head from ranging ${herd.id}`,
          });
        }
        const ranging = (herd.housing ?? 'confined') === 'range';
        if (night && foxRaid && foxProofed) {
          notices.push({
            id: `NOTICE-PROOFED-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
            day: context.completedClock.day,
            phase: context.completedClock.phase,
            code: 'PREDATOR_PROOFED',
            message: `Predator proofing held off the fox raid on ${herd.id}`,
          });
        }
        const gestation = advanceHerdGestation(
          herd,
          context.completedClock.phase,
        );
        const calved = gestation.head !== undefined;
        // Birth gain stacks on same-tick losses (fox, smothering, chill)
        // instead of erasing them; without losses this equals the legacy
        // calving head exactly.
        const birthGain =
          calved && gestation.head !== undefined
            ? Math.max(0, gestation.head - herd.head)
            : 0;
        // Chunk-E husbandry discipline: rations, parasites, micro-climates.
        // Every penalty is gated on a management handle, so unmanaged herds
        // keep the legacy dynamics exactly.
        const discipline = herdDiscipline(herd, {
          seed,
          day: context.completedClock.day,
          yearIndex: context.completedClock.yearIndex,
          phase: context.completedClock.phase,
          night,
          clockOrdinal:
            context.completedClock.yearIndex * 365 + context.completedClock.day,
          calvedSwine: calved && herd.speciesId === 'swine',
        });
        const dHealth = night ? discipline.healthPenalty : 0;
        const dMortality = night ? discipline.mortalityRate / 4 : 0;
        if (night && discipline.headLost > 0) {
          headAfterFox = Math.max(0, headAfterFox - discipline.headLost);
        }
        if (night) {
          discipline.notices.forEach((message, noticeIndex) => {
            notices.push({
              id: `NOTICE-DISC-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}-${noticeIndex}`,
              day: context.completedClock.day,
              phase: context.completedClock.phase,
              code: 'HUSBANDRY_DISCIPLINE',
              message: `${herd.id}: ${message}`,
            });
          });
        }
        // Dystocia at natural calvings when a sire weight is on record.
        const dystocia =
          calved && herd.breedingInputs?.sireBirthWeightKg !== undefined
            ? dystociaAtCalving(herd, {
                seed,
                day: context.completedClock.day,
                yearIndex: context.completedClock.yearIndex,
                phase: context.completedClock.phase,
              })
            : null;
        if (
          night &&
          dystocia?.notice !== null &&
          dystocia?.notice !== undefined
        ) {
          notices.push({
            id: `NOTICE-DYSTOCIA-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
            day: context.completedClock.day,
            phase: context.completedClock.phase,
            code: 'DYSTOCIA',
            message: dystocia.notice,
          });
        }
        const priorLactationDay = herd.lactationDay ?? 0;
        const nextDaysSinceBirth = Math.min(
          10_000,
          (herd.daysSinceBirth ?? 0) + 1,
        );
        // Dairy lactation clock resets at calving; mastitis incidence and SCC
        // decay run at Night (provisional seeded rates). Third daily milking
        // lifts yield but doubles mastitis pressure; missed days cut yield
        // via the missed-milking factor; at day 305 the cow enters the dry
        // period, stops milking and needs less feed until the next calving.
        let lactationDay = herd.lactationDay ?? 0;
        let scc = herd.scc ?? 100;
        let mastitis = herd.mastitis ?? 0;
        let missed = herd.missedMilkings ?? 0;
        const milkings = herd.milkingsPerDay ?? 2;
        if (herd.speciesId === 'dairy_cow') {
          if (calved) {
            lactationDay = 0;
            mastitis = 0;
            scc = 80;
            missed = 0;
          } else if (night) {
            lactationDay += 1;
            scc = Math.max(80, Math.round(scc * (mastitis > 0 ? 1 : 0.75)));
            const lastMilked =
              (herd.lastMilkYear ?? -1) * 365 + (herd.lastMilkDay ?? 0);
            const todayOrd =
              context.completedClock.yearIndex * 365 +
              context.completedClock.day;
            missed = todayOrd - lastMilked > 1 ? Math.min(3, missed + 1) : 0;
            const draw = uniform(
              seed,
              'livestock',
              context.completedClock.day,
              rngPhaseCoordinate(
                context.completedClock.yearIndex,
                context.completedClock.phase,
                'health',
                herd.id,
              ),
              0,
            );
            if (draw < (milkings === 3 ? 0.008 : 0.004)) {
              mastitis += 1;
              scc = mastitisSccUplift(scc, 1);
            }
          }
        }
        // NOTE (follow-up): the dry-off feed/milk trade-off advisory
        // (dryOffEconomics) is already wired into the dry_off tool; the tick
        // keeps the hard 305-day cutoff above.
        const dryCow =
          herd.speciesId === 'dairy_cow' && shouldDryOff(lactationDay);
        const newlyDry =
          night && dryCow && !shouldDryOff(priorLactationDay) && !calved;
        if (newlyDry) {
          notices.push({
            id: `NOTICE-DRYOFF-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
            day: context.completedClock.day,
            phase: context.completedClock.phase,
            code: 'DRY_OFF',
            message: `${herd.id} dried off for the pre-calving rest period`,
          });
        }
        // Heat/cold stress (provisional bands) with the standing-shelter
        // mitigation loop applied after: shelter cuts its leg, open keeps legacy.
        const bands = thermalBandsForDay(() =>
          dailyWeather(seed, context.completedClock.day),
        );
        const tMaxC = bands.tMaxC;
        const tMinC = bands.tMinC;
        let thermalMortality = bands.thermalMortality;
        let thermalHealthPenalty = bands.thermalHealthPenalty;
        const relief = mitigateThermalLoad({
          thermalMortality,
          thermalHealthPenalty,
          tMaxC,
          shelterKind: herd.shelterKind,
        });
        thermalMortality = relief.thermalMortality;
        thermalHealthPenalty = relief.thermalHealthPenalty;
        if (night && relief.relieved && relief.note !== null) {
          notices.push({
            id: `NOTICE-SHELTER-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
            day: context.completedClock.day,
            phase: context.completedClock.phase,
            code: 'THERMAL_SHELTERED',
            message: `${herd.id} ${relief.note}`,
          });
        }
        const retainedWaterQuality =
          herd.waterQuality === undefined
            ? {}
            : {
                waterQuality: {
                  ...herd.waterQuality,
                  frozenFraction: waterFreezeFraction(
                    tMinC,
                    herd.waterQuality.heated === true,
                  ),
                },
              };
        let retainedMinerals: Partial<Pick<HerdState, 'minerals'>> = {};
        // Mineral depletion plus the balancing loop: covered herds eat one
        // extra daily need overnight and clear the oldest real flag.
        if (herd.minerals !== undefined) {
          const outcome = applyMineralTick({
            minerals: herd.minerals,
            head: headAfterFox,
            night,
          });
          if (night && outcome.clearedFlag !== null) {
            notices.push({
              id: `NOTICE-MINERAL-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
              day: context.completedClock.day,
              phase: context.completedClock.phase,
              code: 'MINERAL_BALANCED',
              message: `${herd.id} worked down ${outcome.clearedFlag} from the mineral reserve`,
            });
          }
          retainedMinerals = {
            minerals: {
              ...herd.minerals,
              inventoryKg: outcome.inventoryKg,
              deficiencyFlags: outcome.deficiencyFlags,
            },
          };
        }
        // Density pressure: above 85% of the housing cap, crowding costs
        // condition and lives (provisional; mirrors housing-grazing shapes).
        // Range flocks gain a small health bonus but face foxes (above).
        const housingCap = HERD_HOUSING_CAPS[herd.speciesId] ?? 100;
        const densityRatio = headAfterFox / Math.max(1, housingCap);
        const overstock =
          densityRatio > 0.85
            ? Math.min(2, ((densityRatio - 0.85) / 0.15) * 2)
            : 0;
        const diseaseAdvance = night
          ? advanceHerdDisease(
              { ...herd, head: headAfterFox },
              {
                seed,
                day: context.completedClock.day,
                yearIndex: context.completedClock.yearIndex,
                phase: context.completedClock.phase,
                densityRatio,
                ranging,
              },
            )
          : { herd, newInfection: null };
        if (diseaseAdvance.newInfection !== null) {
          notices.push({
            id: `NOTICE-INFECTION-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
            day: context.completedClock.day,
            phase: context.completedClock.phase,
            code: 'HERD_INFECTION',
            message: `${herd.id} tested positive for ${diseaseAdvance.newInfection}; herd quarantined`,
          });
        }
        const activeDisease = diseaseAdvance.herd.disease;
        let diseaseHealthPenalty = 0;
        let diseaseMortality = 0;
        if (activeDisease !== undefined) {
          diseaseHealthPenalty += activeDisease.severity * 2;
          diseaseMortality += (activeDisease.severity * 0.05) / 365;
        }
        if (night && diseaseOutbreak && !ranging) {
          // Confinement concentrates respiratory disease; range dilutes it.
          diseaseHealthPenalty = 1;
          diseaseMortality = CONFINED_OUTBREAK_MORTALITY_PER_DAY;
          notices.push({
            id: `NOTICE-DISEASE-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
            day: context.completedClock.day,
            phase: context.completedClock.phase,
            code: 'DISEASE_OUTBREAK',
            message: `Respiratory disease hits confined ${herd.id}`,
          });
        }
        let mastitisMortality = 0;
        if (night && herd.speciesId === 'dairy_cow' && mastitis >= 4) {
          // Untreated severe mastitis can kill (provisional).
          mastitisMortality = 0.02 / 365;
        }
        const rangeBonus =
          night && ranging && (herd.healthPct ?? 100) < 100
            ? RANGE_HEALTH_BONUS
            : 0;
        let pastureFeedKgPerHead = 0;
        if (
          ['beef_cow_calf', 'feedlot', 'sheep', 'dairy_cow'].includes(
            herd.speciesId,
          )
        ) {
          const pastureIndex = fields.findIndex(
            (field) =>
              (field.pastureAcres ?? 0) > 0 && (field.forageKgHa ?? 0) > 0,
          );
          const pastureField = fields[pastureIndex];
          if (pastureField !== undefined) {
            const availableKg =
              (pastureField.forageKgHa ?? 0) *
              (pastureField.pastureAcres ?? 0) *
              0.25;
            const wantedKg =
              (headAfterFox * animal.daily_feed_kg_per_head * 0.6) / 4;
            const takenKg = Math.min(availableKg, wantedKg);
            pastureFeedKgPerHead = takenKg / Math.max(1, headAfterFox);
            fields = fields.map((field, fieldIndex) =>
              fieldIndex === pastureIndex
                ? {
                    ...field,
                    forageKgHa: Math.max(
                      0,
                      (field.forageKgHa ?? 0) -
                        takenKg / Math.max(1, field.pastureAcres ?? 1),
                    ),
                  }
                : field,
            );
          }
        }
        const pastureAcres = fields.reduce(
          (total, field) => total + (field.pastureAcres ?? 0),
          0,
        );
        // Per-head animal units by species (poultry refined from the legacy
        // per-100-bird flock unit to a per-bird share; ruminants unchanged).
        const grazingDensity =
          pastureAcres > 0
            ? stockingDensityAuHa(
                {
                  head: headAfterFox,
                  animalUnitPerHead: auPerHeadForSpecies(herd.speciesId),
                  dailyForageKgPerAu: animal.daily_feed_kg_per_head,
                },
                pastureAcres,
              )
            : 0;
        const grazingPenalty =
          grazingDensity > 0
            ? overstockingConditionPenalty(grazingDensity, 2)
            : 0;
        const grazingMortality =
          grazingDensity > 0
            ? overstockingMortalityUplift(grazingDensity, 2)
            : 0;
        const baselineNeedPerHead =
          (animal.daily_feed_kg_per_head / 4) * (dryCow ? 0.65 : 1);
        // Winter switchover: outside the pasture growing season, ruminant
        // herds move to stored hay/silage rations (debited from inventory
        // into the reserve below) instead of the baseline ration; the stored
        // amounts already embed the cold uplift. Other species keep the
        // baseline ration with a cold uplift below 0 C.
        const cropYearDay = context.completedClock.day;
        const winterActive =
          Number.isSafeInteger(cropYearDay) &&
          cropYearDay >= 1 &&
          cropYearDay <= 365 &&
          !isPastureGrowingSeason(cropYearDay);
        let feedNeedPerHead = baselineNeedPerHead;
        let winterTopUpKg = 0;
        let winterTopUpCents = 0;
        if (winterActive && headAfterFox > 0) {
          const winterRation = winterRationForHousing({
            speciesId: herd.speciesId,
            housing: ranging ? 'range' : 'confined',
            cropYearDay,
            tMinC,
          });
          const storedPerHeadDay =
            winterRation.hayKgPerHeadDay + winterRation.silageKgPerHeadDay;
          if (storedPerHeadDay > 0) {
            feedNeedPerHead = storedPerHeadDay / 4;
            const shortfallKg = Math.max(
              0,
              feedNeedPerHead * headAfterFox - (herd.feedReserveKg ?? 0),
            );
            if (shortfallKg > 1e-9) {
              const topped = topUpWinterReserve(
                inventory,
                shortfallKg,
                winterRation.hayKgPerHeadDay / 4,
                winterRation.silageKgPerHeadDay / 4,
              );
              inventory = topped.inventory;
              winterTopUpKg = topped.topUpKg;
              winterTopUpCents = topped.topUpCents;
            }
          } else if (tMinC < 0) {
            const ruminant = [
              'beef_cow_calf',
              'dairy_cow',
              'sheep',
              'feedlot',
            ].includes(herd.speciesId);
            feedNeedPerHead =
              baselineNeedPerHead *
              (1 + (ruminant ? RUMINANT_COLD_UPLIFT : MONOGASTRIC_COLD_UPLIFT));
          }
        }
        let feedQuality =
          (herd.feedReserveKg ?? 0) + winterTopUpKg > 0
            ? feedQualityFromValue(
                ((herd.feedReserveValueCents ?? 0) + winterTopUpCents) /
                  ((herd.feedReserveKg ?? 0) + winterTopUpKg || 1),
              )
            : 1;
        // Hazard-lot downgrade: when the active feed lot is one the
        // ingredient lookup flags hazardous, the ration quality is scaled by
        // the hazard factor (high-risk lots assay at 4x tolerance, medium at
        // 2x — provisional, mirroring the lookup without touching it).
        const hazardLot = state.inventory.find(
          (lot) =>
            lot.id === (herd.feedLot?.feedLotId ?? herd.feedQuality?.sourceId),
        );
        if (
          hazardLot !== undefined &&
          hazardLot.unit === 'kg' &&
          feedNeedPerHead > 0
        ) {
          const probe = feedHazard(
            hazardLot.productId,
            Math.max(0, feedNeedPerHead),
          );
          if (probe.hazardous) {
            feedQuality *= feedHazardHealthFactor(
              probe.risk === 'high' ? 4 : 2,
              1,
            );
            // Lot trigger: the downgrade above is never silent — the first
            // night on a hazardous active lot raises a named notice.
            const hazardId = `NOTICE-FEEDHAZARD-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`;
            const hazardNotice = feedHazardLotNotice({
              herdId: herd.id,
              ingredient: hazardLot.productId,
              amountKgPerHead: Math.max(0, feedNeedPerHead),
              clock: context.completedClock,
              night,
              alreadyPosted: notices.some((notice) => notice.id === hazardId),
            });
            if (hazardNotice !== null) notices.push(hazardNotice);
          }
        }
        const waterAvailability =
          (1 - waterFreezeFraction(tMinC, herd.waterQuality?.heated ?? false)) *
          (herd.waterQuality?.qualityScore ?? 1);
        const conditionScore =
          GROWTH_RATIO[herd.speciesId] === undefined
            ? conditionScoreFromHealth(herd.healthPct ?? 100)
            : bodyConditionScore(
                herd.avgWeightKg ?? START_WEIGHT_KG[herd.speciesId] ?? 0,
                CAP_WEIGHT_KG[herd.speciesId] ?? 1,
              );
        const conditionMortality =
          conditionScore < 3 ? (3 - conditionScore) * 0.004 : 0;
        // Feed-sufficiency term for the dairy yield: less feed never raises
        // milk. The factor is exactly 1 whenever pasture plus the usable
        // reserve covers the tick need, so fully-fed baselines are unchanged;
        // short rations scale milk down toward zero (monotone in ration).
        const usableReserveKg =
          ((herd.feedReserveKg ?? 0) + winterTopUpKg) * feedQuality;
        const reserveIntakePerHead =
          headAfterFox > 0 && feedNeedPerHead > 0
            ? Math.min(
                usableReserveKg,
                Math.max(0, feedNeedPerHead - pastureFeedKgPerHead) *
                  headAfterFox,
              ) / headAfterFox
            : 0;
        const milkFeedFactor =
          herd.speciesId === 'dairy_cow' && feedNeedPerHead > 0
            ? milkResponseToFeedKg(
                pastureFeedKgPerHead + reserveIntakePerHead,
                feedNeedPerHead,
                1,
              )
            : 1;
        // Graded warm-tank gate: the failure event warms the persisted tank
        // and milk scales with the graded dump share (non-dairy holds 3 C).
        const tank = dairyTankTick({
          isDairy: herd.speciesId === 'dairy_cow',
          ...(herd.tankTempC === undefined
            ? {}
            : { priorTankTempC: herd.tankTempC }),
          coolerFailure,
        });
        const tankTempC = tank.tankTempC;
        const tankDumpShareValue = tank.dumpShare;
        const updated = updateLivestock(
          {
            ...herd,
            ...(diseaseAdvance.herd.disease === undefined
              ? {}
              : { disease: diseaseAdvance.herd.disease }),
            ...(diseaseAdvance.herd.vaccinations === undefined
              ? {}
              : { vaccinations: diseaseAdvance.herd.vaccinations }),
            head: headAfterFox,
            feedReserveKg: (herd.feedReserveKg ?? 0) + winterTopUpKg,
            feedReserveValueCents:
              (herd.feedReserveValueCents ?? 0) + winterTopUpCents,
            waterReserveL: herd.waterReserveL ?? 0,
            healthPct: herd.healthPct ?? 100,
            productUnits: herd.productUnits ?? 0,
            manureKg: herd.manureKg ?? 0,
            conditionScore,
          },
          {
            feedKgPerHead:
              pastureFeedKgPerHead > 0
                ? Math.max(0, feedNeedPerHead - pastureFeedKgPerHead)
                : feedNeedPerHead,
            waterLPerHead:
              (animal.daily_water_l_per_head / 4) * (drought ? 1.5 : 1),
            mortalityRate:
              (night ? (0.05 / 365) * livestockCoverFactor : 0) +
              (night ? thermalMortality / 4 : 0) +
              (night ? diseaseMortality + mastitisMortality : 0) +
              (night ? conditionMortality / 4 : 0) +
              (night ? grazingMortality / 4 : 0) +
              (night ? (overstock * 0.005) / 365 : 0) +
              (night
                ? cohortDailyMortalityRate(
                    herd.speciesId,
                    herd.avgWeightKg ??
                      COHORT_START_WEIGHT_KG[herd.speciesId] ??
                      0,
                  )
                : 0) +
              dMortality,
            feedQuality,
            waterAvailability,
            stressLoad: Math.min(
              1,
              thermalHealthPenalty / 4 +
                (activeDisease?.severity ?? 0) +
                overstock * 0.25,
            ),
            productUnitsPerHead:
              herd.speciesId === 'dairy_cow' && tankDumpShareValue >= 1
                ? 0
                : herd.speciesId === 'dairy_cow' && shouldDryOff(lactationDay)
                  ? 0
                  : herd.speciesId === 'dairy_cow'
                    ? (dailyMilkKg(
                        {
                          id: herd.id,
                          daysInMilk: lactationDay,
                          peakYieldKg: 27,
                          somaticCellCount: scc,
                          mastitisCases: mastitis,
                        },
                        milkings,
                      ) *
                        2.20462 *
                        missedMilkingFactor(Math.min(3, missed)) *
                        milkFeedFactor *
                        (1 - tankDumpShareValue) *
                        (herd.fedTMRUntilYear !== undefined &&
                        (herd.fedTMRUntilYear >
                          context.completedClock.yearIndex ||
                          (herd.fedTMRUntilYear ===
                            context.completedClock.yearIndex &&
                            (herd.fedTMRUntilDay ?? 0) >=
                              context.completedClock.day))
                          ? 1.1
                          : 1) *
                        Math.max(0.4, 1 - 0.2 * mastitis) *
                        discipline.yieldMultiplier *
                        (wildlife ? 0.9 : 1)) /
                      4
                    : (animal.daily_product_units_per_head *
                        discipline.yieldMultiplier *
                        (wildlife ? 0.9 : 1)) /
                      4,
            manureKgPerHead: animal.daily_manure_kg_per_head / 4,
            // NOTE (follow-up): manure handling labor cost is explicitly
            // not_modeled — the tick books manure kilograms only.
          },
        );
        // Growth-species gain from today's consumed feed (provisional FCR).
        const feedConsumedKg =
          (herd.feedReserveKg ?? 0) - updated.feedReserveKg;
        const ratio = GROWTH_RATIO[herd.speciesId];
        const cap = CAP_WEIGHT_KG[herd.speciesId];
        const startingWeightKg =
          herd.avgWeightKg ?? START_WEIGHT_KG[herd.speciesId] ?? 0;
        const feedGainKg =
          ratio === undefined || herd.head <= 0
            ? 0
            : feedConversionGainKg(feedConsumedKg / herd.head, ratio);
        const gainKg =
          ratio === undefined
            ? 0
            : Math.min(
                feedGainKg,
                cohortGrowthPotentialKg(herd.speciesId, startingWeightKg),
              ) * discipline.gainMultiplier;
        const avgWeightKg =
          ratio === undefined
            ? herd.avgWeightKg
            : Math.min(
                cap ?? Number.POSITIVE_INFINITY,
                startingWeightKg + gainKg,
              );
        const carePenalty = night
          ? careStatus(herd, context.completedClock).healthPenaltyPerDay
          : 0;
        const thermallyStressed =
          thermalHealthPenalty > 0 ||
          diseaseHealthPenalty > 0 ||
          overstock > 0 ||
          rangeBonus > 0 ||
          carePenalty > 0 ||
          dHealth > 0 ||
          (dystocia !== null && dystocia.damHealthPenalty > 0) ||
          (beddingShort &&
            (herd.speciesId === 'layer' || herd.speciesId === 'broiler') &&
            night &&
            updated.healthPct < 100)
            ? {
                ...updated,
                healthPct: Math.max(
                  0,
                  Math.min(
                    100,
                    updated.healthPct -
                      thermalHealthPenalty -
                      diseaseHealthPenalty -
                      overstock * 0.5 +
                      grazingPenalty +
                      rangeBonus -
                      carePenalty -
                      dHealth -
                      (dystocia?.damHealthPenalty ?? 0) -
                      (beddingShort &&
                      (herd.speciesId === 'layer' ||
                        herd.speciesId === 'broiler') &&
                      night &&
                      updated.healthPct < 100
                        ? 0.25
                        : 0),
                  ),
                ),
              }
            : updated;
        if (carePenalty > 0) {
          notices.push({
            id: `NOTICE-CARE-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
            day: context.completedClock.day,
            phase: context.completedClock.phase,
            code: 'CARE_OVERDUE',
            message: `Herd ${herd.id} has overdue husbandry duties`,
          });
        }
        const dumpNotice = tankDumpNotice({
          herdId: herd.id,
          isDairy: herd.speciesId === 'dairy_cow',
          night,
          coolerFailure,
          dumpShare: tankDumpShareValue,
          productUnits: updated.productUnits ?? 0,
          tankTempC,
        });
        if (dumpNotice !== null) {
          notices.push({
            id: `NOTICE-${dumpNotice.idSuffix}-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
            day: context.completedClock.day,
            phase: context.completedClock.phase,
            code: dumpNotice.code,
            message: dumpNotice.message,
          });
        }
        const breedingTag = herdBreedingSpecies(herd.speciesId);
        if (night && breedingTag !== null && herd.breeding?.status !== 'bred') {
          const window = BREEDING_WINDOWS[breedingTag];
          const status = rebreedingStatus({
            species: breedingTag,
            daysSinceBirth: nextDaysSinceBirth,
            gestationDays: window?.gestationDays ?? 283,
          });
          if (status.overdueDays === 60) {
            notices.push({
              id: `NOTICE-REBREED-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
              day: context.completedClock.day,
              phase: context.completedClock.phase,
              code: 'REBREEDING_OVERDUE',
              message: `${herd.id} is 60 days past the target rebreeding window`,
            });
          }
        }
        const feedConsumedCents =
          (herd.feedReserveValueCents ?? 0) -
          (updated.feedReserveValueCents ?? 0);
        if (feedConsumedCents > 0) {
          ledger = postLedgerEntry(
            ledger,
            context.completedClock,
            `Livestock feed: ${herd.id}`,
            [
              {
                accountId: 'feed',
                direction: 'debit',
                amountCents: feedConsumedCents,
              },
              {
                accountId: 'inventory',
                direction: 'credit',
                amountCents: feedConsumedCents,
              },
            ],
          );
        }
        // BCS trend buffer: appended at night only once seeded, so
        // untracked herds keep legacy state.
        const bcsHistory = nextBcsHistory({
          history: herd.conditionScoreHistory,
          conditionScore,
          head: headAfterFox,
          night,
        });
        const bcsHistorySpread =
          bcsHistory === undefined ? {} : { conditionScoreHistory: bcsHistory };
        const finalHerd = {
          ...herd,
          ...thermallyStressed,
          ...retainedWaterQuality,
          ...retainedMinerals,
          daysSinceBirth: nextDaysSinceBirth,
          ...(avgWeightKg === undefined ? {} : { avgWeightKg }),
          ...bcsHistorySpread,
          ...(herd.speciesId === 'dairy_cow'
            ? {
                lactationDay,
                scc: Math.round(scc),
                mastitis,
                missedMilkings: missed,
                tankTempC,
                ...(night && tankDumpShareValue >= 1
                  ? { productUnits: 0 }
                  : {}),
              }
            : {}),
          ...gestation,
          // Birth gain stacks on post-loss, post-mortality head; without
          // same-tick losses this equals the legacy calving head exactly.
          ...(calved ? { head: updated.head + birthGain } : {}),
          ...(dystocia?.calfLost === true ? { head: updated.head } : {}),
        };
        // T7: care-less death writes run only under realism_v1 (index §1.6).
        const deaths = Math.max(0, headAfterFox - updated.head);
        const realismLedger = state.runConfig?.rulesetId === 'realism_v1';
        const withDeaths =
          night && deaths > 0 && (herd.care !== undefined || realismLedger)
            ? appendHerdMovement(finalHerd, {
                kind: 'death',
                head: deaths,
                yearIndex: context.completedClock.yearIndex,
                day: context.completedClock.day,
                premisesId: finalHerd.premisesId ?? `PREM-${herd.id}`,
                note: 'overnight losses',
              })
            : finalHerd;
        if (!calved) return applyDetail(withDeaths, 0, 0);
        const withBirth = recordHerdBirth(withDeaths, context.completedClock);
        const calvedBase =
          dystocia?.calfLost === true
            ? appendHerdMovement(withBirth, {
                kind: 'death',
                head: 1,
                yearIndex: context.completedClock.yearIndex,
                day: context.completedClock.day,
                premisesId: withBirth.premisesId ?? `PREM-${herd.id}`,
                note: 'calf lost to dystocia',
              })
            : appendHerdMovement(withBirth, {
                kind: 'birth',
                head: gestation.head ?? 1,
                yearIndex: context.completedClock.yearIndex,
                day: context.completedClock.day,
                premisesId: withBirth.premisesId ?? `PREM-${herd.id}`,
                note: `calving recorded for ${herd.id}`,
              });
        return applyDetail(
          calvedBase,
          calved ? birthGain : 0,
          dystocia?.calfLost === true && calved ? birthGain : 0,
        );

        /** Applies livestock detail state; legacy `herd` returns untouched. */
        function applyDetail(
          base: HerdState,
          gain: number,
          stillborn: number,
        ): HerdState {
          if (livestockDetail === 'herd') return base;
          // Per-head gain scaling mirrors the herd feed-sufficiency math.
          const need =
            Math.max(0, feedNeedPerHead - pastureFeedKgPerHead) *
            Math.max(1, headAfterFox);
          const advanced = advanceHerdDetail(base, detailGenetics, {
            seed,
            yearIndex: context.completedClock.yearIndex,
            day: context.completedClock.day,
            phase: context.completedClock.phase,
            night,
            detail: livestockDetail,
            diseaseActive: activeDisease !== undefined,
            newInfection: diseaseAdvance.newInfection !== null,
            birthGain: gain,
            stillborn,
            deaths,
            milkingsPerDay: milkings,
            ...(herd.breedingInputs?.sireId === undefined
              ? {}
              : { sireId: herd.breedingInputs.sireId }),
            feedShare:
              need <= 0
                ? 1
                : Math.min(
                    1,
                    (((herd.feedReserveKg ?? 0) + winterTopUpKg) *
                      feedQuality) /
                      need,
                  ),
          });
          detailGenetics = advanced.genetics;
          return advanced.herd;
        }
      });
      let scheduled = state.scheduled;
      let pickupMisses = 0;
      if (night) {
        let wx: { precipMm: number; tMaxC: number } | null = null;
        try {
          const weather = dailyWeather(seed, context.completedClock.day);
          wx = { precipMm: weather.precipMm, tMaxC: weather.tMaxC };
        } catch {
          wx = null;
        }
        const todayOrdinal =
          context.completedClock.yearIndex * 365 + context.completedClock.day;
        scheduled = state.scheduled.map((item) => {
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
                    (total, candidate) => total + (candidate.healthPct ?? 100),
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
            ...(wx === null ? {} : wx),
          });
          if (!outcome.missed) return item;
          pickupMisses += 1;
          const amount = item.amountCents ?? 0;
          const reducedAmount = Math.max(
            0,
            Math.round(amount * (1 - outcome.penaltyPct / 100)),
          );
          const rescheduledOrdinal = dueOrdinal + 3;
          notices.push({
            id: `NOTICE-PICKUP-${item.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
            day: context.completedClock.day,
            phase: context.completedClock.phase,
            code: 'PROCESSOR_PICKUP_MISSED',
            message: `Processor pickup missed (${outcome.reason}); delivery rescheduled and payment cut ${outcome.penaltyPct}%`,
          });
          return {
            ...item,
            amountCents: reducedAmount,
            dueYearIndex: Math.floor((rescheduledOrdinal - 1) / 365),
            dueDay: ((rescheduledOrdinal - 1) % 365) + 1,
          };
        });
      }
      // livestock: the genetics ledger is revived per-head inside
      // advanceHerdDetail (birth rows carry sire/dam + EPDs, deaths mark
      // matched records and tag movement animalIds). Gated behind
      // livestock.detail: `herd` stays legacy-exact (hashes unchanged).
      const genetics = detailGenetics;
      const nextState = {
        ...state,
        ledger,
        inventory,
        notices,
        livestock,
        fields,
        scheduled,
        ...(genetics === state.genetics ? {} : { genetics }),
      };
      return pickupMisses === 0
        ? nextState
        : adjustReputation(
            nextState,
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
  coldStressIndex,
  contractQualityGrade,
  feedHazard,
  heatStressIndex,
  lactationYieldPct,
  milkPriceCents,
  mineralDeficiency,
  processorDeliveryAccepted,
  sccDiscountFactor,
  stressIsDangerous,
  withdrawalComplete,
} from './livestock-depth.ts';
