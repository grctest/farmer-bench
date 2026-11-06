import type { SimClock } from './clock.ts';
import { accountBalanceCents, post } from './ledger.ts';
import { qualityAdjustedPriceCents } from './market-sale-paths.ts';
import {
  createMarketState,
  type ForwardMarketingContract,
  marketCrop,
  marketPrice,
  sellSpotLot,
} from './markets.ts';
import type { FarmState } from './state/types.ts';

export const FORWARD_PREMIUM_BPS = 450;
export const FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15;

export interface SignForwardContractInput {
  readonly cropId: string;
  readonly buyer: string;
  readonly quantity: number;
  readonly unit: string;
  readonly basePriceCentsPerUnit: number;
  readonly deliveryDay: number;
}

export function forwardOfferPriceCents(spotPriceCents: number): number {
  if (!Number.isSafeInteger(spotPriceCents) || spotPriceCents <= 0) {
    throw new RangeError(
      'forward offer spot price must be positive whole cents',
    );
  }
  const price = Math.round(
    (spotPriceCents * (10_000 + FORWARD_PREMIUM_BPS)) / 10_000,
  );
  if (!Number.isSafeInteger(price) || price <= 0) {
    throw new RangeError('forward offer price exceeds safe cents');
  }
  return price;
}

export function signForwardContract(
  state: FarmState,
  input: SignForwardContractInput,
): {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
} {
  if (
    input.cropId.length === 0 ||
    input.buyer.trim().length === 0 ||
    input.unit.length === 0 ||
    input.unit === 'acre' ||
    !Number.isFinite(input.quantity) ||
    input.quantity <= 0 ||
    !Number.isSafeInteger(input.basePriceCentsPerUnit) ||
    input.basePriceCentsPerUnit <= 0 ||
    !Number.isSafeInteger(input.deliveryDay) ||
    input.deliveryDay < 1 ||
    input.deliveryDay > 365
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'forward contract terms are invalid' },
    };
  }

  const dueYearIndex =
    input.deliveryDay < state.clock.day
      ? state.clock.yearIndex + 1
      : state.clock.yearIndex;
  const market = state.market ?? createMarketState();
  const marketCropId = marketCrop(input.cropId);
  const spotPrice =
    marketPrice(market, marketCropId) || input.basePriceCentsPerUnit;
  let priceCentsPerUnit: number;
  try {
    priceCentsPerUnit = forwardOfferPriceCents(spotPrice);
  } catch (error) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { message: (error as Error).message },
    };
  }
  if (
    !Number.isSafeInteger(Math.round(input.quantity * priceCentsPerUnit)) ||
    Math.round(input.quantity * priceCentsPerUnit) <= 0
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'forward contract notional must be positive safe cents' },
    };
  }

  const id = `FWD-${state.clock.yearIndex}-${state.clock.day}-${String(
    (market.contracts?.length ?? 0) + 1,
  ).padStart(4, '0')}`;
  const contract: ForwardMarketingContract = {
    id,
    cropId: input.cropId,
    buyer: input.buyer.trim(),
    quantity: input.quantity,
    unit: input.unit,
    priceCentsPerUnit,
    deliveryYearIndex: dueYearIndex,
    deliveryDay: input.deliveryDay,
    status: 'open',
    deliveredQuantity: 0,
    shortfallQuantity: 0,
    settlementCents: null,
  };
  const contracts = [...(market.contracts ?? []), contract];
  return {
    state: { ...state, market: { ...market, contracts } },
    code: 'OK',
    data: contract,
  };
}

export function settleDueForwardContracts(
  state: FarmState,
  postingClock: SimClock,
): FarmState {
  if (
    postingClock.phase !== 'evening' ||
    state.market?.contracts === undefined
  ) {
    return state;
  }
  const dueContracts = state.market.contracts.filter(
    (contract) =>
      contract.status === 'open' &&
      (contract.deliveryYearIndex < postingClock.yearIndex ||
        (contract.deliveryYearIndex === postingClock.yearIndex &&
          contract.deliveryDay <= postingClock.day)),
  );
  if (dueContracts.length === 0) return state;

  const updates = new Map<string, ForwardMarketingContract>();
  let next = state;
  for (const contract of dueContracts) {
    let remaining = contract.quantity;
    let deliveredQuantity = 0;
    let revenueCents = 0;
    for (const lot of next.inventory) {
      if (
        remaining <= 0 ||
        lot.productId !== contract.cropId ||
        lot.unit !== contract.unit ||
        lot.quantity <= 0
      ) {
        continue;
      }
      const quantity = Math.min(remaining, lot.quantity);
      const priceCentsPerUnit = qualityAdjustedPriceCents(
        contract.priceCentsPerUnit,
        lot.grade ?? 'US No. 1',
      );
      const sale = sellSpotLot(
        next,
        lot.id,
        contract.cropId,
        quantity,
        priceCentsPerUnit,
        postingClock,
      );
      next = sale.state;
      deliveredQuantity += quantity;
      remaining -= quantity;
      revenueCents += sale.revenueCents;
    }

    const remainingQuantity = Math.max(
      0,
      contract.quantity - deliveredQuantity,
    );
    const shortfallQuantity = remainingQuantity <= 1e-8 ? 0 : remainingQuantity;
    if (shortfallQuantity === 0) deliveredQuantity = contract.quantity;
    const spotPrice =
      marketPrice(
        next.market ?? createMarketState(),
        marketCrop(contract.cropId),
      ) || contract.priceCentsPerUnit;
    const buybackPrice = spotPrice + FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT;
    const penaltyCents = Math.round(shortfallQuantity * buybackPrice);
    if (!Number.isSafeInteger(penaltyCents)) {
      throw new RangeError(`forward contract ${contract.id} penalty is unsafe`);
    }
    if (penaltyCents > 0) {
      const ledger = post(
        next.ledger,
        postingClock,
        `Forward contract shortfall: ${contract.id}`,
        [
          {
            accountId: 'marketing',
            direction: 'debit',
            amountCents: penaltyCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: penaltyCents,
          },
        ],
      );
      next = {
        ...next,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        ledger,
      };
    }
    const settlementCents = revenueCents - penaltyCents;
    if (!Number.isSafeInteger(settlementCents)) {
      throw new RangeError(
        `forward contract ${contract.id} settlement is unsafe`,
      );
    }
    updates.set(contract.id, {
      ...contract,
      status: shortfallQuantity > 0 ? 'defaulted' : 'settled',
      deliveredQuantity,
      shortfallQuantity,
      settlementCents,
    });
  }

  const contracts = (next.market?.contracts ?? []).map(
    (contract) => updates.get(contract.id) ?? contract,
  );
  return {
    ...next,
    market: { ...(next.market ?? createMarketState()), contracts },
  };
}
