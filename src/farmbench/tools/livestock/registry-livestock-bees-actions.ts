/** Bee herd action handlers (split from registry-livestock for file-size limits). */

import shippedApiaryCatalog from '../../catalog/data/apiary/apiary.json' with {
  type: 'json',
};
import { inSeasonWindow } from '../../engine/apiary-bloom.ts';
import {
  allocateColonyId,
  splitGate,
  splitRecoveryUntilTick,
  withColonyHighWater,
} from '../../engine/apiary-gates.ts';
import { harvestCapacityPreview } from '../../engine/apiary-harvest-capacity.ts';
import {
  apiaryExtractionLabour,
  apiaryGeographyFromLandscape,
  apiaryStorageQuality,
  BLOOM_CROPS,
  buyerChannelCapacityLb,
  buyerStanding,
  buyerStandingPriceMultiplier,
  forageGateFactors,
  geographyForageFactor,
  HONEY_STORAGE_DEFAULTS,
  honeyGradeFromHiveState,
  repositionCost,
  settlementForageIndex,
} from '../../engine/apiary-quality.ts';
import {
  type ApiaryPlacement,
  apiaryColonyBloom,
  apiaryPlacementFactor,
  COLONY_WATER_DEFAULT_L,
  colonyWaterHaulCostCents,
  derivedApiaryBuyerStanding,
  hiveMoveStress,
  isApiaryPlacement,
  isColonyReservedForPollination,
  SMOKE_TAINT_MITIGATION_PCT,
  winterFeedRationKg,
} from '../../engine/bees.ts';
import {
  calibratedVarroaTreatmentCentsPerHive,
  loadedWageCentsPerHour,
} from '../../engine/calibrated-livestock.ts';
import { clockAtTick } from '../../engine/clock.ts';
import { droughtActiveForState } from '../../engine/events.ts';
import {
  BEE_CHORE_HOURS,
  type BeeChore,
  beeChoreCrewAvailable,
} from '../../engine/labor-system.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  beeFeedTicksRemaining,
  forcedTreatmentCondemnedKg,
  forcedTreatmentStandingHit,
} from '../../engine/operational-rule-helpers.ts';
import {
  HIVE_SITE_KINDS,
  type HiveSiteKind,
} from '../../engine/state/foundation-seams.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { droughtSeverityForState } from '../../engine/water-rights.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import {
  numberArg,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import {
  parseHiveBriefing,
  requireStandPlan,
  upsertApiarySeam,
  withHiveMoveStressNotice,
} from './registry-apiary-upkeep.ts';

type ApiaryTreatEntry = FarmState['apiary'][number] & {
  readonly calibratedTreatmentEfficacyPct?: number;
};

const HAZARD_SITE_KINDS: ReadonlySet<string> = new Set(HIVE_SITE_KINDS);

/** Maps a declared hive site kind onto the forage-placement vocabulary. */
function placementForSite(site: string): ApiaryPlacement | undefined {
  if (isApiaryPlacement(site)) return site;
  if (site === 'stock_route' || site === 'water_point') return 'yard';
  return undefined;
}

// @lat: [[livestock#Livestock and apiary#Apiary]]
export function beeChoreBlocked(
  state: FarmState,
  chore: BeeChore,
  colonyId: string,
): ToolInvocationResult | undefined {
  if (beeChoreCrewAvailable(state, chore)) return undefined;
  const employedWorkers =
    state.labour?.workers.filter((worker) => worker.employed) ?? [];
  return {
    state,
    code: 'WORKER_UNAVAILABLE',
    data: {
      colonyId,
      chore,
      hours: BEE_CHORE_HOURS[chore],
      capacityBound: true,
      enablingTool: 'rest_worker',
      ...(employedWorkers.length === 0
        ? {}
        : { workerIds: employedWorkers.map((worker) => worker.id) }),
      recoveryTools: [...(employedWorkers.length > 0 ? ['rest_worker'] : [])],
    },
  };
}

// @lat: [[tool-plumbing#Tool plumbing#Bees and apiary]]
export function manageBeesPlace(
  state: FarmState,
  input: Record<string, unknown>,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const colonyId = stringArg(input, 'colonyId');
  const workerBlocked = beeChoreBlocked(state, 'place', colonyId);
  if (workerBlocked !== undefined) return workerBlocked;
  const requestedSite = stringArgAny(
    input,
    'site',
    'placement',
    'siteKind',
    'site_kind',
  );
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
      data: {
        colonyId,
        reason: 'colony placement is already configured',
        enablingTool: 'manage_bees action=reposition',
      },
    };
  }
  // Hive-move briefing: field ID, stand plan, numbers, water check and
  // spray-coordination note. Paid pollination needs the stand plan.
  const briefing = parseHiveBriefing(input, state);
  if (briefing.error !== undefined) return briefing.error;
  const site =
    requestedSite !== '' ? requestedSite : (briefing.seam?.siteKind ?? '');
  const placement = placementForSite(site);
  if (placement === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'site',
        site,
        allowedSites: [...HIVE_SITE_KINDS],
      },
    };
  }
  const seamSiteKind: HiveSiteKind =
    briefing.seam?.siteKind ??
    (HAZARD_SITE_KINDS.has(site) ? (site as HiveSiteKind) : site);
  if (briefing.seam !== undefined) {
    const blocked = requireStandPlan(state, colonyId, briefing.seam);
    if (blocked !== null) return blocked;
  } else {
    const blocked = requireStandPlan(state, colonyId, undefined);
    if (blocked !== null) return blocked;
  }
  // Hive-move shape: a briefed plan names distance, timing (night move),
  // forage target and contract terms. Moves without a plan stress the
  // colony (logged, health effects via existing bee health).
  const movePlan = state.hiveMovePlans?.find(
    (candidate) => candidate.colonyId === colonyId,
  );
  const planned = briefing.seam !== undefined || movePlan !== undefined;
  const stress = hiveMoveStress({
    planned,
    nightMove: movePlan?.nightMove,
    phase: state.clock.phase,
  });
  const planDistanceKm = movePlan?.distanceKm ?? 0;
  const moveCost =
    planDistanceKm > 0
      ? repositionCost({
          colonies: 1,
          distanceKm: planDistanceKm,
          // Loaded wage is a state/calibration authority, never caller input.
          labourRateCentsPerHour: loadedWageCentsPerHour(),
        })
      : null;
  if (moveCost !== null && state.finance.cashCents < moveCost.costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: moveCost.costCents,
      },
    };
  }
  const seamFromPlan =
    briefing.seam === undefined &&
    movePlan?.forageTarget !== undefined &&
    state.fields.some((field) => field.id === movePlan.forageTarget)
      ? { colonyId, fieldId: movePlan.forageTarget }
      : undefined;
  const existingSeam = state.apiarySeams?.find(
    (seam) => seam.colonyId === colonyId,
  );
  const bloomFieldId =
    briefing.seam?.fieldId ?? seamFromPlan?.fieldId ?? existingSeam?.fieldId;
  const bloomCropId = state.fields.find((field) => field.id === bloomFieldId)
    ?.cropStand?.cropId;
  const bloomField =
    bloomCropId !== undefined &&
    (BLOOM_CROPS as readonly string[]).includes(bloomCropId);
  const geographyBasis = apiaryGeographyFromLandscape({
    seam: briefing.seam ?? seamFromPlan ?? existingSeam,
    bloomField,
  });
  const geographyFactor = geographyForageFactor(geographyBasis);
  const ignoredGeographyArgs = [
    'distanceToBloomKm',
    'waterDistanceKm',
    'shadePct',
    'windbreak',
    'labourRateCentsPerHour',
  ].filter((key) => input[key] !== undefined);
  const placementFactor =
    Math.round(
      apiaryPlacementFactor(
        placement,
        context?.catalog?.apiary.colony.near_bloom_placement_factor,
      ) *
        geographyFactor *
        1000,
    ) / 1000;
  const apiary = [...state.apiary];
  apiary[colonyIndex] = {
    ...colony,
    colony: {
      ...colony.colony,
      healthPct: Math.max(0, colony.colony.healthPct - stress.healthLoss),
    },
    placement,
    placementFactor,
    placementConfigured: true,
    geographyBasis,
  };
  const withSeam = upsertApiarySeam({ ...state, apiary }, colonyId, {
    ...(briefing.seam ?? {}),
    ...(seamFromPlan ?? {}),
    ...(existingSeam ?? {}),
    colonyId,
    siteKind: seamSiteKind,
  });
  const withPlanConsumed =
    movePlan === undefined
      ? withSeam
      : {
          ...withSeam,
          hiveMovePlans: (withSeam.hiveMovePlans ?? []).filter(
            (candidate) => candidate.id !== movePlan.id,
          ),
        };
  const ledger =
    moveCost === null
      ? withPlanConsumed.ledger
      : postLedgerEntry(
          withPlanConsumed.ledger,
          withPlanConsumed.clock,
          `Move colony ${colonyId} ${planDistanceKm} km`,
          [
            {
              accountId: 'professional_fees',
              direction: 'debit',
              amountCents: moveCost.costCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: moveCost.costCents,
            },
          ],
        );
  const next =
    moveCost === null && stress.healthLoss === 0
      ? withPlanConsumed
      : {
          ...withPlanConsumed,
          ledger,
          finance: {
            ...withPlanConsumed.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          notices: withHiveMoveStressNotice(
            withPlanConsumed.notices,
            withPlanConsumed.clock,
            colonyId,
            stress,
          ),
        };
  return {
    state: next,
    code: 'OK',
    data: {
      colonyId,
      site,
      siteKind: seamSiteKind,
      placementFactor,
      geographyFactor,
      geographyBasis,
      ...(ignoredGeographyArgs.length === 0
        ? {}
        : { ignoredArgs: ignoredGeographyArgs }),
      ...(bloomFieldId === undefined ? {} : { bloomFieldId }),
      ...(briefing.seam === undefined ? {} : { briefing: briefing.seam }),
      ...(movePlan === undefined ? {} : { movePlanId: movePlan.id }),
      ...(stress.healthLoss === 0
        ? {}
        : { colonyStressHealthLoss: stress.healthLoss }),
      ...(moveCost === null ? {} : { moveCostCents: moveCost.costCents }),
    },
  };
}

// @lat: [[tool-domains#Tool domains#Bee and apiary actions]]
export function manageBeesFeed(
  state: FarmState,
  input: Record<string, unknown>,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const colonyId = stringArg(input, 'colonyId');
  const workerBlocked = beeChoreBlocked(state, 'feed', colonyId);
  if (workerBlocked !== undefined) return workerBlocked;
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
      code: 'COLONY_INACTIVE',
      data: {
        colonyId,
        reason: 'cannot feed an inactive colony',
        enablingTool: 'manage_bees action=dispose_colony',
      },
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
    forageDearthTicks: 0,
  };
  // Feed ETA readout: ticks of winter reserve remaining at the catalog
  // daily ration (same formula the apiary tick persists per colony).
  const colonyRules = context?.catalog?.apiary.colony;
  const nectarDays =
    colonyRules === undefined
      ? 181
      : colonyRules.nectar_season_end_day >= colonyRules.nectar_season_start_day
        ? colonyRules.nectar_season_end_day -
          colonyRules.nectar_season_start_day +
          1
        : 365 -
          colonyRules.nectar_season_start_day +
          colonyRules.nectar_season_end_day +
          1;
  const winterTicks = Math.max(1, (365 - nectarDays) * 4);
  const dailyRationKg =
    (winterFeedRationKg(colonyRules?.winter_feed_target_kg) / winterTicks) * 4;
  const feedEtaTicks = beeFeedTicksRemaining(
    (apiary[colonyIndex]?.colony.honeyKg ?? 0) +
      (apiary[colonyIndex]?.syrupReserveKg ?? 0),
    dailyRationKg,
  );
  const ledger = postLedgerEntry(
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
      feedEtaTicks,
      beeFeedTicksRemaining: feedEtaTicks,
      winterRationKg: winterFeedRationKg(colonyRules?.winter_feed_target_kg),
    },
  };
}

export function manageBeesWater(
  state: FarmState,
  input: Record<string, unknown>,
  _context?: ToolInvocationContext,
): ToolInvocationResult {
  const colonyId = stringArg(input, 'colonyId');
  const workerBlocked = beeChoreBlocked(state, 'water', colonyId);
  if (workerBlocked !== undefined) return workerBlocked;
  const quantityL = numberArg(input, 'quantityL', 0);
  const maxWaterL = COLONY_WATER_DEFAULT_L * 75;
  if (!Number.isFinite(quantityL) || quantityL <= 0 || quantityL > maxWaterL) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        colonyId,
        quantityL,
        maxWaterL,
        reason:
          'quantityL must be a finite positive volume within the colony cap',
      },
    };
  }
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
      code: 'COLONY_INACTIVE',
      data: {
        colonyId,
        reason: 'cannot water an inactive colony',
        enablingTool: 'manage_bees action=dispose_colony',
      },
    };
  }
  const currentWaterL = Math.max(0, colony.colony.waterL ?? 0);
  const acceptedL = Math.max(0, Math.min(quantityL, maxWaterL - currentWaterL));
  // Bill only the litres the tank can accept; the overflow is not delivered.
  const costCents = acceptedL > 0 ? colonyWaterHaulCostCents(acceptedL) : 0;
  const suppliedActionId = stringArgAny(
    input,
    'actionId',
    'idempotencyKey',
    'action_id',
    'id',
  );
  const idempotencyKey = [
    'colony-water-haul',
    state.clock.yearIndex,
    state.clock.day,
    colonyId,
    suppliedActionId === '' ? 'default' : suppliedActionId,
  ].join(':');
  if (
    state.ledger.postings.some((posting) => posting.onceKey === idempotencyKey)
  ) {
    return {
      state,
      code: 'ALREADY_APPLIED',
      data: {
        colonyId,
        quantityL,
        acceptedL,
        actionId: suppliedActionId,
        idempotencyKey,
        costCents,
        reason:
          'water haul action id was already applied for this colony and day',
      },
    };
  }
  if (acceptedL <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        colonyId,
        quantityL,
        currentWaterL,
        maxWaterL,
        reason: 'colony water tank is already at capacity',
      },
    };
  }
  if (!Number.isSafeInteger(costCents) || costCents <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { colonyId, quantityL, acceptedL, costCents },
    };
  }
  if (state.finance.cashCents < costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        colonyId,
        quantityL,
        acceptedL,
        costCents,
        requiredCents: costCents,
      },
    };
  }
  const newWater = currentWaterL + acceptedL;
  const apiary = [...state.apiary];
  apiary[colonyIndex] = {
    ...colony,
    colony: { ...colony.colony, waterL: newWater },
  };
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Haul ${acceptedL} L water to colony ${colonyId}`,
    [
      { accountId: 'utilities', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
    idempotencyKey,
  );
  const cashCents = accountBalanceCents(ledger, 'cash');
  return {
    state: {
      ...state,
      apiary,
      ledger,
      finance: { ...state.finance, cashCents },
    },
    code: 'OK',
    data: {
      colonyId,
      quantityL,
      acceptedL,
      actionId: suppliedActionId === '' ? idempotencyKey : suppliedActionId,
      idempotencyKey,
      newWaterL: newWater,
      costCents,
      waterHaulCostCents: costCents,
      cashCents,
      ledgerPostingId: ledger.postings[ledger.postings.length - 1]?.id,
    },
  };
}

export function manageBeesTreat(
  state: FarmState,
  input: Record<string, unknown>,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const colonyId = stringArg(input, 'colonyId');
  const workerBlocked = beeChoreBlocked(state, 'treat', colonyId);
  if (workerBlocked !== undefined) return workerBlocked;
  const inventoryLotId = stringArg(input, 'inventoryLotId');
  const force = input['force'] === true;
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
      code: 'COLONY_INACTIVE',
      data: {
        colonyId,
        reason: 'cannot treat an inactive colony',
        enablingTool: 'manage_bees action=dispose_colony',
      },
    };
  }
  if (
    apiaryEntry.miteTreatment !== undefined ||
    (apiaryEntry.honeyWithdrawalUntilTick ?? 0) > state.clock.ticks
  ) {
    return {
      state,
      code: 'TREATMENT_ACTIVE',
      data: {
        colonyId,
        reason: 'treatment or withdrawal is already active',
        treatmentActive: apiaryEntry.miteTreatment !== undefined,
        withdrawalUntilTick: apiaryEntry.honeyWithdrawalUntilTick ?? null,
      },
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
        enablingTool: 'manage_bees action=harvest',
        farmWideResidueHoldOnForce: true,
        residueRecoveryTool: 'clear_honey_residue',
        forceConsequence:
          'force:true condemns this hive honey and sets a farm-wide honey residue block until clear_honey_residue passes a verified re-sample',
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
  const calibratedCostCents = calibratedVarroaTreatmentCentsPerHive();
  const immediateEfficacy = rules.mite_immediate_efficacy;
  const ignoredTreatmentArgs = ['efficacy', 'withdrawalDays'].filter(
    (key) => input[key] !== undefined,
  );
  const lotCostCents =
    lot.quantity === 1
      ? lot.valueCents
      : Math.round(lot.valueCents / lot.quantity);
  const treatmentCostCents =
    Number.isSafeInteger(lotCostCents) && lotCostCents > 0
      ? Math.min(lotCostCents, calibratedCostCents)
      : calibratedCostCents;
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
  const miteLevelAfterTreatment =
    Math.round(apiaryEntry.colony.miteLevel * (1 - immediateEfficacy) * 1000) /
    1000;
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
  // Forced treatment with supers on condemns the standing honey: destroyed
  // (colony honey zeroes, residue flag sets), booked as a balanced shrinkage
  // entry at catalog value, plus the 5-point honey-buyer standing hit.
  // Non-forced treatments keep the legacy path (no condemnation ledger).
  const condemnedKg = force
    ? forcedTreatmentCondemnedKg(
        apiaryEntry.colony.honeyKg,
        apiaryEntry.colony.honeyKg > 0,
      )
    : 0;
  const honeyProduct = context?.catalog?.products.products.find(
    (candidate) => candidate.id === 'honey_extracted',
  );
  const condemnedLb = condemnedKg * 2.2046226218487757;
  const condemnedValueCents =
    honeyProduct?.base_price.unit === 'lb' &&
    Number.isSafeInteger(honeyProduct.base_price.amount_cents)
      ? Math.round(condemnedLb * honeyProduct.base_price.amount_cents)
      : 0;
  // The standing penalty is tied to the same condemnation predicate the guard
  // publishes: forcing on an empty hive harms nobody's honey, so it must not
  // dock standing or write the forced-treatment penalty seam.
  const standingHit =
    force && condemnedKg > 0 ? forcedTreatmentStandingHit() : 0;
  const derivedBeforeTreatment = derivedApiaryBuyerStanding(state);
  const standingInputs = {
    deliveredContracts: derivedBeforeTreatment.deliveredContracts ?? 0,
    missedContracts: derivedBeforeTreatment.missedContracts ?? 0,
    residueViolations: derivedBeforeTreatment.residueViolations ?? 0,
    yearsTrading: derivedBeforeTreatment.yearsTrading ?? 1,
  };
  const standing = buyerStanding({
    ...standingInputs,
    ...((derivedBeforeTreatment.forcedTreatmentPenalty ?? 0) + standingHit > 0
      ? {
          standingPenalty:
            (derivedBeforeTreatment.forcedTreatmentPenalty ?? 0) + standingHit,
        }
      : {}),
  });
  const apiary: ApiaryTreatEntry[] = [...state.apiary];
  apiary[colonyIndex] = {
    ...apiaryEntry,
    colony: {
      ...apiaryEntry.colony,
      miteLevel: miteLevelAfterTreatment,
      honeyKg: force ? 0 : apiaryEntry.colony.honeyKg,
      chemicalResidueViolation:
        apiaryEntry.colony.chemicalResidueViolation === true ||
        (force && apiaryEntry.colony.honeyKg > 0),
    },
    miteTreatment: {
      startedAtTick: state.clock.ticks,
      startingMiteLevel: apiaryEntry.colony.miteLevel,
      accumulatedMiteGrowth: 0,
      immediateKnockdownApplied: true,
    },
    honeyWithdrawalUntilTick,
    calibratedTreatmentEfficacyPct: Math.round(immediateEfficacy * 100),
    ...(condemnedKg > 0 ? { residueDisposalTick: state.clock.ticks } : {}),
    ...(standingHit > 0
      ? {
          forcedTreatmentPenalty: standingHit,
          buyerStanding: {
            ...standingInputs,
            ...standing,
            lastUpdateYearIndex: state.clock.yearIndex,
            lastUpdateDay: state.clock.day,
          },
        }
      : {}),
  };
  let ledger = postLedgerEntry(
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
  if (condemnedKg > 0 && condemnedValueCents > 0) {
    ledger = postLedgerEntry(
      ledger,
      state.clock,
      `Condemned honey: colony ${colonyId} (forced treatment)`,
      [
        {
          accountId: 'losses',
          direction: 'debit',
          amountCents: condemnedValueCents,
        },
        {
          accountId: 'inventory',
          direction: 'credit',
          amountCents: condemnedValueCents,
        },
      ],
    );
  }
  const treatedState = force
    ? upsertApiarySeam({ ...state, apiary, inventory, ledger }, colonyId, {
        colonyId,
        forcedTreatmentPenalty: standingHit,
      })
    : { ...state, apiary, inventory, ledger };
  return {
    state: treatedState,
    code: 'OK',
    data: {
      colonyId,
      treatmentCostCents,
      calibratedTreatmentCostCents: calibratedCostCents,
      calibratedEfficacyPct: Math.round(immediateEfficacy * 100),
      immediateEfficacyPct: Math.round(immediateEfficacy * 100),
      cumulativeEfficacyPct: Math.round(rules.mite_cumulative_efficacy * 100),
      miteLevelAfterTreatment,
      treatmentDays,
      treatmentDueDay: state.clock.day + treatmentDays,
      withdrawalDays: treatmentDays + rules.mite_post_treatment_withdrawal_days,
      miteLevel: miteLevelAfterTreatment,
      ...(ignoredTreatmentArgs.length === 0
        ? {}
        : { ignoredArgs: ignoredTreatmentArgs }),
      discardedHoneyKg: force ? apiaryEntry.colony.honeyKg : 0,
      chemicalResidueViolation:
        apiary[colonyIndex]?.colony.chemicalResidueViolation === true,
      ...(force
        ? {
            condemnedHoneyKg: condemnedKg,
            condemnedValueCents,
            standingHit,
            forcedTreatmentPenalty: standingHit,
            buyerStanding: apiary[colonyIndex]?.buyerStanding,
          }
        : {}),
    },
  };
}

export function manageBeesRequeue(
  state: FarmState,
  input: Record<string, unknown>,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const colonyId = stringArg(input, 'colonyId');
  const workerBlocked = beeChoreBlocked(state, 'requeen', colonyId);
  if (workerBlocked !== undefined) return workerBlocked;
  const inventoryLotId = stringArg(input, 'inventoryLotId');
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
      code: 'COLONY_INACTIVE',
      data: {
        colonyId,
        reason: 'cannot requeen an inactive colony',
        enablingTool: 'manage_bees action=dispose_colony',
      },
    };
  }
  if (apiaryEntry.queenStatus !== 'queenless') {
    return {
      state,
      code: 'COLONY_NOT_QUEENLESS',
      data: {
        colonyId,
        queenStatus: apiaryEntry.queenStatus ?? 'queenright',
        reason: 'only an active queenless colony can be requeened',
        enablingTool: 'manage_bees action=split',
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
  const ledger = postLedgerEntry(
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

export function manageBeesSplit(
  state: FarmState,
  input: Record<string, unknown>,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const colonyId = stringArg(input, 'colonyId');
  const workerBlocked = beeChoreBlocked(state, 'split', colonyId);
  if (workerBlocked !== undefined) return workerBlocked;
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
  if (source.colony.population < 1) {
    return {
      state,
      code: 'COLONY_INACTIVE',
      data: {
        colonyId,
        population: source.colony.population,
        reason: 'cannot split an inactive colony',
        enablingTool: 'manage_bees action=dispose_colony',
      },
    };
  }
  if ((source.queenStatus ?? 'queenright') !== 'queenright') {
    return {
      state,
      code: 'SPLIT_NOT_READY',
      data: {
        colonyId,
        queenStatus: source.queenStatus ?? 'queenright',
        reason: 'only an active queenright colony can be split',
        splitBlockers: ['colony is not queenright'],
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
  const gate = splitGate(source, state.clock.ticks, rules);
  if (!gate.ready) {
    return {
      state,
      code: 'SPLIT_NOT_READY',
      data: {
        colonyId,
        population: source.colony.population,
        healthPct: source.colony.healthPct,
        syrupReserveKg: source.syrupReserveKg ?? 0,
        splitBlockers: gate.blockers,
        reason: 'published split readiness gate is not satisfied',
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
  if (source.miteTreatment !== undefined) {
    return {
      state,
      code: 'LABEL_VIOLATION',
      data: {
        colonyId,
        reason: 'cannot split a colony during mite treatment',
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
  const { id: daughterId, highWater } = allocateColonyId(state);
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
  const splitRecoveryTick = splitRecoveryUntilTick(
    state.clock.ticks,
    rules.requeening_recovery_days,
  );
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
    lastSplitTick: splitRecoveryTick,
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
    lastSplitTick: splitRecoveryTick,
  });
  const ledger = postLedgerEntry(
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
    state: withColonyHighWater(
      { ...state, apiary, inventory, ledger },
      highWater,
    ),
    code: 'OK',
    data: {
      parentColonyId: colonyId,
      daughterColonyId: daughterId,
      apiaryColonyHighWater: highWater,
      parentPopulation,
      daughterPopulation,
      daughterHoneyKg,
      splitCostCents,
      daughterQueenStatus: 'queenless',
      requiresQueen: true,
      queenRequirement:
        'daughter starts queenless: order_input productId=requeening and requeen with manage_bees action=requeen',
      enablingTool: 'manage_bees action=requeen',
      splitRecoveryUntilTick: splitRecoveryTick,
      splitRecoveryUntilDay: clockAtTick(splitRecoveryTick).day,
    },
  };
}

export function manageBeesReposition(
  state: FarmState,
  input: Record<string, unknown>,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const colonyId = stringArg(input, 'colonyId');
  const workerBlocked = beeChoreBlocked(state, 'reposition', colonyId);
  if (workerBlocked !== undefined) return workerBlocked;
  const requestedSite = stringArgAny(
    input,
    'site',
    'placement',
    'siteKind',
    'site_kind',
  );
  const colonyIndex = state.apiary.findIndex(
    (entry) => entry.colony.id === colonyId,
  );
  const colony = state.apiary[colonyIndex];
  if (colony === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { colonyId } };
  }
  const briefing = parseHiveBriefing(input, state);
  if (briefing.error !== undefined) return briefing.error;
  const site =
    requestedSite !== '' ? requestedSite : (briefing.seam?.siteKind ?? '');
  const placement = placementForSite(site);
  if (placement === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'site',
        site,
        allowedSites: [...HIVE_SITE_KINDS],
      },
    };
  }
  const seamSiteKind: HiveSiteKind =
    briefing.seam?.siteKind ??
    (HAZARD_SITE_KINDS.has(site) ? (site as HiveSiteKind) : site);
  const blocked = requireStandPlan(state, colonyId, briefing.seam);
  if (blocked !== null) return blocked;
  const movePlan = state.hiveMovePlans?.find(
    (candidate) => candidate.colonyId === colonyId,
  );
  const plannedFieldId =
    movePlan?.forageTarget !== undefined &&
    state.fields.some((field) => field.id === movePlan.forageTarget)
      ? movePlan.forageTarget
      : undefined;
  const existingSeam = state.apiarySeams?.find(
    (candidate) => candidate.colonyId === colonyId,
  );
  const targetSeam = {
    ...(briefing.seam ?? {}),
    ...(plannedFieldId === undefined ? {} : { fieldId: plannedFieldId }),
    colonyId,
    siteKind: seamSiteKind,
  };
  const landscapeSeam =
    briefing.seam ??
    existingSeam ??
    (plannedFieldId === undefined
      ? undefined
      : { colonyId, fieldId: plannedFieldId });
  const bloomCropId = state.fields.find(
    (field) => field.id === landscapeSeam?.fieldId,
  )?.cropStand?.cropId;
  const bloomField =
    bloomCropId !== undefined &&
    (BLOOM_CROPS as readonly string[]).includes(bloomCropId);
  const geographyBasis = apiaryGeographyFromLandscape({
    seam: landscapeSeam,
    bloomField,
  });
  const factor =
    Math.round(
      apiaryPlacementFactor(
        placement,
        context?.catalog?.apiary.colony.near_bloom_placement_factor,
      ) *
        geographyForageFactor(geographyBasis) *
        1000,
    ) / 1000;
  const ignoredGeographyArgs = [
    'distanceToBloomKm',
    'waterDistanceKm',
    'shadePct',
    'windbreak',
    'labourRateCentsPerHour',
  ].filter((key) => input[key] !== undefined);
  const planned = briefing.seam !== undefined || movePlan !== undefined;
  const stress = hiveMoveStress({
    planned,
    nightMove: movePlan?.nightMove,
    phase: state.clock.phase,
  });
  const requestedDistanceKm =
    movePlan?.distanceKm ?? numberArg(input, 'distanceKm', 1);
  if (!Number.isFinite(requestedDistanceKm) || requestedDistanceKm < 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        distanceKm: requestedDistanceKm,
        reason: 'distance must be finite and non-negative',
      },
    };
  }
  const cost = repositionCost({
    colonies: 1,
    distanceKm: requestedDistanceKm,
    // Loaded wage is a state/calibration authority, never caller input.
    labourRateCentsPerHour: loadedWageCentsPerHour(),
  });
  if (state.finance.cashCents < cost.costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: cost.costCents,
      },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Reposition colony ${colonyId} to ${site}`,
    [
      {
        accountId: 'professional_fees',
        direction: 'debit',
        amountCents: cost.costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: cost.costCents },
    ],
  );
  const apiary = [...state.apiary];
  apiary[colonyIndex] = {
    ...colony,
    colony: {
      ...colony.colony,
      healthPct: Math.max(0, colony.colony.healthPct - stress.healthLoss),
    },
    placement,
    placementFactor: factor,
    placementConfigured: true,
    geographyBasis,
  };
  const withSeam = {
    ...upsertApiarySeam({ ...state, apiary }, colonyId, targetSeam),
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
  const next =
    movePlan === undefined && stress.healthLoss === 0
      ? withSeam
      : {
          ...withSeam,
          ...(movePlan === undefined
            ? {}
            : {
                hiveMovePlans: (withSeam.hiveMovePlans ?? []).filter(
                  (candidate) => candidate.id !== movePlan.id,
                ),
              }),
          notices: withHiveMoveStressNotice(
            withSeam.notices,
            withSeam.clock,
            colonyId,
            stress,
          ),
        };
  return {
    state: next,
    code: 'OK',
    data: {
      colonyId,
      site,
      siteKind: seamSiteKind,
      placementFactor: factor,
      geographyBasis,
      ...(ignoredGeographyArgs.length === 0
        ? {}
        : { ignoredArgs: ignoredGeographyArgs }),
      ...cost,
      ...(briefing.seam === undefined ? {} : { briefing: briefing.seam }),
      ...(movePlan === undefined ? {} : { movePlanId: movePlan.id }),
      ...(stress.healthLoss === 0
        ? {}
        : { colonyStressHealthLoss: stress.healthLoss }),
    },
  };
}

export function manageBeesGrade(
  state: FarmState,
  input: Record<string, unknown>,
  _context?: ToolInvocationContext,
): ToolInvocationResult {
  const rejectedCallerGradeArgs = [
    'moisturePct',
    'floralPurityPct',
    'crystallized',
    'residueViolation',
  ].filter((key) => input[key] !== undefined);
  const colonyId = stringArg(input, 'colonyId');
  const gradeRank: Record<string, number> = {
    A: 0,
    B: 1,
    C: 2,
    processing: 3,
  };
  const grades = state.apiary
    .filter((entry) => colonyId === '' || entry.colony.id === colonyId)
    .map((entry) => {
      const hiveGrade = honeyGradeFromHiveState({
        honeyMoisturePct: entry.honeyMoisturePct,
        honeyFloralPurityPct: entry.honeyFloralPurityPct,
        chemicalResidueViolation: entry.colony.chemicalResidueViolation,
        smokeTaintPct: entry.smokeTaintPct,
        healthPct: entry.colony.healthPct,
      });
      const stored = apiaryStorageQuality({
        moisturePct:
          entry.honeyMoisturePct ?? HONEY_STORAGE_DEFAULTS.moisturePct,
        floralPurityPct:
          entry.honeyFloralPurityPct ?? HONEY_STORAGE_DEFAULTS.floralPurityPct,
        smokeTaintPct: entry.smokeTaintPct ?? 0,
        tempC: entry.storageTempC ?? HONEY_STORAGE_DEFAULTS.tempC,
        humidityPct:
          entry.storageHumidityPct ?? HONEY_STORAGE_DEFAULTS.humidityPct,
        days: entry.storageDays ?? 0,
      });
      const effectiveHoneyGrade =
        (gradeRank[stored.grade] ?? 0) > (gradeRank[hiveGrade.grade] ?? 0)
          ? stored.grade
          : hiveGrade.grade;
      const storageWorse = effectiveHoneyGrade !== hiveGrade.grade;
      return {
        colonyId: entry.colony.id,
        honeyKg: entry.colony.honeyKg,
        ...hiveGrade,
        grade: effectiveHoneyGrade,
        priceMultiplier: Math.min(
          hiveGrade.priceMultiplier,
          stored.priceMultiplier,
        ),
        issues: storageWorse
          ? [...new Set([...hiveGrade.issues, ...stored.issues])]
          : hiveGrade.issues,
        storedGrade: stored.grade,
        storageLossPct: stored.lossPct,
        effectiveHoneyGrade,
        saleGrade: effectiveHoneyGrade,
      };
    });
  if (colonyId !== '' && grades.length === 0) {
    return { state, code: 'UNKNOWN_ID', data: { colonyId } };
  }
  return {
    state,
    code: 'OK',
    data: {
      grades,
      gradeSource: 'state',
      ...(rejectedCallerGradeArgs.length > 0
        ? {
            rejectedCallerGradeArgs,
            ignoredArgs: rejectedCallerGradeArgs,
          }
        : {}),
      source: 'hive health and care records (state-derived)',
    },
  };
}

export function manageBeesExtraction(
  state: FarmState,
  input: Record<string, unknown>,
  _context?: ToolInvocationContext,
): ToolInvocationResult {
  const honeyKg = state.apiary.reduce(
    (total, entry) => total + entry.colony.honeyKg,
    0,
  );
  // Same capacity read as the harvest ticket: a quote that hides the storage
  // or extraction ceiling would promise honey the harvest cannot take.
  const capacityPreview = harvestCapacityPreview(state);
  const requestedKg = numberArg(input, 'quantityKg', Number.NaN);
  const quotedKg = Math.min(
    capacityPreview.gates.harvestableKg,
    Number.isFinite(requestedKg) && requestedKg > 0
      ? Math.min(honeyKg, requestedKg)
      : honeyKg,
  );
  const labour = apiaryExtractionLabour({
    honeyKg: quotedKg,
    workers: state.labour?.workers,
    requiredHours: BEE_CHORE_HOURS.extraction,
  });
  const ignoredCallerArgs = ['crewSize', 'hourlyWageCents'].filter(
    (key) => input[key] !== undefined,
  );
  const gradeRank: Record<string, number> = {
    A: 0,
    B: 1,
    C: 2,
    processing: 3,
  };
  const storageProjections = state.apiary
    .filter((entry) => entry.colony.honeyKg > 0)
    .map((entry) =>
      apiaryStorageQuality({
        moisturePct:
          entry.honeyMoisturePct ?? HONEY_STORAGE_DEFAULTS.moisturePct,
        floralPurityPct:
          entry.honeyFloralPurityPct ?? HONEY_STORAGE_DEFAULTS.floralPurityPct,
        smokeTaintPct: entry.smokeTaintPct ?? 0,
        tempC: entry.storageTempC ?? HONEY_STORAGE_DEFAULTS.tempC,
        humidityPct:
          entry.storageHumidityPct ?? HONEY_STORAGE_DEFAULTS.humidityPct,
        days: entry.storageDays ?? 0,
      }),
    );
  const projectedStorage =
    storageProjections.length === 0
      ? undefined
      : storageProjections.reduce((worst, candidate) =>
          (gradeRank[candidate.grade] ?? 0) > (gradeRank[worst.grade] ?? 0)
            ? candidate
            : worst,
        );
  return {
    state,
    code: 'OK',
    data: {
      honeyKg: Math.round(honeyKg * 100) / 100,
      quotedKg: Math.round(quotedKg * 100) / 100,
      smokeTaintPct: Math.max(
        0,
        ...state.apiary.map((entry) => entry.smokeTaintPct ?? 0),
      ),
      ...labour,
      extractionCapacityKg: capacityPreview.gates.extractionCapacityKg,
      storageCapacityKg: capacityPreview.gates.storageCapacityKg,
      capacityBound:
        capacityPreview.gates.extractionBinding ||
        capacityPreview.gates.storageBinding,
      labourBound: capacityPreview.gates.labourBound ?? false,
      availableCrew: capacityPreview.gates.availableCrew ?? null,
      ...(projectedStorage === undefined
        ? {}
        : {
            projectedGrade: projectedStorage.grade,
            projectedStorageLossPct: projectedStorage.lossPct,
            projectedCrystallized: projectedStorage.crystallized,
            projectedStorageIssues: projectedStorage.issues,
          }),
      unharvestedKg:
        Math.round(
          (capacityPreview.totalHoneyKg - capacityPreview.gates.harvestableKg) *
            100,
        ) / 100,
      capacityNote: capacityPreview.gates.note,
      advisoryOnly: true,
      mintsLot: false,
      enablingTool: 'manage_bees action=harvest',
      note: 'quote only; harvest is the state-changing extraction that creates a saleable lot',
      ...(ignoredCallerArgs.length === 0
        ? {}
        : { ignoredArgs: ignoredCallerArgs }),
    },
  };
}

/** Priced clean-store/ventilation action that mitigates accumulated smoke taint. */
export function manageBeesCleanStorage(
  state: FarmState,
  input: Record<string, unknown>,
  _context?: ToolInvocationContext,
): ToolInvocationResult {
  const colonyId = stringArg(input, 'colonyId');
  const workerBlocked = beeChoreBlocked(state, 'clean_storage', colonyId);
  if (workerBlocked !== undefined) return workerBlocked;
  const costCents = 1_200;
  if (
    colonyId !== '' &&
    !state.apiary.some((entry) => entry.colony.id === colonyId)
  ) {
    return { state, code: 'UNKNOWN_ID', data: { colonyId } };
  }
  if (state.finance.cashCents < costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: costCents,
      },
    };
  }
  const apiary = state.apiary.map((entry) => {
    if (colonyId !== '' && entry.colony.id !== colonyId) return entry;
    return {
      ...entry,
      smokeTaintPct: Math.max(
        0,
        (entry.smokeTaintPct ?? 0) - SMOKE_TAINT_MITIGATION_PCT,
      ),
      // Mitigation is applied here once; the Night settlement must not apply
      // the same credit again from a persisted field.
    };
  });
  if (apiary.length === 0) {
    return { state, code: 'UNKNOWN_ID', data: { colonyId } };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Clean-store honey to lift smoke taint',
    [
      { accountId: 'storage', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return {
    state: {
      ...state,
      apiary,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    code: 'OK',
    data: {
      colonyId,
      mitigationPct: SMOKE_TAINT_MITIGATION_PCT,
      costCents,
      smokeTaintPct: apiary
        .filter((entry) => colonyId === '' || entry.colony.id === colonyId)
        .map((entry) => entry.smokeTaintPct ?? 0),
    },
  };
}

export { manageBeesStorage } from './registry-livestock-bees-storage.ts';

export function manageBeesForage(
  state: FarmState,
  input: Record<string, unknown>,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  let weather: {
    tMaxC: number;
    tMinC: number;
    windMs: number;
    precipMm: number;
  } = {
    tMaxC: 24,
    tMinC: 12,
    windMs: 3,
    precipMm: 0,
  };
  try {
    const wx = weatherForRunDay({
      seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
      climate: state.climate,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      events: state.events,
      tick: state.clock.ticks,
    });
    weather = {
      tMaxC: wx.tMaxC,
      tMinC: wx.tMinC,
      windMs: wx.windMs,
      precipMm: wx.precipMm,
    };
  } catch {
    // keep explicit defaults when the clock day is outside a weather year
  }
  const colonyId = stringArg(input, 'colonyId');
  const seams = state.apiarySeams ?? [];
  const bloomFieldIds = seams
    .map((seam) => seam.fieldId)
    .filter((fieldId): fieldId is string => fieldId !== undefined);
  const seamFieldId =
    seams.find((seam) => seam.colonyId === colonyId)?.fieldId ??
    bloomFieldIds[0];
  const apiaryRules =
    context?.catalog?.apiary.colony ?? shippedApiaryCatalog.colony;
  const inNectarSeason = inSeasonWindow(
    state.clock.day,
    apiaryRules.nectar_season_start_day,
    apiaryRules.nectar_season_end_day,
  );
  const droughtActive = droughtActiveForState(state, state.clock);
  const droughtSeverity = droughtSeverityForState(state);
  const colonyBloom = apiaryColonyBloom({
    ...(seamFieldId === undefined ? {} : { seamFieldId }),
    fields: state.fields,
    day: state.clock.day,
    clockOrdinal: state.clock.yearIndex * 365 + state.clock.day,
    inNectarSeason,
  });
  const blooming = colonyBloom.blooming;
  const bloomMultiplier = colonyBloom.nectarMultiplier;
  const smokeIndex = state.extendedSystems?.workWindow?.today.smokeIndex;
  // Geography is landscape-derived like place/reposition: the colony's own
  // seam supplies bloom distance, water and shelter truth, never caller args.
  const colonySeam = seams.find((seam) => seam.colonyId === colonyId);
  const geographySeam =
    colonySeam ??
    (seamFieldId === undefined
      ? undefined
      : seams.find((seam) => seam.fieldId === seamFieldId));
  const geographyBloomCropId = state.fields.find(
    (field) => field.id === (geographySeam?.fieldId ?? seamFieldId),
  )?.cropStand?.cropId;
  const geographyBloomField =
    geographyBloomCropId !== undefined &&
    (BLOOM_CROPS as readonly string[]).includes(geographyBloomCropId);
  const geographyBasis = apiaryGeographyFromLandscape({
    seam: geographySeam,
    bloomField: geographyBloomField,
  });
  const ignoredCallerArgs = [
    'tMaxC',
    'tMinC',
    'windMs',
    'precipMm',
    'blooming',
    'smokeIndex',
    'distanceToBloomKm',
    'waterDistanceKm',
    'shadePct',
    'windbreak',
  ].filter((key) => input[key] !== undefined);
  // Weather-only index, identical to settlement and get_observation: the bloom
  // gate is published separately through `blooming`/`bloomMultiplier`.
  const index = settlementForageIndex({
    weather: {
      ...weather,
      ...(smokeIndex === undefined ? {} : { smokeIndex }),
    },
    ...(smokeIndex === undefined ? {} : { smokeIndex }),
    ...(droughtActive ? { droughtActive: true, droughtSeverity } : {}),
  });
  const gates = forageGateFactors({
    ...weather,
    blooming,
    ...(smokeIndex === undefined ? {} : { smokeIndex }),
    ...(droughtActive ? { droughtSeverity } : {}),
  });
  const geography = geographyForageFactor(geographyBasis);
  return {
    state,
    code: 'OK',
    data: {
      colonyId: colonyId === '' ? null : colonyId,
      forageIndex: index,
      geographyFactor: geography,
      weather,
      blooming,
      bloomMultiplier,
      bloomFieldIds,
      forageGates: gates,
      floraBasis:
        colonyBloom.source === 'seam_field'
          ? 'seam field bloom'
          : colonyBloom.source === 'wildflower_calendar'
            ? 'bloom calendar'
            : 'outside nectar season',
      ...(smokeIndex === undefined ? {} : { smokeIndex }),
      ...(droughtActive ? { droughtSeverity } : {}),
      ...(ignoredCallerArgs.length === 0
        ? {}
        : {
            ignoredArgs: ignoredCallerArgs,
            note: 'forage_report is a state-derived readout; caller weather/bloom overrides are ignored',
          }),
    },
  };
}

export function manageBeesStanding(
  state: FarmState,
  input: Record<string, unknown>,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const derived = derivedApiaryBuyerStanding(state);
  const counters = {
    deliveredContracts: derived.deliveredContracts ?? 0,
    missedContracts: derived.missedContracts ?? 0,
    residueViolations: derived.residueViolations ?? 0,
    yearsTrading: derived.yearsTrading ?? 1,
  };
  const overrides: Partial<typeof counters> = {};
  for (const key of Object.keys(counters) as (keyof typeof counters)[]) {
    if (input[key] !== undefined) {
      overrides[key] = numberArg(input, key, counters[key]);
    }
  }
  const hasOverrides = Object.keys(overrides).length > 0;
  const standingPenalty = derived.forcedTreatmentPenalty ?? 0;
  const settledStanding = buyerStanding({
    ...counters,
    ...(standingPenalty > 0 ? { standingPenalty } : {}),
  });
  // Caller counters are advisory only; settled contracts and residue history
  // are the sole authority and a readout must never rewrite them.
  const rejectedStandingArgs = hasOverrides
    ? (Object.keys(overrides) as string[])
    : [];
  const effective = settledStanding;
  const honeyProduct = context?.catalog?.products.products.find(
    (candidate) => candidate.id === 'honey_extracted',
  );
  const baseQuoteCents =
    honeyProduct?.base_price.unit === 'lb'
      ? honeyProduct.base_price.amount_cents
      : 0;
  const standingAdjustedQuoteCents = Math.round(
    baseQuoteCents *
      buyerStandingPriceMultiplier(effective.band, effective.premiumPct),
  );
  return {
    state,
    code: 'OK',
    data: {
      ...effective,
      channelCapacityLb: buyerChannelCapacityLb(effective.band),
      standingAdjustedQuoteCents,
      enablingTool: 'sell_product',
      extractionBookingTool: 'manage_bees action=stand_upkeep',
      ...(hasOverrides ? { advisory: overrides } : {}),
      ...(rejectedStandingArgs.length > 0
        ? {
            rejectedCallerStandingArgs: rejectedStandingArgs,
            ignoredArgs: rejectedStandingArgs,
            note: 'caller counters are advisory only and are never persisted or used for pricing',
          }
        : {}),
      source: 'settled contracts and residue history (state-derived)',
      persisted: 0,
      colonies: state.apiary.map((entry) => ({
        colonyId: entry.colony.id,
        buyerStanding: entry.buyerStanding ?? derived,
      })),
    },
  };
}
