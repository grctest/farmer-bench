/** Implements the livestock action handlers exposed through the agent tool registry. */
import {
  isApiaryPlacement,
  isColonyReservedForPollination,
} from '../engine/bees.ts';
import {
  accountBalanceCents,
  type LedgerEntry,
  post,
} from '../engine/ledger.ts';
import type { BreedingSpecies } from '../engine/livestock-breeding.ts';
import {
  checkLivestockSaleAllowed,
  recordTreatment,
} from '../engine/livestock-health.ts';
import type { FarmState } from '../engine/state/types.ts';
import { harvestApiaryHoney } from './registry-apiary-harvest.ts';
import { breedingSpeciesForHerd } from './registry-livestock-sales.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from './registry-types.ts';

/** Applies the requested changes to livestock and reports the resulting state. */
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
    // Dairy mechanization gate: milking requires a parlor (canonical §4.3 gap
    // now blocking instead of unmodeled).
    if (herd.speciesId === 'dairy_cow' && productId === 'milk') {
      const hasParlor = state.machinery.machines.some(
        (m) => m.equipmentId === 'milking_parlor',
      );
      if (!hasParlor) {
        return {
          state,
          code: 'PREREQUISITE',
          data: { prerequisite: 'milking_parlor', herdId },
        };
      }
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
    const expected = breedingSpeciesForHerd(herd.speciesId);
    if (expected === null) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          herdId,
          speciesId: herd.speciesId,
          reason:
            'species does not breed via gestation (layers/broilers use hatchery)',
        },
      };
    }
    const gestationDays = numberArg(input, 'gestationDays', 150);
    if (!Number.isSafeInteger(gestationDays) || gestationDays <= 0) {
      return { state, code: 'VALIDATION_ERROR', data: { gestationDays } };
    }
    const breedingSpecies = stringArg(input, 'breedingSpecies');
    // When the caller supplies a tag it must match the herd species; otherwise
    // the herd's canonical tag is used so layers can never be "bred as cow".
    const breeding: BreedingSpecies = expected;
    if (breedingSpecies !== '' && breedingSpecies !== expected) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { breedingSpecies, expected, herdId },
      };
    }
    if (herd.breeding?.status === 'bred') {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { herdId, reason: 'herd is already bred' },
      };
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
    const livestock = [...state.livestock];
    livestock[index] = {
      ...herd,
      breeding: { status: 'bred' as const, daysBred: 0, species: breeding },
    };
    return {
      state: {
        ...state,
        livestock,
        scheduled: [...state.scheduled, item],
      },
      code: 'OK',
      data: {
        herdId,
        speciesId: herd.speciesId,
        gestationDays,
        scheduledId: item.id,
        breedingSpecies: breeding,
      },
    };
  }

  if (action === 'treat') {
    const product = stringArg(input, 'product');
    const withdrawalTicks = numberArg(input, 'withdrawalTicks', -1);
    if (product.length === 0) {
      return { state, code: 'VALIDATION_ERROR', data: { product } };
    }
    if (!Number.isSafeInteger(withdrawalTicks) || withdrawalTicks < 0) {
      return { state, code: 'VALIDATION_ERROR', data: { withdrawalTicks } };
    }
    const record = recordTreatment(
      herd.id,
      product,
      state.clock.ticks,
      withdrawalTicks,
    );
    const livestock = [...state.livestock];
    livestock[index] = {
      ...herd,
      treatments: [...(herd.treatments ?? []), record],
    };
    return {
      state: { ...state, livestock },
      code: 'OK',
      data: { herdId, treatmentId: record.id, withdrawalTicks },
    };
  }

  if (action === 'sell') {
    const head = numberArg(input, 'head', 0);
    const priceCentsPerHead = numberArg(input, 'priceCentsPerHead', -1);
    const commissionBps = numberArg(input, 'commissionBps', 0);
    const shrinkPct = numberArg(input, 'shrinkPct', 0);
    if (!Number.isSafeInteger(head) || head <= 0 || head > herd.head) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { head, headCount: herd.head },
      };
    }
    if (!Number.isSafeInteger(priceCentsPerHead) || priceCentsPerHead < 0) {
      return { state, code: 'VALIDATION_ERROR', data: { priceCentsPerHead } };
    }
    if (
      !Number.isSafeInteger(commissionBps) ||
      commissionBps < 0 ||
      commissionBps > 10_000
    ) {
      return { state, code: 'VALIDATION_ERROR', data: { commissionBps } };
    }
    if (!Number.isFinite(shrinkPct) || shrinkPct < 0 || shrinkPct > 100) {
      return { state, code: 'VALIDATION_ERROR', data: { shrinkPct } };
    }
    const eligibility = checkLivestockSaleAllowed(
      herd.id,
      herd.treatments ?? [],
      state.clock.ticks,
    );
    if (!eligibility.allowed) {
      return {
        state,
        code: 'WITHDRAWAL_BLOCKED',
        data: {
          herdId,
          withdrawalTicksRemaining: eligibility.withdrawalTicksRemaining,
          blockingTreatmentId: eligibility.blockingTreatmentId,
        },
      };
    }
    const revenueCents = head * priceCentsPerHead;
    if (!Number.isSafeInteger(revenueCents)) {
      return { state, code: 'VALIDATION_ERROR', data: { revenueCents } };
    }
    const shrinkCents = Math.round((revenueCents * shrinkPct) / 100);
    const commissionCents = Math.round((revenueCents * commissionBps) / 10_000);
    const netRevenueCents = revenueCents - shrinkCents - commissionCents;
    if (!Number.isSafeInteger(netRevenueCents) || netRevenueCents < 0) {
      return { state, code: 'VALIDATION_ERROR', data: { netRevenueCents } };
    }
    const ledger =
      netRevenueCents === 0
        ? state.ledger
        : post(state.ledger, state.clock, `Sell ${head} ${herd.speciesId}`, [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: netRevenueCents,
            },
            {
              accountId: 'livestock_sales',
              direction: 'credit',
              amountCents: netRevenueCents,
            },
          ]);
    const livestock = [...state.livestock];
    livestock[index] = { ...herd, head: herd.head - head };
    return {
      state: { ...state, ledger, livestock },
      code: 'OK',
      data: {
        herdId,
        head,
        revenueCents,
        shrinkCents,
        commissionCents,
        netRevenueCents,
      },
    };
  }

  return { state, code: 'VALIDATION_ERROR', data: { action } };
}

export {
  breedingSpeciesForHerd,
  buyLivestock,
  HERD_CAPACITY_CAPS,
  sellLivestockProduct,
} from './registry-livestock-sales.ts';

/** Applies the requested changes to bees and reports the resulting state. */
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
  if (action === 'water') {
    const colonyId = stringArg(input, 'colonyId');
    const quantityL = numberArg(input, 'quantityL', 0);
    const colonyIndex = state.apiary.findIndex(
      (entry) => entry.colony.id === colonyId,
    );
    const colony = state.apiary[colonyIndex];
    if (colony === undefined) {
      return { state, code: 'UNKNOWN_ID', data: { colonyId } };
    }
    if (colony.colony.population <= 0) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { colonyId, reason: 'cannot water an inactive colony' },
      };
    }
    const newWater = Math.min(300, (colony.colony.waterL ?? 0) + quantityL);
    colony.colony.waterL = newWater;
    return {
      state,
      code: 'OK',
      data: { colonyId, newWaterL: newWater },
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
    if (isColonyReservedForPollination(state.apiaryContracts, colonyId)) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          colonyId,
          reason: 'colony is reserved for an accepted pollination contract',
        },
      };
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
  if (action === 'harvest') return harvestApiaryHoney(state, context);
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
