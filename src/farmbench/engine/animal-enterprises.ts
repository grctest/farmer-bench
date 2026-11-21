/**
 * Wool clipping and on-farm aquaculture.
 *
 * Both enterprises produce saleable inventory lots at published provisional
 * prices and post their costs through the ledger. State is additive, so farms
 * that never build a pond or clip wool remain byte-identical.
 */
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

/** Published wool yield and price (provisional). */
export const WOOL_KG_PER_HEAD = 3.5;
export const WOOL_CENTS_PER_LB = 113;
export const KG_PER_LB = 0.45359237;

/** Published aquaculture economics (provisional). */
export const POND_CAPITAL_CENTS_PER_ACRE = 400_000;
export const FINGERLING_COST_CENTS = 200;
export const FISH_FEED_CENTS_PER_FINGERLING = 100;
export const FISH_GROWTH_DAYS = 120;
export const FISH_LB_PER_FINGERLING = 1.5;
export const FISH_CENTS_PER_LB = 180;

/** Upper bound on fish ponds. */
export const MAX_FISH_PONDS = 20;

/** Default cull/processing product per species, matching the sale aliases. */
export const CULL_PRODUCT_BY_SPECIES: Readonly<Record<string, string>> = {
  layer: 'spent-hens',
  broiler: 'meat-chicken',
  sheep: 'lamb',
  swine: 'pork',
  feedlot: 'graded-carcass',
  beef_cow_calf: 'cull-cow',
  dairy_cow: 'cull-cow',
};

/** Quantity and catalog-derived value of one cull/processing inventory lot. */
export function livestockProductLotAmounts(input: {
  readonly basePriceCents: number;
  readonly basePriceUnit: string;
  readonly headCount: number;
  readonly avgWeightKg?: number;
  readonly defaultWeightKg?: number;
}): {
  readonly quantity: number;
  readonly unit: string;
  readonly valueCents: number;
} | null {
  const { headCount, basePriceCents, basePriceUnit } = input;
  if (
    !Number.isSafeInteger(headCount) ||
    headCount <= 0 ||
    !Number.isSafeInteger(basePriceCents) ||
    basePriceCents <= 0
  ) {
    return null;
  }
  let quantity = headCount;
  if (basePriceUnit === 'lb') {
    const weightKg =
      typeof input.avgWeightKg === 'number' &&
      Number.isFinite(input.avgWeightKg) &&
      input.avgWeightKg > 0
        ? input.avgWeightKg
        : (input.defaultWeightKg ?? 0);
    if (!(weightKg > 0)) return null;
    quantity = Math.round((headCount * weightKg) / KG_PER_LB);
  }
  if (!Number.isSafeInteger(quantity) || quantity <= 0) return null;
  const valueCents = basePriceCents * quantity;
  if (!Number.isSafeInteger(valueCents) || valueCents <= 0) return null;
  return { quantity, unit: basePriceUnit, valueCents };
}

/** One fish pond. */
export interface FishPondState {
  readonly id: string;
  readonly acres: number;
  readonly installedYearIndex: number;
  readonly installedDay: number;
  readonly fingerlings?: number;
  readonly stockedYearIndex?: number;
  readonly stockedDay?: number;
}

/** Aquaculture collection on extended state. */
export interface AquacultureState {
  readonly ponds: readonly FishPondState[];
}

/** Extended-systems augmentation (additive and optional). */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly aquaculture?: AquacultureState;
  }
}

/** Result of an animal enterprise action. */
export type AnimalEnterpriseResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly quantity: number;
      readonly revenueCents: number;
    }
  | { readonly ok: false; readonly code: string };

/** Takes one annual wool clip and creates a saleable wool lot. */
export function shearWool(
  state: FarmState,
  herdId: string,
  clock: SimClock,
): AnimalEnterpriseResult {
  const index = state.livestock.findIndex((herd) => herd.id === herdId);
  const herd = state.livestock[index];
  if (herd === undefined) return { ok: false, code: 'UNKNOWN_HERD' };
  if (herd.speciesId !== 'sheep') {
    return { ok: false, code: 'WRONG_SPECIES' };
  }
  if (herd.woolLastShearYearIndex === clock.yearIndex) {
    return { ok: false, code: 'ALREADY_SHEARED' };
  }
  if (herd.head <= 0) return { ok: false, code: 'EMPTY_HERD' };
  const quantityLb = Math.round((herd.head * WOOL_KG_PER_HEAD) / KG_PER_LB);
  const valueCents = quantityLb * WOOL_CENTS_PER_LB;
  const livestock = [...state.livestock];
  livestock[index] = { ...herd, woolLastShearYearIndex: clock.yearIndex };
  return {
    ok: true,
    quantity: quantityLb,
    revenueCents: 0,
    state: {
      ...state,
      livestock,
      inventory: [
        ...state.inventory,
        {
          id: `WOOL-${clock.yearIndex}-${herdId}`,
          productId: 'wool',
          quantity: quantityLb,
          unit: 'lb',
          valueCents,
          grade: 'A',
        },
      ],
    },
  };
}

/** Builds a fish pond as a capital structure. */
export function buildFishPond(
  state: FarmState,
  acres: number,
  clock: SimClock,
): AnimalEnterpriseResult {
  if (!Number.isFinite(acres) || acres <= 0) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const capitalCents = Math.round(acres * POND_CAPITAL_CENTS_PER_ACRE);
  if (state.finance.cashCents < capitalCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const pond: FishPondState = {
    id: `POND-${clock.yearIndex}-${(state.extendedSystems?.aquaculture?.ponds ?? []).length + 1}`,
    acres,
    installedYearIndex: clock.yearIndex,
    installedDay: clock.day,
  };
  const ledger = postLedgerEntry(state.ledger, clock, `Fish pond ${pond.id}`, [
    { accountId: 'equipment', direction: 'debit', amountCents: capitalCents },
    { accountId: 'cash', direction: 'credit', amountCents: capitalCents },
  ]);
  return {
    ok: true,
    quantity: acres,
    revenueCents: 0,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      structures: [
        ...state.structures,
        {
          id: pond.id,
          name: 'Fish pond',
          capacity: Math.round(acres),
          capacityUnit: 'acres',
          condition: 100,
          resaleValueCents: Math.round(capitalCents * 0.5),
        },
      ],
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: {
          ponds: [...(state.extendedSystems?.aquaculture?.ponds ?? []), pond],
        },
      },
    },
  };
}

/** Stocks a pond with fingerlings and feed. */
export function stockFishPond(
  state: FarmState,
  pondId: string,
  fingerlings: number,
  clock: SimClock,
): AnimalEnterpriseResult {
  const ponds = state.extendedSystems?.aquaculture?.ponds ?? [];
  const index = ponds.findIndex((pond) => pond.id === pondId);
  const pond = ponds[index];
  if (pond === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (pond.fingerlings !== undefined) {
    return { ok: false, code: 'ALREADY_STOCKED' };
  }
  if (!Number.isSafeInteger(fingerlings) || fingerlings < 1) {
    return { ok: false, code: 'INVALID_QUANTITY' };
  }
  const costCents =
    fingerlings * (FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING);
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const ledger = postLedgerEntry(state.ledger, clock, `Stocking ${pondId}`, [
    { accountId: 'livestock', direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  const stocked = [...ponds];
  stocked[index] = {
    ...pond,
    fingerlings,
    stockedYearIndex: clock.yearIndex,
    stockedDay: clock.day,
  };
  return {
    ok: true,
    quantity: fingerlings,
    revenueCents: 0,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: { ponds: stocked },
      },
    },
  };
}

/** Harvests a mature pond into a saleable fish lot. */
export function harvestFishPond(
  state: FarmState,
  pondId: string,
  clock: SimClock,
): AnimalEnterpriseResult {
  const pond = (state.extendedSystems?.aquaculture?.ponds ?? []).find(
    (entry) => entry.id === pondId,
  );
  if (pond === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (
    pond.fingerlings === undefined ||
    pond.stockedYearIndex === undefined ||
    pond.stockedDay === undefined
  ) {
    return { ok: false, code: 'POND_NOT_STOCKED' };
  }
  const daysGrowing =
    (clock.yearIndex - pond.stockedYearIndex) * 365 +
    (clock.day - pond.stockedDay);
  if (daysGrowing < FISH_GROWTH_DAYS) {
    return { ok: false, code: 'NOT_READY' };
  }
  const quantityLb = Math.round(pond.fingerlings * FISH_LB_PER_FINGERLING);
  return {
    ok: true,
    quantity: quantityLb,
    revenueCents: 0,
    state: {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: `FISH-${pondId}-${clock.yearIndex}`,
          productId: 'fish',
          quantity: quantityLb,
          unit: 'lb',
          valueCents: quantityLb * FISH_CENTS_PER_LB,
          grade: 'A',
        },
      ],
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: {
          ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).map(
            (entry) => {
              if (entry.id !== pondId) return entry;
              const { fingerlings: _harvested, ...rest } = entry;
              void _harvested;
              return rest;
            },
          ),
        },
      },
    },
  };
}

/** Sells fish lots at the published price. */
export function sellFish(
  state: FarmState,
  quantityLb: number,
  clock: SimClock,
): AnimalEnterpriseResult {
  if (!Number.isSafeInteger(quantityLb) || quantityLb <= 0) {
    return { ok: false, code: 'INVALID_QUANTITY' };
  }
  const lots = state.inventory.filter(
    (lot) => lot.productId === 'fish' && lot.unit === 'lb',
  );
  const available = lots.reduce((total, lot) => total + lot.quantity, 0);
  if (quantityLb > available) {
    return { ok: false, code: 'INSUFFICIENT_INVENTORY' };
  }
  let remaining = quantityLb;
  const inventory = [...state.inventory];
  for (const lot of lots) {
    if (remaining <= 0) break;
    const index = inventory.findIndex((entry) => entry.id === lot.id);
    const take = Math.min(remaining, lot.quantity);
    remaining -= take;
    if (take >= lot.quantity) inventory.splice(index, 1);
    else inventory[index] = { ...lot, quantity: lot.quantity - take };
  }
  const revenueCents = quantityLb * FISH_CENTS_PER_LB;
  const ledger = postLedgerEntry(state.ledger, clock, 'Aquaculture sale', [
    { accountId: 'cash', direction: 'debit', amountCents: revenueCents },
    {
      accountId: 'livestock_sales',
      direction: 'credit',
      amountCents: revenueCents,
    },
  ]);
  return {
    ok: true,
    quantity: quantityLb,
    revenueCents,
    state: {
      ...state,
      inventory,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
  };
}
