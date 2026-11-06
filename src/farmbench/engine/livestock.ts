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

/** Advances a livestock group by one day. */
export function updateLivestock(
  group: LivestockGroup,
  update: LivestockUpdate,
): LivestockGroup {
  const feedNeeded = group.head * update.feedKgPerHead;
  const waterNeeded = group.head * update.waterLPerHead;
  const feedConsumedKg = Math.min(group.feedReserveKg, feedNeeded);
  const waterConsumedL = Math.min(group.waterReserveL, waterNeeded);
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
            ((group.feedReserveValueCents ?? 0) * feedConsumedKg) /
              group.feedReserveKg,
          )
      : 0;
  const healthPct = starved
    ? Math.max(0, group.healthPct - 2.5)
    : Math.min(100, group.healthPct + 0.25);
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
    productUnits:
      (group.productUnits ?? 0) + head * (update.productUnitsPerHead ?? 0),
    manureKg: (group.manureKg ?? 0) + head * (update.manureKgPerHead ?? 0),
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
