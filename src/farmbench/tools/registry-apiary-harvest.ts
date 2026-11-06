/** Implements the honey-harvest tool with contract and withdrawal constraints. */
import { activePollinationContractColonyIds } from '../engine/bees.ts';
import { post } from '../engine/ledger.ts';
import type { FarmState } from '../engine/state/types.ts';
import type {
  ToolInvocationContext,
  ToolInvocationResult,
} from './registry-types.ts';

/** Harvests available honey after checking phase, colony, and withdrawal constraints. */
export function harvestApiaryHoney(
  state: FarmState,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  if (state.clock.phase !== 'evening') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { action: 'harvest', requiredPhase: 'evening' },
    };
  }
  const rentedColonyIds = activePollinationContractColonyIds(
    state.apiaryContracts,
    state.clock.yearIndex,
    state.clock.day,
  );
  const harvestableApiary = state.apiary.filter(
    (entry) => !rentedColonyIds.has(entry.colony.id),
  );
  const withdrawalViolations = harvestableApiary.filter(
    (entry) =>
      entry.colony.honeyKg > 0 &&
      (entry.honeyWithdrawalUntilTick ?? 0) > state.clock.ticks,
  );
  if (withdrawalViolations.length > 0) {
    return {
      state,
      code: 'LABEL_VIOLATION',
      data: {
        colonyIds: withdrawalViolations.map((entry) => entry.colony.id),
        withdrawalDaysRemaining: Math.max(
          ...withdrawalViolations.map((entry) =>
            Math.ceil(
              ((entry.honeyWithdrawalUntilTick ?? state.clock.ticks) -
                state.clock.ticks) /
                4,
            ),
          ),
        ),
      },
    };
  }
  const product = context?.catalog?.products.products.find(
    (candidate) => candidate.id === 'honey_extracted',
  );
  if (
    product === undefined ||
    product.category !== 'livestock' ||
    product.base_price.unit !== 'lb'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'extracted honey product catalog is unavailable' },
    };
  }
  const totalHoneyKg = harvestableApiary.reduce(
    (total, apiary) =>
      total + (apiary.colony.population > 0 ? apiary.colony.honeyKg : 0),
    0,
  );
  const quantityLb = Math.floor(totalHoneyKg * 2.2046226218487757);
  const valueCents = quantityLb * product.base_price.amount_cents;
  if (
    quantityLb <= 0 ||
    !Number.isSafeInteger(quantityLb) ||
    !Number.isSafeInteger(valueCents)
  ) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: { honeyKg: totalHoneyKg, availableLb: quantityLb },
    };
  }
  const harvestedKg = quantityLb / 2.2046226218487757;
  const harvestFraction = harvestedKg / totalHoneyKg;
  const apiary = state.apiary.map((entry) =>
    entry.colony.population > 0 && !rentedColonyIds.has(entry.colony.id)
      ? {
          ...entry,
          colony: {
            ...entry.colony,
            honeyKg: Math.max(0, entry.colony.honeyKg * (1 - harvestFraction)),
          },
        }
      : entry,
  );
  const lotId = `HNY-${state.clock.yearIndex}-${state.clock.day}-${state.clock.phase}-${state.ledger.postings.length + 1}`;
  const ledger = post(state.ledger, state.clock, 'Harvest extracted honey', [
    { accountId: 'inventory', direction: 'debit', amountCents: valueCents },
    {
      accountId: 'livestock_sales',
      direction: 'credit',
      amountCents: valueCents,
    },
  ]);
  return {
    state: {
      ...state,
      apiary,
      inventory: [
        ...state.inventory,
        {
          id: lotId,
          productId: product.id,
          quantity: quantityLb,
          unit: product.base_price.unit,
          valueCents,
        },
      ],
      ledger,
    },
    code: 'OK',
    data: {
      lotId,
      productId: product.id,
      quantity: quantityLb,
      unit: product.base_price.unit,
      valueCents,
    },
  };
}
