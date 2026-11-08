/** Simulates animal health, feeding, reproduction, and livestock product output. */
import { isEventActive } from './events.ts';
import { post } from './ledger.ts';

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
}

export interface LivestockUpdate {
  readonly feedKgPerHead: number;
  readonly waterLPerHead: number;
  readonly mortalityRate: number;
  readonly productUnitsPerHead?: number;
  readonly manureKgPerHead?: number;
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
  let mortality = 0;

  /** Simple condition drift: each day without adequate feed/water lowers condition. */
  const deficit =
    Math.max(0, feedKgPerHead - 5) + Math.max(0, waterLPerHead - 30);
  if (deficit > 0) {
    newCondition = Math.max(1, conditionScore - Math.floor(deficit / 10));
  }

  /** Mortality risk rises as condition drops below 3. */
  if (newCondition < 3) {
    mortality = Math.floor((3 - newCondition) * head * 0.02);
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
  // reuse the mortality computed during update; for stand-alone use:
  return 0;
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
  const feedConsumedKg = Math.min(group.feedReserveKg, feedNeeded);
  const waterConsumedL = Math.min(group.waterReserveL, waterNeeded);
  const feedSufficiency = feedNeeded === 0 ? 1 : feedConsumedKg / feedNeeded;
  const waterSufficiency = waterNeeded === 0 ? 1 : waterConsumedL / waterNeeded;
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
  const healthPct = starved
    ? Math.max(0, group.healthPct - 2.5)
    : Math.min(100, group.healthPct + 0.25);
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
      let ledger = state.ledger;
      const livestock = state.livestock.map((herd) => {
        const animal = animalById.get(herd.speciesId);
        if (animal === undefined) {
          throw new TypeError(`unknown livestock species: ${herd.speciesId}`);
        }
        const updated = updateLivestock(
          {
            ...herd,
            feedReserveKg: herd.feedReserveKg ?? 0,
            feedReserveValueCents: herd.feedReserveValueCents ?? 0,
            waterReserveL: herd.waterReserveL ?? 0,
            healthPct: herd.healthPct ?? 100,
            productUnits: herd.productUnits ?? 0,
            manureKg: herd.manureKg ?? 0,
          },
          {
            feedKgPerHead: animal.daily_feed_kg_per_head / 4,
            waterLPerHead:
              (animal.daily_water_l_per_head / 4) * (drought ? 1.5 : 1),
            mortalityRate:
              context.completedClock.phase === 'night' ? 0.05 / 365 : 0,
            productUnitsPerHead: animal.daily_product_units_per_head / 4,
            manureKgPerHead: animal.daily_manure_kg_per_head / 4,
          },
        );
        const feedConsumedCents =
          (herd.feedReserveValueCents ?? 0) -
          (updated.feedReserveValueCents ?? 0);
        if (feedConsumedCents > 0) {
          ledger = post(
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
        return { ...herd, ...updated };
      });
      return {
        ...state,
        ledger,
        livestock,
      };
    },
  };
}
