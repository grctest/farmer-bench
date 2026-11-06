import { isApiaryPlacement } from '../engine/bees.ts';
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
  if (action === 'place') {
    const colonyId = stringArg(input, 'colonyId');
    const site = stringArg(input, 'site');
    const colonyIndex = state.apiary.findIndex(
      (entry) => entry.colony.id === colonyId,
    );
    const colony = state.apiary[colonyIndex];
    if (colony === undefined) {
      return { state, code: 'UNKNOWN_ID', data: { colonyId } };
    }
    if (colony.placementConfigured === true) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { colonyId, reason: 'colony placement is already configured' },
      };
    }
    if (!isApiaryPlacement(site)) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          site,
          allowedSites: ['yard', 'near_bloom', 'spray_adjacent'],
        },
      };
    }
    const placementFactor =
      site === 'near_bloom'
        ? context?.catalog?.apiary.colony.near_bloom_placement_factor
        : 1;
    if (placementFactor === undefined) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: 'apiary placement catalog is unavailable' },
      };
    }
    const apiary = [...state.apiary];
    apiary[colonyIndex] = {
      ...colony,
      placement: site,
      placementFactor,
      placementConfigured: true,
    };
    return {
      state: { ...state, apiary },
      code: 'OK',
      data: { colonyId, site, placementFactor },
    };
  }
  if (action === 'feed') {
    const colonyId = stringArg(input, 'colonyId');
    const inventoryLotId = stringArg(input, 'inventoryLotId');
    const quantityKg = numberArg(input, 'quantityKg', 0);
    const colonyIndex = state.apiary.findIndex(
      (entry) => entry.colony.id === colonyId,
    );
    const lotIndex = state.inventory.findIndex(
      (lot) => lot.id === inventoryLotId,
    );
    const colony = state.apiary[colonyIndex];
    const lot = state.inventory[lotIndex];
    const syrup = context?.catalog?.products.products.find(
      (candidate) => candidate.id === 'sugar-syrup',
    );
    if (
      syrup === undefined ||
      syrup.category !== 'bee_supply' ||
      syrup.base_price.unit !== 'kg'
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: 'sugar syrup product catalog is unavailable' },
      };
    }
    if (colony === undefined) {
      return { state, code: 'UNKNOWN_ID', data: { colonyId } };
    }
    if (colony.colony.population <= 0) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { colonyId, reason: 'cannot feed an inactive colony' },
      };
    }
    if (
      lot === undefined ||
      lot.productId !== syrup.id ||
      lot.unit !== syrup.base_price.unit
    ) {
      return {
        state,
        code: 'INSUFFICIENT_INVENTORY',
        data: { inventoryLotId, productId: syrup.id },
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
    if (!Number.isSafeInteger(valueCents) || valueCents <= 0) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { quantityKg, valueCents },
      };
    }
    const inventory = [...state.inventory];
    inventory[lotIndex] = {
      ...lot,
      quantity: lot.quantity - quantityKg,
      valueCents: lot.valueCents - valueCents,
    };
    const apiary = [...state.apiary];
    apiary[colonyIndex] = {
      ...colony,
      syrupReserveKg: (colony.syrupReserveKg ?? 0) + quantityKg,
      syrupReserveValueCents: (colony.syrupReserveValueCents ?? 0) + valueCents,
      valueCents: colony.valueCents + valueCents,
    };
    const ledger = post(
      state.ledger,
      state.clock,
      `Feed colony ${colonyId} sugar syrup`,
      [
        { accountId: 'apiary', direction: 'debit', amountCents: valueCents },
        {
          accountId: 'inventory',
          direction: 'credit',
          amountCents: valueCents,
        },
      ],
    );
    return {
      state: { ...state, apiary, inventory, ledger },
      code: 'OK',
      data: {
        colonyId,
        inventoryLotId,
        quantityKg,
        syrupReserveKg: apiary[colonyIndex]?.syrupReserveKg,
        valueCents,
      },
    };
  }
  if (action === 'treat') {
    const colonyId = stringArg(input, 'colonyId');
    const inventoryLotId = stringArg(input, 'inventoryLotId');
    const force = input.force === true;
    const colonyIndex = state.apiary.findIndex(
      (entry) => entry.colony.id === colonyId,
    );
    const apiaryEntry = state.apiary[colonyIndex];
    if (apiaryEntry === undefined) {
      return { state, code: 'UNKNOWN_ID', data: { colonyId } };
    }
    if (apiaryEntry.colony.population <= 0) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { colonyId, reason: 'cannot treat an inactive colony' },
      };
    }
    if (
      apiaryEntry.miteTreatment !== undefined ||
      (apiaryEntry.honeyWithdrawalUntilTick ?? 0) > state.clock.ticks
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { colonyId, reason: 'treatment or withdrawal is already active' },
      };
    }
    if (apiaryEntry.colony.honeyKg > 0 && !force) {
      return {
        state,
        code: 'LABEL_VIOLATION',
        data: {
          colonyId,
          honeyKg: apiaryEntry.colony.honeyKg,
          withdrawalDays:
            (context?.catalog?.apiary.colony.mite_treatment_days ?? 0) +
            (context?.catalog?.apiary.colony
              .mite_post_treatment_withdrawal_days ?? 0),
          reason: 'remove or harvest honey supers before treatment',
        },
      };
    }
    const rules = context?.catalog?.apiary.colony;
    const product = context?.catalog?.products.products.find(
      (candidate) => candidate.id === 'mite-treatment',
    );
    if (
      rules === undefined ||
      product === undefined ||
      product.category !== 'bee_supply' ||
      product.base_price.unit !== 'colony-treatment'
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: 'mite treatment catalog is unavailable' },
      };
    }
    const lotIndex = state.inventory.findIndex(
      (lot) => lot.id === inventoryLotId,
    );
    const lot = state.inventory[lotIndex];
    if (
      lot === undefined ||
      lot.productId !== product.id ||
      lot.unit !== product.base_price.unit
    ) {
      return {
        state,
        code: 'INSUFFICIENT_INVENTORY',
        data: { inventoryLotId, productId: product.id },
      };
    }
    if (!Number.isSafeInteger(lot.quantity) || lot.quantity < 1) {
      return {
        state,
        code: 'INSUFFICIENT_INVENTORY',
        data: { inventoryLotId, availableDoses: lot.quantity },
      };
    }
    const treatmentCostCents =
      lot.quantity === 1
        ? lot.valueCents
        : Math.round(lot.valueCents / lot.quantity);
    if (
      !Number.isSafeInteger(treatmentCostCents) ||
      treatmentCostCents <= 0 ||
      treatmentCostCents > lot.valueCents
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { inventoryLotId, treatmentCostCents },
      };
    }
    const treatmentDays = rules.mite_treatment_days;
    const withdrawalTicks =
      (treatmentDays + rules.mite_post_treatment_withdrawal_days) * 4;
    const honeyWithdrawalUntilTick = state.clock.ticks + withdrawalTicks;
    if (!Number.isSafeInteger(honeyWithdrawalUntilTick)) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: 'treatment withdrawal exceeds the simulation clock' },
      };
    }
    const inventory = [...state.inventory];
    inventory[lotIndex] = {
      ...lot,
      quantity: lot.quantity - 1,
      valueCents: lot.valueCents - treatmentCostCents,
    };
    const apiary = [...state.apiary];
    apiary[colonyIndex] = {
      ...apiaryEntry,
      colony: {
        ...apiaryEntry.colony,
        honeyKg: force ? 0 : apiaryEntry.colony.honeyKg,
        chemicalResidueViolation:
          apiaryEntry.colony.chemicalResidueViolation === true ||
          (force && apiaryEntry.colony.honeyKg > 0),
      },
      miteTreatment: {
        startedAtTick: state.clock.ticks,
        startingMiteLevel: apiaryEntry.colony.miteLevel,
        accumulatedMiteGrowth: 0,
        immediateKnockdownApplied: false,
      },
      honeyWithdrawalUntilTick,
    };
    const ledger = post(
      state.ledger,
      state.clock,
      `Treat bee colony ${colonyId}`,
      [
        {
          accountId: 'chemical',
          direction: 'debit',
          amountCents: treatmentCostCents,
        },
        {
          accountId: 'inventory',
          direction: 'credit',
          amountCents: treatmentCostCents,
        },
      ],
    );
    return {
      state: { ...state, apiary, inventory, ledger },
      code: 'OK',
      data: {
        colonyId,
        treatmentCostCents,
        treatmentDays,
        withdrawalDays:
          treatmentDays + rules.mite_post_treatment_withdrawal_days,
        miteLevel: apiaryEntry.colony.miteLevel,
        discardedHoneyKg: force ? apiaryEntry.colony.honeyKg : 0,
        chemicalResidueViolation:
          apiary[colonyIndex]?.colony.chemicalResidueViolation === true,
      },
    };
  }
  if (action === 'requeen') {
    const colonyId = stringArg(input, 'colonyId');
    const inventoryLotId = stringArg(input, 'inventoryLotId');
    const colonyIndex = state.apiary.findIndex(
      (entry) => entry.colony.id === colonyId,
    );
    const apiaryEntry = state.apiary[colonyIndex];
    if (apiaryEntry === undefined) {
      return { state, code: 'UNKNOWN_ID', data: { colonyId } };
    }
    if (
      apiaryEntry.colony.population <= 0 ||
      apiaryEntry.queenStatus !== 'queenless'
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          colonyId,
          queenStatus: apiaryEntry.queenStatus ?? 'queenright',
          reason: 'only an active queenless colony can be requeened',
        },
      };
    }
    const rules = context?.catalog?.apiary.colony;
    const product = context?.catalog?.products.products.find(
      (candidate) => candidate.id === 'requeening',
    );
    if (
      rules === undefined ||
      product === undefined ||
      product.category !== 'bee_supply' ||
      product.base_price.unit !== 'colony'
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: 'requeening catalog is unavailable' },
      };
    }
    const lotIndex = state.inventory.findIndex(
      (lot) => lot.id === inventoryLotId,
    );
    const lot = state.inventory[lotIndex];
    if (
      lot === undefined ||
      lot.productId !== product.id ||
      lot.unit !== product.base_price.unit
    ) {
      return {
        state,
        code: 'INSUFFICIENT_INVENTORY',
        data: { inventoryLotId, productId: product.id },
      };
    }
    if (!Number.isSafeInteger(lot.quantity) || lot.quantity < 1) {
      return {
        state,
        code: 'INSUFFICIENT_INVENTORY',
        data: { inventoryLotId, availableQueens: lot.quantity },
      };
    }
    const requeeningCostCents =
      lot.quantity === 1
        ? lot.valueCents
        : Math.round(lot.valueCents / lot.quantity);
    if (
      !Number.isSafeInteger(requeeningCostCents) ||
      requeeningCostCents <= 0 ||
      requeeningCostCents > lot.valueCents
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { inventoryLotId, requeeningCostCents },
      };
    }
    const requeenUntilTick =
      state.clock.ticks + rules.requeening_recovery_days * 4;
    if (!Number.isSafeInteger(requeenUntilTick)) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: 'requeening recovery exceeds the simulation clock' },
      };
    }
    const inventory = [...state.inventory];
    inventory[lotIndex] = {
      ...lot,
      quantity: lot.quantity - 1,
      valueCents: lot.valueCents - requeeningCostCents,
    };
    const apiary = [...state.apiary];
    apiary[colonyIndex] = {
      ...apiaryEntry,
      queenStatus: 'recovering',
      requeenUntilTick,
      queenPopulationRecoveryCap: rules.starting_population,
    };
    const ledger = post(
      state.ledger,
      state.clock,
      `Requeen bee colony ${colonyId}`,
      [
        {
          accountId: 'veterinary',
          direction: 'debit',
          amountCents: requeeningCostCents,
        },
        {
          accountId: 'inventory',
          direction: 'credit',
          amountCents: requeeningCostCents,
        },
      ],
    );
    return {
      state: { ...state, apiary, inventory, ledger },
      code: 'OK',
      data: {
        colonyId,
        requeeningCostCents,
        recoveryDays: rules.requeening_recovery_days,
        queenStatus: 'recovering',
        requeenUntilTick,
      },
    };
  }
  if (action === 'split') {
    const colonyId = stringArg(input, 'colonyId');
    const inventoryLotId = stringArg(input, 'inventoryLotId');
    const colonyIndex = state.apiary.findIndex(
      (entry) => entry.colony.id === colonyId,
    );
    const source = state.apiary[colonyIndex];
    if (source === undefined) {
      return { state, code: 'UNKNOWN_ID', data: { colonyId } };
    }
    if (
      source.colony.population < 1 ||
      (source.queenStatus ?? 'queenright') !== 'queenright'
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          colonyId,
          queenStatus: source.queenStatus ?? 'queenright',
          reason: 'only an active queenright colony can be split',
        },
      };
    }
    const rules = context?.catalog?.apiary.colony;
    const product = context?.catalog?.products.products.find(
      (candidate) => candidate.id === 'colony-split',
    );
    if (
      rules === undefined ||
      product === undefined ||
      product.category !== 'bee_supply' ||
      product.base_price.unit !== 'colony'
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: 'colony-split catalog is unavailable' },
      };
    }
    if (source.colony.population < rules.starting_population) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          colonyId,
          population: source.colony.population,
          minimumPopulation: rules.starting_population,
          reason: 'parent colony is below minimum split strength',
        },
      };
    }
    if (state.apiary.length >= rules.max_colonies) {
      return {
        state,
        code: 'CAPACITY_EXCEEDED',
        data: { maxColonies: rules.max_colonies },
      };
    }
    if (
      source.miteTreatment !== undefined ||
      (source.honeyWithdrawalUntilTick ?? 0) > state.clock.ticks
    ) {
      return {
        state,
        code: 'LABEL_VIOLATION',
        data: {
          colonyId,
          reason: 'cannot split a colony during mite treatment or withdrawal',
        },
      };
    }
    const lotIndex = state.inventory.findIndex(
      (lot) => lot.id === inventoryLotId,
    );
    const lot = state.inventory[lotIndex];
    if (
      lot === undefined ||
      lot.productId !== product.id ||
      lot.unit !== product.base_price.unit
    ) {
      return {
        state,
        code: 'INSUFFICIENT_INVENTORY',
        data: { inventoryLotId, productId: product.id },
      };
    }
    if (!Number.isSafeInteger(lot.quantity) || lot.quantity < 1) {
      return {
        state,
        code: 'INSUFFICIENT_INVENTORY',
        data: { inventoryLotId, availableSplits: lot.quantity },
      };
    }
    const splitCostCents =
      lot.quantity === 1
        ? lot.valueCents
        : Math.round(lot.valueCents / lot.quantity);
    if (
      !Number.isSafeInteger(splitCostCents) ||
      splitCostCents <= 0 ||
      splitCostCents > lot.valueCents
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { inventoryLotId, splitCostCents },
      };
    }
    const daughterId = `B-${String(state.apiary.length + 1).padStart(3, '0')}`;
    if (state.apiary.some((entry) => entry.colony.id === daughterId)) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          daughterId,
          reason: 'next colony identifier is already in use',
        },
      };
    }
    const daughterPopulation = Math.floor(source.colony.population / 2);
    const parentPopulation = source.colony.population - daughterPopulation;
    if (daughterPopulation <= 0 || parentPopulation <= 0) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          colonyId,
          population: source.colony.population,
          reason: 'colony split must leave both colonies with workers',
        },
      };
    }
    const daughterHoneyKg = source.colony.honeyKg / 2;
    const parentHoneyKg = source.colony.honeyKg - daughterHoneyKg;
    const daughterSyrupReserveKg = (source.syrupReserveKg ?? 0) / 2;
    const parentSyrupReserveKg =
      (source.syrupReserveKg ?? 0) - daughterSyrupReserveKg;
    const daughterSyrupReserveValueCents = Math.floor(
      (source.syrupReserveValueCents ?? 0) / 2,
    );
    const parentSyrupReserveValueCents =
      (source.syrupReserveValueCents ?? 0) - daughterSyrupReserveValueCents;
    const daughterWinterFeedDeficitKg = (source.winterFeedDeficitKg ?? 0) / 2;
    const parentWinterFeedDeficitKg =
      (source.winterFeedDeficitKg ?? 0) - daughterWinterFeedDeficitKg;
    const daughterValueCents = Math.floor(
      (source.valueCents * daughterPopulation) / source.colony.population,
    );
    const parentValueCents = source.valueCents - daughterValueCents;
    const inventory = [...state.inventory];
    inventory[lotIndex] = {
      ...lot,
      quantity: lot.quantity - 1,
      valueCents: lot.valueCents - splitCostCents,
    };
    const apiary = [...state.apiary];
    apiary[colonyIndex] = {
      ...source,
      colony: {
        ...source.colony,
        population: parentPopulation,
        honeyKg: parentHoneyKg,
      },
      syrupReserveKg: parentSyrupReserveKg,
      syrupReserveValueCents: parentSyrupReserveValueCents,
      winterFeedDeficitKg: parentWinterFeedDeficitKg,
      valueCents: parentValueCents,
    };
    apiary.push({
      colony: {
        ...source.colony,
        id: daughterId,
        population: daughterPopulation,
        honeyKg: daughterHoneyKg,
      },
      placement: source.placement ?? 'yard',
      placementFactor: source.placementFactor ?? 1,
      placementConfigured: source.placementConfigured ?? false,
      ...(source.lastDriftExposureOrdinal === undefined
        ? {}
        : { lastDriftExposureOrdinal: source.lastDriftExposureOrdinal }),
      queenStatus: 'queenless',
      syrupReserveKg: daughterSyrupReserveKg,
      syrupReserveValueCents: daughterSyrupReserveValueCents,
      winterFeedDeficitKg: daughterWinterFeedDeficitKg,
      valueCents: daughterValueCents,
    });
    const ledger = post(
      state.ledger,
      state.clock,
      `Split bee colony ${colonyId} into ${daughterId}`,
      [
        {
          accountId: 'veterinary',
          direction: 'debit',
          amountCents: splitCostCents,
        },
        {
          accountId: 'inventory',
          direction: 'credit',
          amountCents: splitCostCents,
        },
      ],
    );
    return {
      state: { ...state, apiary, inventory, ledger },
      code: 'OK',
      data: {
        parentColonyId: colonyId,
        daughterColonyId: daughterId,
        parentPopulation,
        daughterPopulation,
        daughterHoneyKg,
        splitCostCents,
        daughterQueenStatus: 'queenless',
      },
    };
  }
  if (action === 'harvest') {
    if (state.clock.phase !== 'evening') {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { action, requiredPhase: 'evening' },
      };
    }
    const withdrawalViolations = state.apiary.filter(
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
    const totalHoneyKg = state.apiary.reduce(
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
      entry.colony.population > 0
        ? {
            ...entry,
            colony: {
              ...entry.colony,
              honeyKg: Math.max(
                0,
                entry.colony.honeyKg * (1 - harvestFraction),
              ),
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
    queenStatus: 'queenright' as const,
    placement: 'yard' as const,
    placementFactor: 1,
    placementConfigured: false,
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
