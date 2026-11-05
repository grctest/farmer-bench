import {
  accountBalanceCents,
  type LedgerEntry,
  post,
} from '../engine/ledger.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from './registry-types.ts';

export function manageLivestock(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const action = stringArg(input, 'action') || 'inspect';
  const herdId = stringArg(input, 'herdId');
  const index = state.livestock.findIndex((herd) => herd.id === herdId);
  const herd = state.livestock[index];

  if (action === 'inspect') {
    return {
      state,
      code: 'OK',
      data: herd === undefined ? state.livestock : herd,
    };
  }
  if (herd === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { herdId } };
  }

  if (action === 'feed') {
    const animal = context?.catalog?.animals.animals.find(
      (candidate) => candidate.id === herd.speciesId,
    );
    const lotId = stringArg(input, 'inventoryLotId');
    const quantityKg = numberArg(input, 'quantityKg', 0);
    const lotIndex = state.inventory.findIndex((lot) => lot.id === lotId);
    const lot = state.inventory[lotIndex];
    if (animal === undefined) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: 'livestock catalog is unavailable' },
      };
    }
    if (
      lot === undefined ||
      lot.unit !== 'kg' ||
      !animal.feed.includes(lot.productId)
    ) {
      return {
        state,
        code: 'INSUFFICIENT_INVENTORY',
        data: { inventoryLotId: lotId, speciesId: herd.speciesId },
      };
    }
    if (
      !Number.isSafeInteger(quantityKg) ||
      quantityKg <= 0 ||
      quantityKg > lot.quantity
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { quantityKg, availableKg: lot.quantity },
      };
    }
    const valueCents =
      quantityKg === lot.quantity
        ? lot.valueCents
        : Math.round((lot.valueCents * quantityKg) / lot.quantity);
    const inventory = [...state.inventory];
    inventory[lotIndex] = {
      ...lot,
      quantity: lot.quantity - quantityKg,
      valueCents: lot.valueCents - valueCents,
    };
    const livestock = [...state.livestock];
    livestock[index] = {
      ...herd,
      feedReserveKg: (herd.feedReserveKg ?? 0) + quantityKg,
      feedReserveValueCents: (herd.feedReserveValueCents ?? 0) + valueCents,
    };
    const next = { ...state, inventory, livestock };
    return { state: next, code: 'OK', data: livestock[index] };
  }

  if (action === 'collect') {
    const animal = context?.catalog?.animals.animals.find(
      (candidate) => candidate.id === herd.speciesId,
    );
    const productId = stringArg(input, 'product');
    const product = context?.catalog?.products.products.find(
      (candidate) => candidate.id === productId,
    );
    if (animal === undefined || product === undefined) {
      return {
        state,
        code: 'UNKNOWN_ID',
        data: { herdId, productId },
      };
    }
    if (
      product.category !== 'livestock' ||
      !animal.products.includes(productId)
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          herdId,
          productId,
          reason: 'product is not produced by this herd',
        },
      };
    }
    const stockUnits = Math.floor(herd.productUnits ?? 0);
    if (stockUnits <= 0) {
      return {
        state,
        code: 'INSUFFICIENT_INVENTORY',
        data: { herdId, productId },
      };
    }
    const unitsPerPriceUnit =
      product.id === 'eggs' && product.base_price.unit === 'dozen' ? 12 : 1;
    const inventoryUnit =
      unitsPerPriceUnit === 12 ? 'egg' : product.base_price.unit;
    const valueCents = Math.round(
      (product.base_price.amount_cents * stockUnits) / unitsPerPriceUnit,
    );
    if (!Number.isSafeInteger(valueCents) || valueCents <= 0) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { productId, stockUnits, valueCents },
      };
    }
    const lotId = `LIV-${herd.id}-${state.clock.yearIndex}-${state.clock.day}-${state.clock.phase}-${state.ledger.postings.length + 1}`;
    const ledger = post(state.ledger, state.clock, `Collect ${productId}`, [
      { accountId: 'inventory', direction: 'debit', amountCents: valueCents },
      {
        accountId: 'livestock_sales',
        direction: 'credit',
        amountCents: valueCents,
      },
    ]);
    const livestock = [...state.livestock];
    livestock[index] = {
      ...herd,
      productUnits: (herd.productUnits ?? 0) - stockUnits,
    };
    return {
      state: {
        ...state,
        inventory: [
          ...state.inventory,
          {
            id: lotId,
            productId,
            quantity: stockUnits,
            unit: inventoryUnit,
            valueCents,
          },
        ],
        ledger,
        livestock,
      },
      code: 'OK',
      data: {
        lotId,
        productId,
        quantity: stockUnits,
        unit: inventoryUnit,
        valueCents,
      },
    };
  }

  if (action === 'water') {
    const quantityL = numberArg(input, 'quantityL', 0);
    const waterSystem = state.structures.find(
      (structure) => structure.id === 'water_system' && structure.condition > 0,
    );
    if (waterSystem === undefined) {
      return {
        state,
        code: 'PREREQUISITE',
        data: { prerequisite: 'water_system' },
      };
    }

    if (!Number.isSafeInteger(quantityL) || quantityL <= 0) {
      return { state, code: 'VALIDATION_ERROR', data: { quantityL } };
    }
    const livestock = [...state.livestock];
    livestock[index] = {
      ...herd,
      waterReserveL: (herd.waterReserveL ?? 0) + quantityL,
    };
    const next = { ...state, livestock };
    return { state: next, code: 'OK', data: livestock[index] };
  }

  if (action === 'breed') {
    const gestationDays = numberArg(input, 'gestationDays', 150);
    if (!Number.isSafeInteger(gestationDays) || gestationDays <= 0) {
      return { state, code: 'VALIDATION_ERROR', data: { gestationDays } };
    }
    const item = {
      id: `BREED-${herd.id}-${state.clock.yearIndex}-${state.clock.day}`,
      dueDay: state.clock.day + gestationDays,
      kind: 'parturition',
      amountCents: null,
      dueYearIndex: state.clock.yearIndex,
      productId: herd.speciesId,
      quantity: 1,
      unit: 'head',
    };
    return {
      state: { ...state, scheduled: [...state.scheduled, item] },
      code: 'OK',
      data: {
        herdId,
        speciesId: herd.speciesId,
        gestationDays,
        scheduledId: item.id,
      },
    };
  }

  return { state, code: 'VALIDATION_ERROR', data: { action } };
}

export function sellLivestockProduct(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const productId = stringArg(input, 'product');
  if (input.priceCents !== undefined) {
    return {
      state,
      code: 'INVALID_SALE',
      data: {
        field: 'priceCents',
        reason: 'product price is catalog-controlled',
      },
    };
  }
  const product = context?.catalog?.products.products.find(
    (candidate) => candidate.id === productId,
  );
  if (product === undefined || product.category !== 'livestock') {
    return { state, code: 'UNKNOWN_ID', data: { productId } };
  }
  const unitsPerPriceUnit =
    product.id === 'eggs' && product.base_price.unit === 'dozen' ? 12 : 1;
  const inventoryUnit =
    unitsPerPriceUnit === 12 ? 'egg' : product.base_price.unit;
  const lots = state.inventory.filter(
    (lot) => lot.productId === productId && lot.unit === inventoryUnit,
  );
  const availableQuantity = lots.reduce(
    (total, lot) => total + lot.quantity,
    0,
  );
  const quantity = numberArg(input, 'qty', numberArg(input, 'quantity', 0));
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    return { state, code: 'INVALID_SALE', data: { quantity } };
  }
  if (quantity > availableQuantity) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: { productId, quantity, availableQuantity },
    };
  }
  const revenueCents = Math.round(
    (product.base_price.amount_cents * quantity) / unitsPerPriceUnit,
  );
  if (!Number.isSafeInteger(revenueCents) || revenueCents <= 0) {
    return {
      state,
      code: 'INVALID_SALE',
      data: { productId, quantity, revenueCents },
    };
  }

  let remaining = quantity;
  let bookValueCents = 0;
  const inventory = state.inventory.map((lot) => {
    if (
      lot.productId !== productId ||
      lot.unit !== inventoryUnit ||
      remaining === 0
    ) {
      return lot;
    }
    const sold = Math.min(lot.quantity, remaining);
    const valueRemoved =
      sold === lot.quantity
        ? lot.valueCents
        : Math.round((lot.valueCents * sold) / lot.quantity);
    remaining -= sold;
    bookValueCents += valueRemoved;
    return {
      ...lot,
      quantity: lot.quantity - sold,
      valueCents: lot.valueCents - valueRemoved,
    };
  });
  if (remaining !== 0 || !Number.isSafeInteger(bookValueCents)) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: { productId, quantity, availableQuantity },
    };
  }

  const entries: LedgerEntry[] = [
    { accountId: 'cash', direction: 'debit', amountCents: revenueCents },
  ];
  if (bookValueCents > 0) {
    entries.push({
      accountId: 'inventory',
      direction: 'credit',
      amountCents: bookValueCents,
    });
  }
  if (revenueCents > bookValueCents) {
    entries.push({
      accountId: 'livestock_sales',
      direction: 'credit',
      amountCents: revenueCents - bookValueCents,
    });
  } else if (bookValueCents > revenueCents) {
    entries.push({
      accountId: 'livestock_sales',
      direction: 'debit',
      amountCents: bookValueCents - revenueCents,
    });
  }
  const ledger = post(
    state.ledger,
    state.clock,
    `Sell livestock product ${productId}`,
    entries,
  );
  return {
    state: {
      ...state,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      inventory,
      ledger,
    },
    code: 'OK',
    data: {
      productId,
      quantitySold: quantity,
      inventoryUnit,
      priceCentsPerUnit: product.base_price.amount_cents,
      priceUnit: product.base_price.unit,
      revenueCents,
      bookValueCents,
    },
  };
}

export function manageBees(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const action = stringArg(input, 'action') || 'inspect';
  if (action === 'inspect') {
    return { state, code: 'OK', data: state.apiary };
  }
  if (action !== 'establish') {
    return { state, code: 'VALIDATION_ERROR', data: { action } };
  }

  const rules = context?.catalog?.apiary.colony;
  if (rules === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'apiary catalog is unavailable' },
    };
  }
  if (state.apiary.length >= rules.max_colonies) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { maxColonies: rules.max_colonies },
    };
  }
  if (state.finance.cashCents < rules.hive_value_cents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: { requiredCents: rules.hive_value_cents },
    };
  }

  const colonyId = `B-${String(state.apiary.length + 1).padStart(3, '0')}`;
  const colony = {
    id: colonyId,
    healthPct: rules.starting_health_pct,
    population: rules.starting_population,
    honeyKg: 0,
    miteLevel: rules.starting_mite_level,
  };
  const apiary = {
    colony,
    valueCents: Math.round(
      rules.hive_value_cents * (rules.starting_health_pct / 100),
    ),
  };
  const ledger = post(
    state.ledger,
    state.clock,
    `Establish apiary colony ${colonyId}`,
    [
      {
        accountId: 'apiary',
        direction: 'debit',
        amountCents: rules.hive_value_cents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: rules.hive_value_cents,
      },
    ],
  );
  return {
    state: {
      ...state,
      apiary: [...state.apiary, apiary],
      finance: {
        ...state.finance,
        cashCents: state.finance.cashCents - rules.hive_value_cents,
      },
      ledger,
    },
    code: 'OK',
    data: apiary,
  };
}
