import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { post } from './ledger.ts';
import type { FarmState } from './state/types.ts';

export interface MarketState {
  readonly pricesCents: Readonly<Record<string, number>>;
}

const BASE_PRICES_CENTS: Readonly<Record<string, number>> = {
  corn: 500,
  soybean: 1200,
  wheat: 600,
  oats: 350,
  barley: 450,
};

export function createMarketState(): MarketState {
  return { pricesCents: { ...BASE_PRICES_CENTS } };
}

export function stepMarketPrices(
  state: MarketState,
  seed: string,
  day: number,
  phase: string,
  yearIndex = 0,
): MarketState {
  const next: Record<string, number> = {};
  for (const [crop, price] of Object.entries(state.pricesCents)) {
    const shock =
      (uniform(
        seed,
        'markets',
        day,
        rngPhaseCoordinate(yearIndex, phase, 'crop', crop),
        0,
      ) -
        0.5) *
      0.02;
    next[crop] = Math.max(1, Math.round(price * (1 + shock)));
  }
  return { pricesCents: next };
}

export function marketPrice(state: MarketState, crop: string): number {
  return state.pricesCents[crop] ?? 0;
}

export function sellSpot(
  farm: FarmState,
  crop: string,
  quantity: number,
  priceCentsPerUnit: number,
): { state: FarmState; revenueCents: number } {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new RangeError('sale quantity must be positive');
  }
  if (!Number.isSafeInteger(priceCentsPerUnit) || priceCentsPerUnit <= 0) {
    throw new RangeError('sale price must be positive whole cents');
  }
  const lotIndex = farm.inventory.findIndex(
    (lot) => lot.productId === crop && lot.quantity > 0,
  );
  if (lotIndex < 0) {
    throw new RangeError(`no inventory lot for ${crop}`);
  }
  const lot = farm.inventory[lotIndex];
  if (lot === undefined || lot.quantity < quantity) {
    throw new RangeError(`insufficient ${crop} inventory`);
  }
  const revenueCents = Math.round(quantity * priceCentsPerUnit);
  if (!Number.isSafeInteger(revenueCents) || revenueCents <= 0) {
    throw new RangeError('sale proceeds must be positive safe cents');
  }
  const cashCents = farm.finance.cashCents + revenueCents;
  if (!Number.isSafeInteger(cashCents)) {
    throw new RangeError('sale proceeds exceed the safe cash balance');
  }
  const inventoryValueReduction =
    quantity === lot.quantity
      ? lot.valueCents
      : Math.round((lot.valueCents * quantity) / lot.quantity);
  const inventory = farm.inventory.map((item, index) =>
    index === lotIndex
      ? {
          ...item,
          quantity: item.quantity - quantity,
          valueCents: Math.max(0, item.valueCents - inventoryValueReduction),
        }
      : item,
  );
  const ledger = post(farm.ledger, farm.clock, `Spot sale: ${crop}`, [
    { accountId: 'cash', direction: 'debit', amountCents: revenueCents },
    { accountId: 'crop_sales', direction: 'credit', amountCents: revenueCents },
  ]);
  return {
    state: {
      ...farm,
      finance: {
        ...farm.finance,
        cashCents,
      },
      inventory,
      ledger,
    },
    revenueCents,
  };
}

export function applyStorageShrink(
  quantity: number,
  shrinkRate: number,
): number {
  return Math.max(0, Math.round(quantity * (1 - shrinkRate)));
}
