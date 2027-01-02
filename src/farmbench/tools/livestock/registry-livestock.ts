/** Implements the livestock action handlers exposed through the agent tool registry. */

import { absoluteRunDay } from '../../core/calendar.ts';
import { uniqueNoticeId } from '../../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../../core/rng.ts';
import {
  CULL_PRODUCT_BY_SPECIES,
  shearWool,
  woolGradeForHerd,
  woolMoistureTaintForState,
} from '../../engine/animal-enterprises.ts';
import {
  AUTOMATION_ASSET_PROFILES,
  assetForRule,
} from '../../engine/automation-assets.ts';
import {
  buyerStandingBlock,
  getBuyerStanding,
} from '../../engine/buyer-standing.ts';
import {
  calibratedPeakYieldKg,
  herdCullProductId,
} from '../../engine/calibrated-livestock.ts';
import {
  careTaskClaimedThisTick,
  recordCareTask,
  recordHerdDiagnostic,
} from '../../engine/care.ts';
import {
  bulkTankObservation,
  bulkTankOccupancyLitres,
  bulkTankServiceable,
  consumeDairyIncidentTick,
  dailyMilkKg,
  dairyReplacementValuation,
  deriveMilkComponents,
  dumpedMilkLossCents,
  MILK_SCC_THRESHOLDS,
  MILK_SCREEN_FEE_CENTS,
  milkAndBlock,
  milkCollectValueCents,
  milkComponentPricing,
  milkGrade,
  milkUnitsToLitres,
  purchaseLactationDay,
  TANK_TEMP_FULL_DUMP_C,
  TANK_TEMP_SAFE_MAX_C,
  tankDumpShare,
} from '../../engine/dairy-operations.ts';
import { eggGradeForHerd } from '../../engine/egg-pricing.ts';
import { droughtActiveForState } from '../../engine/events.ts';
import { manureHandlingEconomics } from '../../engine/grazing.ts';
import {
  DIRECT_LIVESTOCK_CHORE_HOURS,
  HERD_CHORE_PHASE_CAP,
  herdWorkFor,
  recordDirectHerdChore,
  runHoofTrimSession,
} from '../../engine/herd-work.ts';
import {
  fatigueGainForHours,
  recordMilkingHoursWorked,
  recordOperatorHoursWorked,
  updateWorkerDay,
  type WorkerState,
  workerAvailable,
  workerWithinDailyShiftCap,
} from '../../engine/labor.ts';
import { stockOperatorQualified } from '../../engine/routine-husbandry.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  DEFAULT_CULL_WEIGHT_KG,
  defaultCullPriceCentsPerHead,
} from '../../engine/livestock-breeding.ts';
import {
  appendGeneticsRecord,
  checkAnimalSaleAllowed,
  effectiveHerdWeightKg,
  isDeadAnimal,
  nextGeneticsRecordSequence,
  parseAnimalScope,
  saleGateForHerd,
} from '../../engine/livestock-cohorts.ts';
import {
  WATER_REPAIR_CENTS,
  WATER_TEST_FEE_CENTS,
  WATER_THAW_CENTS_PER_HOUR,
  WATER_THAW_HOURS,
  WATER_TREATMENT_CENTS_PER_HEAD,
  WATER_TREATMENT_MIN_CENTS,
} from '../../engine/livestock-constants.ts';
import {
  CULL_CLASS_DISCOUNT,
  cullQuoteForHerdState,
  cullSettlementTicketId,
} from '../../engine/livestock-cull-quote.ts';
import {
  feedSafetyAssay,
  isLotQuarantined,
} from '../../engine/livestock-depth.ts';
import { geneticsAdjustedHeadPriceCents } from '../../engine/livestock-genetics.ts';
import { checkLivestockSaleAllowed } from '../../engine/livestock-health.ts';
import {
  applyPenRemediation,
  PEN_REMEDIATION_BEDDING_PCT,
  PEN_REMEDIATION_FEE_CENTS,
  stockWaterOutage,
  stockWaterOutageRemedy,
} from '../../engine/livestock-husbandry.ts';
import {
  appendHerdMovement,
  materialVectorEpisodeIdFor,
  resolveMaterialVectorExposure,
  transferMaterialVectorExposure,
} from '../../engine/livestock-movements.ts';
import {
  applyCopperPoisoning,
  assessCopperPoisoning,
  copperDoseStampKey,
  MAX_COPPER_DOSE_STAMPS,
} from '../../engine/livestock-nutrition.ts';
import {
  applyLateSaleDiscountCents,
  auctionFeeSchedule,
} from '../../engine/livestock-processing.ts';
import {
  assessBunkSpace,
  assessFeedHazard,
  cattleDeclaredPhase,
  cattlePhaseForHerd,
  cattlePhaseGainFactor,
  cullPriceCurve,
  evaluateRation,
  homeGrownRationComponents,
  isRationProduct,
  layerFeedIndex,
  persistedRationOutputMultiplier,
  rationChangedFromPersisted,
  sizeWater,
  sortingWastePct,
  tmrTopDressActive,
} from '../../engine/livestock-ration.ts';
import { milkHoldStatus } from '../../engine/livestock-reportable.ts';
import {
  DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD,
  feedQualityFromValue,
  LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER,
  MAX_STOCK_WATER_RESERVE_DAYS,
  waterFreezeFraction,
  waterQualityFromTest,
} from '../../engine/livestock-reserves.ts';
import {
  livestockSaleEnablingTool,
  livestockSaleGate,
  lotFoodSafetyBlock,
  procedureAdjustedSaleCents,
} from '../../engine/livestock-sale-gate.ts';
import {
  livestockSaleBookValueEntries,
  livestockWriteOffEntries,
  removeHeadAndValue,
} from '../../engine/livestock-value.ts';
import {
  clampLiveSaleTransportHours,
  herdWelfare,
  LIVE_SALE_TRANSPORT_HOURS_DEFAULT,
  procedureSaleMultiplier,
  recordWelfareViolation,
  transportWelfare,
  WELFARE_MINIMUM_STANDARD,
  welfareBand,
  welfarePremiumMultiplier,
} from '../../engine/livestock-welfare.ts';
import {
  applyMachineWear,
  applyStructureConditionWrite,
  assetFullConditionValueCents,
  breakdownHazard,
  COLD_WEAR_MULTIPLIER,
  dayOrdinal,
  freezingForState,
  GROUNDED_CONDITION,
  type MachineWeatherContext,
  machineBreakdownProbability,
  machineDelivered,
  machineLaidUpForYear,
  machineryNeglectUpliftWithLedger,
  milkingSessionHours,
  PARLOR_FATIGUE_PER_HOUR,
  parlorLeaseExpired,
  parlorMilkingHours,
  readyTickAfterDays,
  rollBreakdown,
  trafficRiskUplift,
  weatherWearMultiplier,
} from '../../engine/machinery.ts';
import { manureProfileIdForSpecies } from '../../engine/manure-application.ts';
import {
  applyParlorCalibrationConsequence,
  checkParlorMilking,
  PARLOR_LINER_HOURS_LIMIT,
  PARLOR_YARD_SATURATION_MM,
  parlorCalibrationOverdue,
  parlorLinerWear,
} from '../../engine/milking-parlor.ts';
import { withdrawalCauseView } from '../../engine/observe-views.ts';
import {
  powerAvailable,
  powerRecoveryToolForState,
} from '../../engine/power-system.ts';
import { recordSaleReputation } from '../../engine/reputation.ts';
import { operatorQualifiedForOperation } from '../../engine/scheduler/index.ts';
import {
  applyHerdIncidentTick,
  CLEARED_FLOOR_EGG_STATE,
  collectableFloorEggUnits,
  FLOOR_EGG_COOP_TEMP_C,
  floorEggContaminated,
  floorEggContaminationShare,
  herdIncidentCleanupCostCents,
} from '../../engine/species-husbandry.ts';
import {
  FEED_PHASES,
  type FeedPhase,
} from '../../engine/state/foundation-seams.ts';
import type { MachineState } from '../../engine/state/land-state.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { TASK_OVERTIME_MULTIPLIER } from '../../engine/task-assignments.ts';
import { upkeepDebtByCategory } from '../../engine/upkeep.ts';
import {
  LB_PER_KG,
  rawInputProductId,
} from '../../engine/value-added-processing.ts';
import {
  STOCK_WATER_PUMPING_CENTS_PER_L,
  stockWaterHeated,
  waterSystemStatus,
} from '../../engine/water-operations.ts';
import { dailyWeather, weatherForRunDay } from '../../engine/weather.ts';
import { recordMilkingSession } from '../../engine/worker-performance.ts';
import {
  WORKER_SPECIALTIES,
  workerSkillFactor,
  workerSpecialtyFor,
} from '../../engine/workforce.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { isKnownToolCode } from '../tool-codes.ts';
import { honeyTradeBlocked } from './registry-apiary-harvest.ts';
import {
  DEPTH_MANAGE_LIVESTOCK_ACTIONS,
  manageLivestockDepth,
  manageProcessorQueue,
} from './registry-livestock-depth.ts';
import {
  FOLLOWUP_MANAGE_LIVESTOCK_ACTIONS,
  manageLivestockFollowups,
} from './registry-livestock-followups.ts';
import {
  HUSBANDRY_MANAGE_LIVESTOCK_ACTIONS,
  manageLivestockHusbandry,
} from './registry-livestock-husbandry.ts';
import {
  buyLivestock as buyLivestockFromSales,
  canonicalSpeciesId,
  purchaseTargetHerd,
} from './registry-livestock-sales.ts';

declare module '../../engine/state/storage-state.ts' {
  interface InventoryLotState {
    readonly origin?: {
      readonly herdId: string;
      readonly day: number;
      readonly yearIndex: number;
    };
  }
}

type InventoryLotWithOrigin = FarmState['inventory'][number] & {
  readonly origin?: {
    readonly herdId: string;
    readonly day: number;
    readonly yearIndex: number;
  };
};

/**
 * Deadstock rejection code. Uses the dedicated domain code once it is
 * registered in the tool taxonomy and a registered validation code until then,
 * so the boundary code-inventory check stays green.
 */
export const DEADSTOCK_REJECTION_CODE = isKnownToolCode(
  'DEADSTOCK_NOT_SALEABLE',
)
  ? 'DEADSTOCK_NOT_SALEABLE'
  : 'VALIDATION_ERROR';

const DIRECT_LIVESTOCK_CHORE_ACTIONS = new Set([
  'feed',
  'water',
  'collect',
  'treat',
  'minerals',
  'mineral',
  'mineral_supplement',
  'supplement_minerals',
  'colostrum',
  'give_colostrum',
  'feed_colostrum',
  'shelter',
  'microclimate',
  'parturition',
  'calving',
  'footbath',
  'fly_control',
  'remove_manure',
  'clean_incident',
  'remediate_pen',
  'breed',
  'assist_birth',
  'pregnancy_check',
  'call_vet',
  'dry_off',
  'milk_screen',
  'fec_test',
  'famacha_score',
  'drench',
  'tag_id',
  'scrapie_tag',
  'shear',
  'dehorn',
  'castrate',
  'hoof_trim',
  'dental',
  'pen_cleaning',
]);

/**
 * Direct livestock actions that touch animal health and therefore need the
 * stockperson specialty when a hired hand is named.
 */
const STOCK_OPERATOR_TOOL_ACTIONS: ReadonlySet<string> = new Set([
  'treat',
  'drench',
  'footbath',
  'fec_test',
  'call_vet',
]);

// @lat: [[tool-plumbing#Tool plumbing#Livestock tools]]
// @lat: [[tool-plumbing#Tool plumbing#Livestock action tables]]
/** Applies the requested changes to livestock and reports the resulting state. */
export function manageLivestock(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const action = stringArg(input, 'action') || 'inspect';
  if (!KNOWN_MANAGE_LIVESTOCK_ACTIONS.has(action)) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        tool: 'manage_livestock',
        action,
        allowedActions: ALL_MANAGE_LIVESTOCK_ACTIONS,
      },
    };
  }
  const herdId = stringArgAny(input, 'herdId', 'herd_id');
  const index = state.livestock.findIndex((herd) => herd.id === herdId);
  const herd = state.livestock[index];

  if (action === 'inspect') {
    if (herd === undefined) {
      return { state, code: 'OK', data: state.livestock };
    }
    const scope = parseAnimalScope(input, herd);
    if (scope.error !== undefined) {
      return {
        state,
        code:
          scope.error.code === 'ANIMAL_NOT_FOUND'
            ? 'ANIMAL_NOT_FOUND'
            : 'VALIDATION_ERROR',
        data: { herdId, ...scope.error.detail },
      };
    }
    if (
      scope.animalIds === undefined &&
      scope.cohortId === undefined &&
      scope.tag === undefined
    ) {
      return { state, code: 'OK', data: herd };
    }
    const individuals = (herd.individuals ?? []).filter(
      (animal) =>
        (scope.animalIds === undefined ||
          scope.animalIds.includes(animal.id)) &&
        (scope.tag === undefined || animal.tag === scope.tag) &&
        (scope.cohortId === undefined || animal.cohortId === scope.cohortId),
    );
    const cohorts = (herd.cohorts ?? []).filter(
      (cohort) => scope.cohortId === undefined || cohort.id === scope.cohortId,
    );
    return {
      state,
      code: 'OK',
      data: { ...herd, cohorts, individuals, scope },
    };
  }
  if (action === 'processor_queue')
    return manageProcessorQueue(state, args, context);
  if (action === 'trim') {
    const session = [...herdWorkFor(state).sessions]
      .reverse()
      .find(
        (item) =>
          item.herdId === herdId && item.kind === 'hoof_trim' && !item.complete,
      );
    if (session === undefined) {
      return { state, code: 'NOT_FOUND', data: { herdId, action } };
    }
    const result = runHoofTrimSession(state, session.id);
    return result.ok
      ? { state: result.state, code: 'OK', data: { sessionId: session.id } }
      : {
          state: result.state,
          code: result.code,
          data: { sessionId: session.id },
        };
  }

  if (herd === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { herdId } };
  }
  // Sheep compliance aliases: FAMACHA scoring delegates to the FEC/parasite
  // check, scrapie tagging delegates to tag_id and persists an animal tag.
  // Both are refused for every other species with a specific validation code.
  const SHEEP_ACTION_ALIASES: Readonly<Record<string, string>> = {
    famacha_score: 'fec_test',
    scrapie_tag: 'tag_id',
  };
  const canonicalAction = SHEEP_ACTION_ALIASES[action] ?? action;
  const isSheepAlias = canonicalAction !== action;
  if (isSheepAlias && herd.speciesId !== 'sheep') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { action, speciesId: herd.speciesId, reason: 'sheep-only action' },
    };
  }
  const canonicalArgs = isSheepAlias
    ? { ...input, action: canonicalAction }
    : args;
  // Health-sensitive stock work is gated on the stockperson specialty whenever
  // a hired hand is named; an omitted operator stays the owner path.
  if (STOCK_OPERATOR_TOOL_ACTIONS.has(canonicalAction)) {
    const operatorId = stringArgAny(input, 'operatorId', 'operator_id');
    if (operatorId.length > 0 && !stockOperatorQualified(state, operatorId)) {
      return {
        state,
        code: 'OPERATOR_NOT_QUALIFIED',
        data: {
          action,
          operatorId,
          requiredSpecialty: 'stockperson',
          enablingTool: 'manage_workforce',
        },
      };
    }
  }
  const chargeDirectChore = (
    result: ToolInvocationResult,
  ): ToolInvocationResult => {
    // A toxic mineral dose commits its work (and its deaths) under the
    // COPPER_TOXICITY informational code, so it still charges the chore.
    if (
      (result.code !== 'OK' && result.code !== 'COPPER_TOXICITY') ||
      result.state === state ||
      !DIRECT_LIVESTOCK_CHORE_ACTIONS.has(canonicalAction)
    ) {
      return result;
    }
    const usage = recordDirectHerdChore(
      result.state,
      herdId,
      state.clock,
      DIRECT_LIVESTOCK_CHORE_HOURS,
    );
    return {
      ...result,
      state: usage.state,
      data: {
        ...asRecord(result.data),
        directCharge: true,
        choreCount: usage.count,
        chorePhaseCap: HERD_CHORE_PHASE_CAP,
        choreCapacityBound: usage.count > HERD_CHORE_PHASE_CAP,
        overtimeCents: usage.overtimeCents,
      },
    };
  };
  const finishResult = (result: ToolInvocationResult): ToolInvocationResult => {
    let finished = result;
    if (action === 'scrapie_tag' && result.code === 'OK') {
      const tag = stringArg(input, 'tagId') || stringArg(input, 'animalTag');
      if (tag !== '') {
        const livestock = [...result.state.livestock];
        const current = livestock[index];
        if (current !== undefined) {
          livestock[index] = { ...current, animalTag: tag };
          finished = { ...result, state: { ...result.state, livestock } };
        }
      }
    }
    return chargeDirectChore(finished);
  };
  // Batch-by-default actions accept cohortId?/animalIds?/tag? scoping.
  if (action === 'feed' || action === 'water') {
    const scope = parseAnimalScope(input, herd);
    if (scope.error !== undefined) {
      return {
        state,
        code:
          scope.error.code === 'ANIMAL_NOT_FOUND'
            ? 'ANIMAL_NOT_FOUND'
            : 'VALIDATION_ERROR',
        data: { herdId, ...scope.error.detail },
      };
    }
  }

  const handler = LIVESTOCK_ACTION_HANDLERS[action];
  if (handler !== undefined) {
    return finishResult(handler(state, input, herdId, herd, index, context));
  }

  const followup = manageLivestockFollowups(state, canonicalArgs, herd, index);
  if (followup !== null) return finishResult(followup);

  const husbandry = manageLivestockHusbandry(
    state,
    canonicalArgs,
    herd,
    index,
    context,
  );
  if (husbandry !== null) return finishResult(husbandry);

  const depth = manageLivestockDepth(
    state,
    canonicalArgs,
    herd,
    index,
    context,
  );
  if (depth !== null) return finishResult(depth);

  return { state, code: 'VALIDATION_ERROR', data: { action } };
}

type LivestockHerd = FarmState['livestock'][number];

/** Daily outputs legitimately produced by `collect` for each species. Cull and
 * meat aliases are deliberately absent: they are minted by cull/process paths. */
const DAILY_COLLECT_PRODUCTS: Readonly<Record<string, readonly string[]>> = {
  layer: ['eggs'],
  dairy_cow: ['milk'],
  sheep: ['wool'],
};

/** Raw-meat product each meat species may collect as a kg processing lot. */
const RAW_MEAT_COLLECT_PRODUCTS: Readonly<Record<string, string>> = {
  layer: 'spent-hens',
  broiler: 'meat-chicken',
  sheep: 'lamb',
  swine: 'pork',
  feedlot: 'graded-carcass',
  beef_cow_calf: 'beef-calf',
  dairy_cow: 'cull-cow',
};

/** Daily collectable product ids for a species (empty for meat species). */
function dailyCollectProducts(speciesId: string): readonly string[] {
  return DAILY_COLLECT_PRODUCTS[speciesId] ?? [];
}

/** Resolves how many units of one product a herd can currently release. */
function resolveProductUnitDraw(
  herd: LivestockHerd,
  productId: string,
): { readonly stockUnits: number; readonly bucketBefore: number } {
  const total = Math.max(0, Math.floor(herd.productUnits ?? 0));
  const byProduct = herd.productUnitsByProductId;
  const explicit = byProduct?.[productId];
  if (byProduct === undefined)
    return { stockUnits: total, bucketBefore: total };
  if (explicit !== undefined) {
    const bucket = Math.max(0, Math.floor(explicit));
    return { stockUnits: Math.min(bucket, total), bucketBefore: bucket };
  }
  // Night ticks still accrue the shared pool only; adopt it for a species'
  // single daily product so the per-product seam never blocks legitimate work.
  if (dailyCollectProducts(herd.speciesId).length === 1) {
    return { stockUnits: total, bucketBefore: total };
  }
  return { stockUnits: 0, bucketBefore: 0 };
}

/** Patches both the shared pool and the per-product seam after a draw. */
function decrementProductUnits(
  herd: LivestockHerd,
  productId: string,
  bucketBefore: number,
  units: number,
): Pick<LivestockHerd, 'productUnits' | 'productUnitsByProductId'> {
  const byProduct = herd.productUnitsByProductId;
  const productUnits = Math.max(0, (herd.productUnits ?? 0) - units);
  if (byProduct === undefined) return { productUnits };
  return {
    productUnits,
    productUnitsByProductId: {
      ...byProduct,
      [productId]: Math.max(0, bucketBefore - units),
    },
  };
}

type LivestockActionHandler = (
  state: FarmState,
  input: Record<string, unknown>,
  herdId: string,
  herd: LivestockHerd,
  index: number,
  context: ToolInvocationContext | undefined,
) => ToolInvocationResult;

/** Feeds a herd from an inventory lot, honoring ration completeness. */
function feedLivestock(
  state: FarmState,
  input: Record<string, unknown>,
  _herdId: string,
  herd: LivestockHerd,
  index: number,
  context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  if (stockWaterOutage(state, herd, state.clock.day)) {
    return {
      state,
      code: 'WATER_EMPTY',
      data: {
        herdId: _herdId,
        enablingTool: stockWaterOutageRemedy(state),
        reason: 'stock water outage: restore drinkable water before feeding',
      },
    };
  }
  const animal = context?.catalog?.animals.animals.find(
    (candidate) => candidate.id === herd.speciesId,
  );
  let lotId = stringArg(input, 'inventoryLotId');
  const quantityKg = numberArg(input, 'quantityKg', 0);
  if (lotId === '') {
    const homeGrown = homeGrownRationComponents(state).find((candidate) =>
      animal?.feed.includes(candidate.productId),
    );
    if (homeGrown !== undefined) lotId = homeGrown.lotId;
  }
  const lotIndex = state.inventory.findIndex((lot) => lot.id === lotId);
  const lot = state.inventory[lotIndex];
  if (animal === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'livestock catalog is unavailable' },
    };
  }
  // Ration-card feeding: a lot is loadable when the catalog feed list or
  // the documented species ration names it. Unknown SKUs stay rejected.
  const rationAllowed =
    lot !== undefined &&
    (animal.feed.includes(lot.productId) || isRationProduct(lot.productId));
  if (lot === undefined || lot.unit !== 'kg' || !rationAllowed) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: {
        inventoryLotId: lotId,
        speciesId: herd.speciesId,
        enablingTool: 'order_input',
      },
    };
  }
  if (isLotQuarantined(lot)) {
    return {
      state,
      code: 'FEED_HOLD',
      data: {
        inventoryLotId: lot.id,
        reason: 'lot is under feed-safety quarantine',
        enablingTool: 'manage_livestock',
        action: 'manage_feed_safety',
      },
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
  // Multi-input ration completeness: callers pass the full component
  // list; otherwise the single lot stands in for the whole card.
  const rawComponents = Array.isArray(input['components'])
    ? input['components'].filter(
        (component): component is string => typeof component === 'string',
      )
    : [lot.productId];
  const components = Array.from(new Set([lot.productId, ...rawComponents]))
    .filter((component) => component.length > 0 && component.length <= 64)
    .slice(0, 8);
  // A wagon-mixed lot carries the components it was actually built from.
  // Scoring uses that persisted list instead of the `tmr-ration` label, while
  // `components` above still drives the physical lot debits for a declared
  // multi-input feed (the mixed lot itself is the only lot debited here).
  const persistedMix =
    lot.productId === 'tmr-ration' && lot.components !== undefined
      ? Array.from(new Set(lot.components))
          .filter((component) => component.length > 0 && component.length <= 64)
          .slice(0, 8)
      : undefined;
  const rationComponents = persistedMix ?? components;
  // A wagon-mixed lot already embodies its components: caller-declared
  // components are echoed, never debited a second time.
  const mixedTmrLot =
    lot.productId === 'tmr-ration' && lot.components !== undefined;
  const knownFeedIds = new Set(
    (context?.catalog?.products.products ?? [])
      .filter((candidate) => candidate.category === 'feed')
      .map((candidate) => candidate.id),
  );
  const availableComponentIds = new Set(
    state.inventory
      .filter((candidate) => candidate.unit === 'kg')
      .map((candidate) => candidate.productId),
  );
  const unknownComponent = components.find(
    (component) =>
      !knownFeedIds.has(component) &&
      !(isRationProduct(component) && availableComponentIds.has(component)),
  );
  if (unknownComponent !== undefined) {
    return {
      state,
      code: 'UNKNOWN_PRODUCT',
      data: {
        component: unknownComponent,
        reason: 'ration component is not a buyable feed SKU',
      },
    };
  }
  // Only a persisted mix composition is authoritative for dairy TMR
  // completeness; the bare `tmr-ration` label is a 0.75 substitute here too,
  // matching the nightly pass.
  const completeness = evaluateRation(
    herd.speciesId,
    components,
    herd.daysSinceBirth,
    persistedMix,
  );
  const strictRation =
    input['rationPolicy'] === 'strict' || input['ration_policy'] === 'strict';
  const allowIncompleteRation =
    input['allowIncompleteRation'] === true ||
    input['allow_incomplete_ration'] === true;
  if (
    !completeness.complete &&
    !allowIncompleteRation &&
    (strictRation ||
      persistedMix !== undefined ||
      (completeness.code === 'FORBIDDEN_COMPONENT' &&
        input['allowHazard'] !== true))
  ) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        rejectionCode: 'RATION_INCOMPLETE',
        herdId: _herdId,
        inventoryLotId: lot.id,
        missingComponents: completeness.missing,
        rationCode: completeness.code,
        outputMultiplier: completeness.outputMultiplier,
        enablingTool: 'manage_livestock',
        enablingAction: 'feed',
        optInArg: 'allowIncompleteRation',
        note: 'ration is missing published components; opt in to accept the output haircut',
      },
    };
  }
  const requestedRationId = stringArg(input, 'rationId');
  const priorLot = herd.feedLot;
  const rationChanged = rationChangedFromPersisted(
    priorLot,
    rationComponents,
    requestedRationId,
  );
  // A ration change is stamped from persisted state, never from a caller's
  // transition-day claim: `transitionDays` is accepted for compatibility but
  // ignored, so sending 7 cannot suppress the acidosis window.
  const abrupt = rationChanged;
  const lotAssay = feedSafetyAssay(lot);
  const assayRisk =
    lotAssay === 'contaminated'
      ? 'moldy'
      : lotAssay === 'suspect'
        ? 'suspect'
        : 'none';
  const callerRisk =
    input['moldRisk'] === 'moldy' || input['moldRisk'] === 'suspect'
      ? input['moldRisk']
      : 'none';
  const moldRisk =
    assayRisk === 'moldy' || callerRisk === 'moldy'
      ? 'moldy'
      : assayRisk === 'suspect' || callerRisk === 'suspect'
        ? 'suspect'
        : 'none';
  const ignoredFeedArgs = [
    ...(input['moldRisk'] !== undefined && input['moldRisk'] !== moldRisk
      ? ['moldRisk']
      : []),
    ...(mixedTmrLot && input['components'] !== undefined ? ['components'] : []),
    ...(input['transitionDays'] !== undefined ? ['transitionDays'] : []),
    ...(input['transition_days'] !== undefined ? ['transition_days'] : []),
  ];
  const hazard = assessFeedHazard({
    speciesId: herd.speciesId,
    productId: lot.productId,
    moldRisk,
    abruptSwitch: abrupt,
  });
  if (
    input['allowHazard'] !== true &&
    (assayRisk === 'moldy' || hazard.code === 'COPPER_TOXICITY')
  ) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        rejectionCode: 'FEED_HAZARD_REFUSED',
        herdId: _herdId,
        inventoryLotId: lot.id,
        hazard: hazard.code,
        hazardNote: hazard.note,
        moldRisk,
        assay: lotAssay,
        enablingTool: 'manage_livestock action=manage_feed_safety',
        enablingAction: 'manage_feed_safety',
      },
    };
  }
  const copperAssessment =
    hazard.code === 'COPPER_TOXICITY' && input['allowHazard'] === true
      ? assessCopperPoisoning({
          speciesId: herd.speciesId,
          productId: lot.productId,
          quantityKg,
          head: herd.head,
        })
      : null;
  const copperDoseKey =
    copperAssessment?.poisoned === true
      ? copperDoseStampKey(lot.id, state.clock.yearIndex, state.clock.day)
      : undefined;
  const copperAlreadyDosed =
    copperDoseKey !== undefined &&
    (herd.copperDoseStamps ?? []).includes(copperDoseKey);
  const dosedCopper =
    copperAssessment !== null &&
    copperAssessment.poisoned &&
    !copperAlreadyDosed
      ? applyCopperPoisoning(
          herd,
          copperAssessment,
          state.clock,
          state.clock.ticks,
          quantityKg,
        )
      : null;
  const copperWriteOffCents =
    dosedCopper !== null
      ? Math.max(0, (herd.valueCents ?? 0) - (dosedCopper.herd.valueCents ?? 0))
      : 0;
  const copperLedger =
    dosedCopper !== null && copperAssessment !== null
      ? postLedgerEntry(
          state.ledger,
          state.clock,
          `Copper toxicity treatment: ${_herdId}`,
          [
            {
              accountId: 'veterinary',
              direction: 'debit',
              amountCents: copperAssessment.vetCostCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: copperAssessment.vetCostCents,
            },
            ...livestockWriteOffEntries(copperWriteOffCents),
          ],
          `COPPER-WRITEOFF:${_herdId}:${state.clock.yearIndex}:${state.clock.day}`,
        )
      : state.ledger;
  const baseHerd = dosedCopper?.herd ?? herd;
  const healthPenalty =
    copperAssessment?.poisoned === true ? 0 : hazard.healthPenalty;
  const requestedPhase = stringArg(input, 'phase');
  const priorPhase = FEED_PHASES.find(
    (candidate) => candidate === priorLot?.phase,
  );
  const phase: FeedPhase | undefined = (
    FEED_PHASES as readonly string[]
  ).includes(requestedPhase)
    ? (requestedPhase as FeedPhase)
    : (priorPhase ??
      // A feedlot pen with no declared phase persists its placement band so
      // the night check can still detect a stale declaration.
      (herd.speciesId === 'feedlot'
        ? cattlePhaseForHerd(herd.speciesId, herd.daysSinceBirth ?? 0)
        : undefined));
  // Bunk space per head rides the fill: crowded bunks discount intake on
  // the nightly curve (see herdDiscipline), recorded on the feed seam.
  const bunkCmPerHead = numberArg(
    input,
    'bunkCmPerHead',
    numberArg(input, 'bunk_cm_per_head', Number.NaN),
  );
  const bunk =
    Number.isFinite(bunkCmPerHead) && bunkCmPerHead > 0
      ? assessBunkSpace(herd.speciesId, herd.head, bunkCmPerHead)
      : null;
  // Sorting/waste at high grain inclusion: cattle sort the fibre out and
  // tread the fines, so only part of a grain-heavy mix is eaten.
  const grainComponents = rationComponents.filter(
    (component) =>
      component === 'cattle-grain' ||
      component === 'tmr-ration' ||
      component === 'soy-meal',
  ).length;
  const grainInclusionPct =
    rationComponents.length > 0
      ? (grainComponents / rationComponents.length) * 100
      : 0;
  const sortingWaste = sortingWastePct(grainInclusionPct);
  const creditedKg = Math.max(
    0,
    Math.round(quantityKg * (1 - sortingWaste) * 100) / 100,
  );
  const isCattle =
    herd.speciesId === 'dairy_cow' ||
    herd.speciesId === 'beef_cow_calf' ||
    herd.speciesId === 'feedlot';
  const expectedCattlePhase = isCattle
    ? cattlePhaseForHerd(herd.speciesId, herd.daysSinceBirth ?? 0)
    : undefined;
  // Phase is a declaration only: the reserve is credited in full here and the
  // state-derived phase penalty is applied by herdDiscipline at night, so a
  // caller cannot restore gain by choosing a convenient phase label. An
  // omitted phase reads as the placement band for feedlot, never a free pass.
  const phaseGainFactor = isCattle
    ? cattlePhaseGainFactor(
        cattleDeclaredPhase(
          herd.speciesId,
          phase,
          expectedCattlePhase ?? 'finisher',
        ),
        expectedCattlePhase ?? 'finisher',
      )
    : 1;
  const gainCreditedKg = creditedKg;
  // A declared ration debits every named lot, not just the primary one.
  // Each component gets an equal integer-safe share; the primary lot carries
  // the remainder so the total debited quantity stays exactly `quantityKg`.
  const componentLots: {
    readonly index: number;
    readonly lotId: string;
    readonly component: string;
    readonly quantityKg: number;
    readonly valueCents: number;
  }[] = [];
  const debits = new Map<number, number>();
  if (components.length <= 1 || mixedTmrLot) {
    // The mixed lot itself is the only lot debited: its components are
    // already embodied in it.
    debits.set(lotIndex, quantityKg);
  } else {
    const share = Math.floor(quantityKg / components.length);
    let remainder = quantityKg - share * components.length;
    for (const component of components) {
      const amount = share + (remainder > 0 ? 1 : 0);
      if (remainder > 0) remainder -= 1;
      const index =
        component === lot.productId
          ? lotIndex
          : state.inventory.findIndex(
              (candidate) =>
                candidate.productId === component &&
                candidate.unit === 'kg' &&
                candidate.quantity >= amount,
            );
      const componentLot = state.inventory[index];
      if (
        index < 0 ||
        componentLot === undefined ||
        componentLot.quantity + 1e-9 < amount
      ) {
        return {
          state,
          code: 'INSUFFICIENT_INVENTORY',
          data: {
            component,
            quantityKg: amount,
            reason: 'declared ration component has no backed lot',
          },
        };
      }
      if (isLotQuarantined(componentLot)) {
        return {
          state,
          code: 'FEED_HOLD',
          data: {
            inventoryLotId: componentLot.id,
            component,
            reason: 'ration component lot is under feed-safety quarantine',
            enablingTool: 'manage_livestock',
            action: 'manage_feed_safety',
          },
        };
      }
      const componentAssay = feedSafetyAssay(componentLot);
      if (componentAssay === 'contaminated' && input['allowHazard'] !== true) {
        return {
          state,
          code: 'PRECONDITION_FAILED',
          data: {
            rejectionCode: 'FEED_HAZARD_REFUSED',
            herdId: _herdId,
            inventoryLotId: componentLot.id,
            component,
            hazard: 'MYCOTOXIN_RISK',
            moldRisk: 'moldy',
            assay: componentAssay,
            enablingTool: 'manage_livestock action=manage_feed_safety',
            enablingAction: 'manage_feed_safety',
          },
        };
      }
      debits.set(index, (debits.get(index) ?? 0) + amount);
    }
  }
  let rawValueCents = 0;
  const inventory = [...state.inventory];
  for (const [index, amount] of [...debits.entries()].sort(
    (left, right) => left[0] - right[0],
  )) {
    const source = state.inventory[index];
    if (source === undefined) continue;
    const takenCents =
      source.quantity <= amount + 1e-9
        ? source.valueCents
        : Math.round((source.valueCents * amount) / source.quantity);
    rawValueCents += takenCents;
    componentLots.push({
      index,
      lotId: source.id,
      component: source.productId,
      quantityKg: amount,
      valueCents: takenCents,
    });
    inventory[index] = {
      ...source,
      quantity: Math.round((source.quantity - amount) * 100) / 100,
      valueCents: Math.max(0, source.valueCents - takenCents),
    };
  }
  // Seasonal layer supply index: winter ration value is dearer, summer cheaper.
  // The index is realized on the nightly feed expense when the reserve is
  // consumed, so the stored reserve stays at its purchased book value.
  const seasonDay = state.clock.day;
  const layerFeedAdjustment =
    herd.speciesId === 'layer' &&
    isRationProduct(lot.productId) &&
    Number.isSafeInteger(seasonDay) &&
    seasonDay >= 1 &&
    seasonDay <= 365
      ? layerFeedIndex(seasonDay)
      : 1;
  const valueCents = Math.max(
    0,
    Math.round(rawValueCents * hazard.valueFactor),
  );
  const livestock = [...state.livestock];
  // TMR top-dress: feeding a mixed ration lifts dairy yield for 7 days.
  const fedTMR =
    herd.speciesId === 'dairy_cow' && lot.productId === 'tmr-ration';
  const untilDay = state.clock.day + 7;
  const feedReserveKg = (herd.feedReserveKg ?? 0) + gainCreditedKg;
  const feedReserveValueCents = (herd.feedReserveValueCents ?? 0) + valueCents;
  const nowHazardHealth = baseHerd.healthPct ?? 100;
  livestock[index] = {
    ...baseHerd,
    feedReserveKg,
    feedReserveValueCents,
    healthPct: Math.max(0, nowHazardHealth - healthPenalty),
    ...(copperDoseKey !== undefined && dosedCopper !== null
      ? {
          copperDoseStamps: [
            ...(herd.copperDoseStamps ?? []),
            copperDoseKey,
          ].slice(-MAX_COPPER_DOSE_STAMPS),
        }
      : {}),
    productUnits:
      hazard.code === 'MYCOTOXIN_RISK' && herd.speciesId === 'dairy_cow'
        ? 0
        : (herd.productUnits ?? 0),
    ...(hazard.code === 'MYCOTOXIN_RISK' &&
    herd.speciesId === 'dairy_cow' &&
    herd.productUnitsByProductId !== undefined
      ? { productUnitsByProductId: {} }
      : {}),
    feedQuality: {
      qualityScore: feedQualityFromValue(
        feedReserveValueCents / Math.max(1, feedReserveKg),
      ),
      sourceId: lot.id,
      testedYearIndex: state.clock.yearIndex,
      testedDay: state.clock.day,
    },
    feedLot: {
      ...(priorLot ?? {}),
      ...(requestedRationId === '' ? {} : { rationId: requestedRationId }),
      feedLotId: lot.id,
      components: rationComponents,
      ...(lot.productId === 'tmr-ration' &&
      lot.tmrMix?.calibrationDebitPct !== undefined
        ? { rationOutputDebitPct: lot.tmrMix.calibrationDebitPct }
        : {}),
      ...(phase === undefined ? {} : { phase }),
      ...(bunk === null || !Number.isFinite(bunkCmPerHead)
        ? {}
        : { bunkCmPerHead }),
      ...(abrupt
        ? {
            lastRationChangeYearIndex: state.clock.yearIndex,
            lastRationChangeDay: state.clock.day,
          }
        : {}),
    },
    ...(fedTMR
      ? {
          fedTMRUntilDay: untilDay > 365 ? untilDay - 365 : untilDay,
          fedTMRUntilYear:
            untilDay > 365 ? state.clock.yearIndex + 1 : state.clock.yearIndex,
        }
      : {}),
  };
  const next = {
    ...state,
    inventory,
    livestock,
    ledger: copperLedger,
    ...(copperLedger === state.ledger
      ? {}
      : {
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(copperLedger, 'cash'),
          },
        }),
  };
  // Unclean changeover: when the lot just moved onto the herd reads as a
  // material vector from persisted state, stamp both the herd marker and the
  // farm-level episode idempotently so the sale gate's 14-day fresh-marker
  // quarantine block reads confirmed truth.
  const fedHerd = livestock[index];
  // Unreachable from tool input: `index` is the herd lookup index and the
  // entry was just assigned above. This guards a broken local invariant only.
  if (fedHerd === undefined) throw new TypeError('herd index out of range');
  // Feed the hazard probe a per-head dose: `quantityKg` is the whole-herd
  // total, so dividing by head keeps a normal ration from reading as a
  // high-dose hazard just because the herd is large.
  const amountKgPerHead = quantityKg / Math.max(1, herd.head);
  const materialExposure = resolveMaterialVectorExposure({
    herd: fedHerd,
    inventory,
    amountKgPerHead,
  });
  const settled = transferMaterialVectorExposure(next, {
    herdId: _herdId,
    inventory,
    amountKgPerHead,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
  });
  let cared = recordCareTask(settled, _herdId, 'feed');
  if (copperAssessment?.poisoned === true) {
    const caredIndex = cared.livestock.findIndex(
      (candidate) => candidate.id === _herdId,
    );
    const dosedHerd = cared.livestock[caredIndex];
    if (dosedHerd !== undefined) {
      const diagnosed = recordHerdDiagnostic(dosedHerd, {
        kind: 'quarantine',
        value: copperAssessment.severity,
        basis: `copper:${lot.productId}:${quantityKg}kg`,
        sourceId: copperDoseKey ?? 'copper-feed',
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
      });
      const diagnosedLivestock = [...cared.livestock];
      diagnosedLivestock[caredIndex] = diagnosed;
      cared = { ...cared, livestock: diagnosedLivestock };
    }
  }
  const feedHazardCode =
    hazard.code === null
      ? bunk !== null && !bunk.adequate
        ? bunk.code
        : null
      : hazard.code;
  return {
    state: cared,
    code: 'OK',
    data: {
      ...(cared.livestock[index] as object),
      rationComplete: completeness.complete,
      rationCompleteness: completeness.completeness,
      missingComponents: completeness.missing,
      ...(completeness.forbidden !== undefined &&
      completeness.forbidden.length > 0
        ? {
            forbiddenComponents: completeness.forbidden,
            rationCode: completeness.code,
            enablingTool: 'manage_livestock',
            enablingAction: 'minerals',
            rationNote:
              'forbidden feed in ration: use sheep-mineral via manage_livestock action=minerals',
          }
        : {}),
      consumedComponents: componentLots.map(
        ({
          lotId,
          component,
          quantityKg: takenKg,
          valueCents: takenCents,
        }) => ({
          inventoryLotId: lotId,
          productId: component,
          quantityKg: takenKg,
          valueCents: takenCents,
        }),
      ),
      outputMultiplier: completeness.outputMultiplier,
      ...(layerFeedAdjustment === 1
        ? {}
        : { layerFeedIndex: layerFeedAdjustment }),
      ...(isCattle
        ? {
            feedPhase: phase ?? expectedCattlePhase,
            expectedFeedPhase: expectedCattlePhase,
            phaseGainFactor,
            gainCreditedKg,
            ...(bunk === null ? {} : { bunkAdequate: bunk.adequate }),
          }
        : {}),
      feedHazardCode,
      hazard: hazard.code,
      hazardNote: hazard.note,
      ...(copperAssessment?.poisoned === true
        ? {
            copperPoisoning: true,
            copperDoseMgPerHead: copperAssessment.doseMgPerHead,
            copperWithdrawalDays: copperAssessment.withdrawalDays,
            copperWithdrawalTicks: copperAssessment.withdrawalTicks,
            copperVetCostCents:
              dosedCopper === null ? 0 : copperAssessment.vetCostCents,
            copperDeathsHead: dosedCopper?.deathsHead ?? 0,
            copperOutcomeTag: copperAssessment.outcomeTag,
            copperAlreadyDosed,
          }
        : {}),
      moldRisk,
      feedSafetyAssay: lotAssay,
      ...(materialExposure === null
        ? {}
        : {
            materialVectorEpisodeId: materialVectorEpisodeIdFor(
              materialExposure.materialLotId,
              state.clock.yearIndex,
              state.clock.day,
            ),
            materialVectorPathogen: materialExposure.pathogen,
          }),
      ...(ignoredFeedArgs.length === 0 ? {} : { ignoredArgs: ignoredFeedArgs }),
      ...(bunk === null
        ? {}
        : {
            bunkCode: bunk.code,
            bunkNote: bunk.note,
            intakeDiscount: bunk.intakeDiscount,
          }),
      ...(sortingWaste > 0
        ? {
            sortingWastePct: sortingWaste,
            creditedKg,
            sortingNote: `${grainInclusionPct}% grain inclusion: ${sortingWaste * 100}% sorted and wasted`,
          }
        : {}),
    },
  };
}

/**
 * Persisted egg grade from the producing flock's shell quality and housing.
 * Purpose: an egg lot carries the basis for its settlement price so a caller
 * cannot relabel a B egg as premium at sale. Delegates to the shared engine
 * `eggGradeForHerd` so the automated collector stamps the same label.
 */
function eggLotGrade(herd: LivestockHerd, state: FarmState): string {
  return eggGradeForHerd(state, herd);
}

/** Keeps a crew-blocked milking recoverable on the herd seam. */
function queuedMilkingRejection(
  state: FarmState,
  herd: LivestockHerd,
  index: number,
  code: string,
  data: Record<string, unknown>,
): ToolInvocationResult {
  const livestock = [...state.livestock];
  livestock[index] = { ...herd, milkingQueued: true };
  return { state: { ...state, livestock }, code, data };
}

/** Collects a livestock product and settles quality and price. */
function collectLivestock(
  state: FarmState,
  input: Record<string, unknown>,
  herdId: string,
  herd: LivestockHerd,
  index: number,
  context: ToolInvocationContext | undefined,
): ToolInvocationResult {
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
  // A shared product-unit pool let eggs/wool be relabelled as higher-value
  // cull/meat products. Only a species' daily output is collectable here.
  // Raw meat is never collected from a live herd: carcass lots are minted by
  // `process_livestock`, so a raw-meat collect gets a specific enabling-tool
  // rejection instead of a generic INSUFFICIENT_INVENTORY.
  const asRawKg = stringArg(input, 'unit') === 'kg';
  // A kg milk lot is invisible to `sell_product`, which matches the catalogue
  // lb unit, so a non-processor persona would strand the value. Milk is
  // collected in lb (a processor can still convert the lb lot on input).
  if (asRawKg && productId === 'milk') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        herdId,
        productId,
        unit: 'lb',
        reason:
          'milk is collected in the catalogue lb unit; a kg milk lot cannot be settled by sell_product',
      },
    };
  }
  const isRawMeatCollect =
    asRawKg && RAW_MEAT_COLLECT_PRODUCTS[herd.speciesId] === productId;
  if (
    !dailyCollectProducts(herd.speciesId).includes(productId) &&
    !isRawMeatCollect
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        herdId,
        productId,
        reason: 'product is not a daily collectable output of this herd',
        enablingTool: 'process_livestock',
      },
    };
  }
  if (isRawMeatCollect) {
    return {
      state,
      code: 'NO_RAW_MEAT_ON_HAND',
      data: {
        herdId,
        productId,
        unit: 'kg',
        reason:
          'raw meat lots are minted by process_livestock (carcass harvest), not collected from a live herd',
        enablingTool: 'process_livestock',
        enablingArgs: { herdId, headCount: herd.head, product: productId },
      },
    };
  }
  // Dairy mechanization gate: milking requires a parlor or a serviced
  // robotic milker (canonical gap now blocking instead of unmodeled).
  let parlorMachine: MachineState | undefined;
  let milkingHours = 0;
  let milkingWageHours = 0;
  let milkingWeather: MachineWeatherContext | undefined;
  let parlorCalibrationLapsed = false;
  let parlorLinerHoursBeforeCollect = 0;
  let parlorLinerPenaltyShare = 0;
  let parlorLinerSccUplift = 0;
  let parlorCalibrationMultiplier = 1;
  let boundMilker: string | null = null;
  let milkingOperatorId: string | null = null;
  let workerSeamsAfterMilking = state.workerSeams;
  let milkedCowIds: readonly string[] | undefined;
  let milkRequestedCows: number | undefined;
  const milkingOrdinal = dayOrdinal(state.clock.yearIndex, state.clock.day);
  if (herd.speciesId === 'dairy_cow' && productId === 'milk') {
    const requested = input['animalIds'];
    const explicitIds = Array.isArray(requested)
      ? [
          ...new Set(
            requested.filter(
              (value): value is string => typeof value === 'string',
            ),
          ),
        ]
      : undefined;
    const cleanIds = (herd.individuals ?? [])
      .filter(
        (cow) =>
          !isDeadAnimal(cow) &&
          checkAnimalSaleAllowed(cow, state.clock.ticks).allowed,
      )
      .map((cow) => cow.id);
    milkedCowIds = explicitIds ?? (cleanIds.length > 0 ? cleanIds : undefined);
    // The parlor session only draws the selected cows' share of the herd
    // bucket; an unselected herd milks every head (head count itself is the
    // session size).
    milkRequestedCows =
      milkedCowIds === undefined
        ? Math.max(1, Math.floor(herd.head ?? 1))
        : Math.max(1, milkedCowIds.length);
    const parlor = state.machinery.machines.find(
      (m) =>
        m.equipmentId === 'milking_parlor' &&
        machineDelivered(m, state.clock.yearIndex, state.clock.day),
    );
    const robot = assetForRule(state, 'set_milking', herd.id);
    const hasRobot = robot !== undefined;
    if (parlor === undefined && !hasRobot) {
      // A worn-out robot is the concrete blocker when one is installed: name
      // the service path instead of telling the farm to buy a parlor.
      const wornRobot = (
        state.extendedSystems?.automationAssets?.assets ?? []
      ).some(
        (asset) =>
          AUTOMATION_ASSET_PROFILES[asset.kind]?.ruleKind === 'set_milking' &&
          asset.conditionPct <= 0,
      );
      return {
        state,
        code: 'PREREQUISITE',
        data: {
          prerequisite: 'milking_parlor',
          herdId,
          ...(wornRobot
            ? {
                reason:
                  'robotic milker is worn out; service it to milk without a parlor',
                enablingTool: 'service_automation',
              }
            : { enablingTool: 'buy_machine' }),
        },
      };
    }
    if (parlor === undefined && !powerAvailable(state)) {
      // A serviced robot still needs power; an outage with no usable backup
      // must block collection exactly as it blocks the Night execution.
      return {
        state,
        code: 'PREREQUISITE',
        data: {
          prerequisite: 'robotic_milker_power',
          herdId,
          reason:
            'robotic milker has no power (grid down and backup insufficient)',
          enablingTool: powerRecoveryToolForState(state),
        },
      };
    }
    if (parlor !== undefined) {
      if (parlorLeaseExpired(parlor, state.clock.yearIndex, state.clock.day)) {
        return {
          state,
          code: 'PREREQUISITE',
          data: {
            prerequisite: 'milking_parlor',
            herdId,
            machineId: parlor.machineId,
            reason: 'lease term ended; the parlor was returned',
            enablingTool: 'lease_machine',
          },
        };
      }
      const requestedCows =
        milkRequestedCows ?? Math.max(1, Math.floor(herd.head ?? 1));
      // One collect is one milking session: charge one session's hours for
      // the herd, while the day wage is settled once per herd-day from the
      // persisted paid marker, so an owner-first session does not consume the
      // hired milker's pay while a later session never charges the whole-day
      // hours again.
      milkingHours = milkingSessionHours(herd.head);
      const scheduledMilkings = herd.milkingsPerDay ?? 2;
      milkingWageHours =
        herd.milkingWagePaidOrdinal === milkingOrdinal
          ? 0
          : parlorMilkingHours(herd.head, scheduledMilkings);
      const stalls = parlor.parlorStalls ?? 6;
      if (requestedCows > stalls) {
        return {
          state,
          code: 'PARLOR_OVER_CAPACITY',
          data: {
            herdId,
            machineId: parlor.machineId,
            requestedCows,
            stalls,
            enablingTool: 'manage_livestock action:collect',
          },
        };
      }
      const sameSession =
        parlor.parlorSessionYearIndex === state.clock.yearIndex &&
        parlor.parlorSessionDay === state.clock.day;
      const sessionCows = sameSession ? (parlor.parlorSessionCows ?? 0) : 0;
      if (sessionCows + requestedCows > stalls) {
        return {
          state,
          code: 'PARLOR_BUSY',
          data: {
            herdId,
            machineId: parlor.machineId,
            cowsInSession: sessionCows,
            stalls,
            enablingTool: 'advance_one_day',
          },
        };
      }
      const workers = state.labour?.workers ?? [];
      const employedWorkers = workers.filter((worker) => worker.employed);
      const specialtyIds = employedWorkers
        .filter(
          (worker) =>
            workerSpecialtyFor(state, worker.id) === 'milker' &&
            worker.skill >= WORKER_SPECIALTIES.milker.minSkill,
        )
        .map((worker) => worker.id);
      const readyIds = specialtyIds.filter((id) => {
        const worker = workers.find((candidate) => candidate.id === id);
        return (
          worker !== undefined &&
          workerAvailable(worker, milkingHours) &&
          workerWithinDailyShiftCap(state, worker, milkingHours) &&
          operatorQualifiedForOperation(state, id, 'milking')
        );
      });
      const requestedWorkerId = stringArgAny(input, 'workerId', 'worker_id');
      let chosenWorkerId: string | null = null;
      if (requestedWorkerId.length > 0) {
        if (requestedWorkerId !== 'W-owner') {
          if (!specialtyIds.includes(requestedWorkerId)) {
            return queuedMilkingRejection(
              state,
              herd,
              index,
              'SPECIALTY_REQUIRED',
              {
                herdId,
                workerId: requestedWorkerId,
                requiredSpecialty: 'milker',
                enablingTool: 'manage_workforce action=specialty',
              },
            );
          }
          if (!readyIds.includes(requestedWorkerId)) {
            const chosen = workers.find(
              (worker) => worker.id === requestedWorkerId,
            );
            const dailyCapExceeded =
              chosen !== undefined &&
              !workerWithinDailyShiftCap(state, chosen, milkingHours);
            return queuedMilkingRejection(
              state,
              herd,
              index,
              'WORKER_UNAVAILABLE',
              {
                herdId,
                workerId: requestedWorkerId,
                hours: milkingHours,
                reason: dailyCapExceeded
                  ? 'worker daily shift-hour limit would be exceeded'
                  : 'worker is fatigued, ill, or otherwise unavailable',
                enablingTool: dailyCapExceeded
                  ? 'hire_worker'
                  : chosen !== undefined && chosen.fatigue >= 90
                    ? 'rest_worker'
                    : 'hire_worker',
              },
            );
          }
        }
        chosenWorkerId = requestedWorkerId;
      } else if (employedWorkers.length > 0) {
        // A hired crew is a preference: when no specialist is ready the owner
        // still milks rather than the collection being refused outright.
        chosenWorkerId = readyIds[0] ?? 'W-owner';
      }
      boundMilker =
        chosenWorkerId === null || chosenWorkerId === 'W-owner'
          ? null
          : chosenWorkerId;
      // The owner milked when no hired specialist is bound: publish the owner
      // operator id so settlement uses the owner's fatigue factor and the day
      // hours budget, instead of a flat 1.0 quality factor.
      milkingOperatorId =
        chosenWorkerId === 'W-owner' || chosenWorkerId === null
          ? 'W-owner'
          : boundMilker;
      if (
        parlor.outOfService === true ||
        machineLaidUpForYear(parlor, state.clock.yearIndex) ||
        parlor.condition < GROUNDED_CONDITION
      ) {
        return {
          state,
          code: 'MACHINE_OUT_OF_SERVICE',
          data: {
            herdId,
            machineId: parlor.machineId,
            condition: parlor.condition,
            readyTick: parlor.readyTick,
            enablingTool: 'repair_machine',
          },
        };
      }
      let tMinC = 10;
      let precipMm = 0;
      const collectSeed =
        typeof context?.seed === 'string' ? context.seed : 'farmbench';
      try {
        const dayWeather = weatherForRunDay({
          seed: collectSeed,
          climate: state.climate,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          events: state.events,
          tick: state.clock.ticks,
        });
        tMinC = dayWeather.tMinC;
        precipMm = dayWeather.precipMm;
      } catch {
        tMinC = 10;
        precipMm = 0;
      }
      const freezing = freezingForState(state, collectSeed).freezing;
      parlorCalibrationLapsed = parlorCalibrationOverdue(
        parlor,
        dayOrdinal(state.clock.yearIndex, state.clock.day),
      );
      // Winter and cadence readiness gates: a frozen water line, a summer-diesel
      // cold start on a freezing day, and an over-cadence round are refused
      // before any milk is drawn so a retry never doubles the lot.
      const sessionsToday =
        herd.lastMilkingOrdinal === milkingOrdinal
          ? (herd.milkingsToday ?? 0)
          : 0;
      const readiness = checkParlorMilking({
        machineId: parlor.machineId,
        freezing,
        winterised:
          parlor.winterisedYearIndex === state.clock.yearIndex &&
          parlor.winterisedDay !== undefined,
        winterDiesel: parlor.winterDiesel === true,
        sessionsToday,
        milkingsPerDay: scheduledMilkings,
      });
      if (readiness !== undefined) {
        const { code, data } = readiness;
        if (code === 'COLD_START_REFUSED') {
          const stalled = {
            ...parlor,
            coldStartFailedYearIndex: state.clock.yearIndex,
            coldStartFailedDay: state.clock.day,
          };
          return {
            state: {
              ...state,
              machinery: {
                machines: state.machinery.machines.map((machine) =>
                  machine.machineId === stalled.machineId ? stalled : machine,
                ),
              },
            },
            code,
            data: { herdId, ...data },
          };
        }
        return { state, code, data: { herdId, ...data } };
      }
      // The parlor yard is a bare concrete approach: a wet day saturates it so
      // the published mud multiplier (×2.5) is reachable, while a dry day keeps
      // the 1× baseline. `precipMm` is the run-weather reading, never a caller value.
      const yardWaterFraction = Math.max(
        0,
        Math.min(1, precipMm / PARLOR_YARD_SATURATION_MM),
      );
      milkingWeather = {
        temperatureC: tMinC,
        freezing,
        trafficOverride: input['force'] === true,
        ...(yardWaterFraction > 0 ? { waterFraction: yardWaterFraction } : {}),
      };
      parlorLinerHoursBeforeCollect = parlor.linerHours ?? 0;
      parlorMachine = {
        ...parlor,
        // One collect is one milking round; the session releases after the
        // round so a large herd can return later the same day (NEW-01). The
        // PARLOR_BUSY gate stays armed for a persisted, unfinished session.
        parlorSessionCows: 0,
        parlorSessionYearIndex: state.clock.yearIndex,
        parlorSessionDay: state.clock.day,
        parlorOperatorHoursToday:
          (sameSession ? (parlor.parlorOperatorHoursToday ?? 0) : 0) +
          milkingHours,
      };
    }
    // A bound bulk tank is the herd's cooler and its 2,000 L volume gate.
    // Herds with no binding keep the legacy path; a broken, undelivered,
    // grounded or missing bound tank fails closed before any milk is minted.
    if (herd.tankMachineId !== undefined) {
      const tank = state.machinery.machines.find(
        (candidate) => candidate.machineId === herd.tankMachineId,
      );
      if (!bulkTankServiceable(tank, state.clock.yearIndex, state.clock.day)) {
        return {
          state,
          code: 'COOLER_UNAVAILABLE',
          data: {
            herdId,
            machineId: herd.tankMachineId,
            enablingTool: 'repair_machine',
          },
        };
      }
    }
  }
  // Milk holds and a positive antibiotic screen are checked before inventory:
  // a held or rejected batch must never be silently consumed by a later draw.
  if (herd.speciesId === 'dairy_cow' && productId === 'milk') {
    const hold = milkHoldStatus(herd, state.clock.ticks);
    if (hold.active) {
      return {
        state,
        code: 'MILK_HOLD',
        data: {
          herdId,
          productId,
          pathogen: herd.disease?.pathogen ?? 'high_path_ai',
          milkHoldUntilTick: hold.untilTick,
          remainingTicks: hold.remainingTicks,
          enablingTool: 'manage_livestock action:standstill_status',
        },
      };
    }
    if (herd.antibioticScreenPositive === true) {
      return {
        state,
        code: 'ANTIBIOTIC_SCREEN_POSITIVE',
        data: {
          herdId,
          productId,
          reason: 'positive antibiotic screen: milk rejected, no saleable lot',
          enablingTool: 'manage_livestock action:milk_screen',
        },
      };
    }
  }
  const draw = resolveProductUnitDraw(herd, productId);
  let stockUnits = draw.stockUnits;
  if (
    productId === 'milk' &&
    herd.speciesId === 'dairy_cow' &&
    milkRequestedCows !== undefined
  ) {
    // A session of N cows draws only N/head of the accrued herd bucket; a
    // small animalIds subset can never drain the other cows' milk.
    const head = Math.max(1, Math.floor(herd.head ?? 1));
    if (milkRequestedCows < head) {
      stockUnits = Math.round((stockUnits * milkRequestedCows) / head);
    }
  }
  if (productId === 'eggs') {
    stockUnits = collectableFloorEggUnits(herd, stockUnits);
  }
  if (stockUnits <= 0) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: { herdId, productId },
    };
  }
  if (productId === 'eggs') {
    // The `perform_species_chore collect_eggs` path already refuses an active
    // withdrawal; `collect` must honour the same withdrawal truth for eggs so
    // both collection seams agree before the lot is booked.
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
          productId,
          withdrawalTicksRemaining: eligibility.withdrawalTicksRemaining,
          blockingTreatmentId: eligibility.blockingTreatmentId,
          ...(eligibility.withdrawalTicksRemaining > 0
            ? {
                withdrawalCause: withdrawalCauseView(
                  herd,
                  eligibility.withdrawalTicksRemaining,
                  eligibility.blockingTreatmentId,
                ),
              }
            : {}),
        },
      };
    }
  }
  let bulkTankMachine: MachineState | undefined;
  if (herd.speciesId === 'dairy_cow' && productId === 'milk') {
    const boundTank =
      herd.tankMachineId === undefined
        ? undefined
        : state.machinery.machines.find(
            (candidate) => candidate.machineId === herd.tankMachineId,
          );
    const tank =
      boundTank ??
      state.machinery.machines.find(
        (candidate) =>
          candidate.equipmentId === 'bulk_tank' &&
          machineDelivered(candidate, state.clock.yearIndex, state.clock.day),
      );
    if (tank !== undefined && tank.milkCapacityL !== undefined) {
      // Occupancy is derived from unsold milk (inventory plus herd buckets)
      // in litres, so a sale frees space and the comparison is not pounds
      // against litres.
      const usedL = bulkTankOccupancyLitres({
        lots: state.inventory,
        herds: state.livestock,
      });
      // Occupancy is derived from unsold milk lots plus herd buckets, so the
      // incoming draw is already inside `usedL`; compare the whole load with
      // the tank capacity and echo the draw volume for a TANK_FULL recovery.
      const requiredL = Math.round(milkUnitsToLitres(stockUnits) * 100) / 100;
      if (usedL > tank.milkCapacityL) {
        return {
          state,
          code: 'TANK_FULL',
          data: {
            herdId,
            machineId: tank.machineId,
            usedL,
            capacityL: tank.milkCapacityL,
            requiredL,
            enablingTool: 'sell_product',
            enablingArgs: { productId: 'milk' },
          },
        };
      }
      bulkTankMachine = { ...tank, milkUsedL: usedL };
    }
  }
  const unitsPerPriceUnit =
    product.id === 'eggs' && product.base_price.unit === 'dozen' ? 12 : 1;
  const inventoryUnit =
    unitsPerPriceUnit === 12 ? 'egg' : product.base_price.unit;
  // `unit: 'kg'` books the collect as a processing-ready raw lot: the catalog
  // quotes these products in lb, so the quantity is converted at the published
  // LB_PER_KG rate while the settled value is kept unchanged (ledger-neutral).
  // The product id is normalized to the exact id the processing gate requires.
  const rawInput = asRawKg ? rawInputProductId(productId) : undefined;
  if (asRawKg && (rawInput === undefined || product.base_price.unit !== 'lb')) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        herdId,
        productId,
        reason: 'product cannot be booked as a kg processing input',
      },
    };
  }
  // Milk quality: withdrawal-active or high-SCC milk is dumped, not stored.
  // Below the dump threshold the bulk tank settles on fat/protein component
  // values and an SCC discount (provisional provisional grid).
  let sccApplied: number | undefined;
  let observedTankTempC: number | undefined;
  let milkDumpShare = 0;
  let milkTankTempC = 3;
  let saleableMilkUnits = stockUnits;
  let milkPricing:
    | {
        readonly fatPct: number;
        readonly proteinPct: number;
        readonly componentMultiplier: number;
        readonly sccDiscount: number;
        readonly netMultiplier: number;
        readonly rejected: boolean;
      }
    | undefined;
  if (herd.speciesId === 'dairy_cow' && productId === 'milk') {
    // Holds/screens were gated before the inventory draw above. The persisted
    // screen is forwarded to the single pricing authority below; a caller
    // argument is never read, so it cannot clear a recorded positive hold.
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
          ...(eligibility.withdrawalTicksRemaining > 0
            ? {
                withdrawalCause: withdrawalCauseView(
                  herd,
                  eligibility.withdrawalTicksRemaining,
                  eligibility.blockingTreatmentId,
                ),
              }
            : {}),
        },
      };
    }
    // Per-cow withdrawal: treated cows' milk is dumped per head; a batch
    // with mixed withdrawal is blocked until clean cows are selected.
    {
      const animalIds = input['animalIds'];
      const rawIds = Array.isArray(animalIds)
        ? animalIds.filter((v): v is string => typeof v === 'string')
        : undefined;
      const gate = saleGateForHerd(
        herd,
        herd.treatments ?? [],
        state.clock.ticks,
        rawIds,
      );
      if (!gate.allowed) {
        return { state, code: gate.code, data: { herdId, ...gate } };
      }
    }
    const linerWear = parlorLinerWear(parlorLinerHoursBeforeCollect);
    const calibrationConsequence = applyParlorCalibrationConsequence({
      overdue: parlorCalibrationLapsed,
      scc: herd.scc ?? 100,
    });
    parlorLinerPenaltyShare = linerWear.penaltyShare;
    parlorLinerSccUplift = linerWear.sccUplift;
    parlorCalibrationMultiplier = calibrationConsequence.multiplier;
    sccApplied = calibrationConsequence.scc + linerWear.sccUplift;
    // Unified milking gate: one milkAndBlock call owns the block reasons
    // (WITHDRAWAL / SCC / TEMPERATURE at identical thresholds), so collect
    // and sell agree. Only the persisted bulk tank state gates the lot; a
    // caller thermometer reading is reported but cannot change the outcome.
    // The commingled tank is shared, so collect reads the same unclamped
    // hottest-tank authority as the sale gate, not just this herd's row.
    const tankTempC = bulkTankObservation(
      state.livestock.filter(
        (candidate) => candidate.speciesId === 'dairy_cow',
      ),
    ).tankTempC;
    milkTankTempC = tankTempC;
    milkDumpShare =
      herd.speciesId === 'dairy_cow' && productId === 'milk'
        ? tankDumpShare(tankTempC)
        : 0;
    // A graded partial dump (4-9 C) is settled once at sale; collecting must
    // not shrink the stored lot as well or the same haircut is applied twice.
    // Only a full dump refuses the lot here.
    saleableMilkUnits = milkDumpShare >= 1 ? 0 : stockUnits;
    observedTankTempC =
      input['tankTempC'] === undefined
        ? undefined
        : numberArg(input, 'tankTempC', tankTempC);
    const block = milkAndBlock(
      {
        id: herd.id,
        daysInMilk: herd.lactationDay ?? 0,
        peakYieldKg: calibratedPeakYieldKg(),
        somaticCellCount: sccApplied,
        mastitisCases: herd.mastitis ?? 0,
      },
      {
        withdrawalActive: !eligibility.allowed,
        // A 4-9 C tank settles as a graded partial dump below; only a full
        // dump is a hard refusal.
        tankTempC:
          milkDumpShare >= 1 ? TANK_TEMP_FULL_DUMP_C : TANK_TEMP_SAFE_MAX_C,
        sccLimit: MILK_SCC_THRESHOLDS.limit,
      },
    );
    if (block.saleBlocked || saleableMilkUnits <= 0) {
      const livestock = [...state.livestock];
      livestock[index] = {
        ...herd,
        ...decrementProductUnits(
          herd,
          productId,
          draw.bucketBefore,
          stockUnits,
        ),
      };
      let ledger = state.ledger;
      if (
        block.blockReason === 'TEMPERATURE' ||
        (milkDumpShare >= 1 && saleableMilkUnits <= 0)
      ) {
        const lossCents = dumpedMilkLossCents({
          productUnits: stockUnits,
          ...(herd.milkFatPct === undefined ? {} : { fatPct: herd.milkFatPct }),
          ...(herd.milkProteinPct === undefined
            ? {}
            : { proteinPct: herd.milkProteinPct }),
          ...(sccApplied === undefined ? {} : { scc: sccApplied }),
          ...(herd.antibioticScreenPositive === undefined
            ? {}
            : { antibioticScreenPositive: herd.antibioticScreenPositive }),
        });
        if (lossCents > 0) {
          ledger = postLedgerEntry(
            ledger,
            state.clock,
            `Dumped bulk milk loss at collect: ${herd.id}`,
            [
              {
                accountId: 'losses',
                direction: 'debit',
                amountCents: lossCents,
              },
              {
                accountId: 'livestock_sales',
                direction: 'credit',
                amountCents: lossCents,
              },
            ],
          );
        }
      }
      const blockedState = recordMilkingSession(
        { ...state, ledger, livestock },
        boundMilker ?? '',
        0,
        true,
      );
      return {
        state: blockedState,
        code:
          block.blockReason === 'WITHDRAWAL'
            ? 'WITHDRAWAL_BLOCKED'
            : block.blockReason === 'SCC'
              ? 'SCC_DUMPED'
              : 'COOLER_FAILURE',
        data: {
          herdId,
          productId,
          blockReason: block.blockReason,
          dumpedUnits: stockUnits,
          ...(milkDumpShare > 0 ? { tankDumpShare: milkDumpShare } : {}),
          ...(block.blockReason === 'SCC'
            ? {
                scc: sccApplied,
                reason: `SCC above ${MILK_SCC_THRESHOLDS.limit}: milk dumped, treat mastitis`,
              }
            : {}),
          ...(block.blockReason === 'WITHDRAWAL'
            ? {
                withdrawalTicksRemaining: eligibility.withdrawalTicksRemaining,
                blockingTreatmentId: eligibility.blockingTreatmentId,
                ...(eligibility.withdrawalTicksRemaining > 0
                  ? {
                      withdrawalCause: withdrawalCauseView(
                        herd,
                        eligibility.withdrawalTicksRemaining,
                        eligibility.blockingTreatmentId,
                      ),
                    }
                  : {}),
              }
            : {}),
        },
      };
    }
    const rationMultiplier = persistedRationOutputMultiplier(
      herd.speciesId,
      herd.feedLot,
      herd.daysSinceBirth,
    );
    const components = deriveMilkComponents({
      daysInMilk: herd.lactationDay ?? 0,
      scc: sccApplied,
      mastitisCases: herd.mastitis ?? 0,
      ...(rationMultiplier === undefined
        ? {}
        : { rationOutputMultiplier: rationMultiplier }),
      ...(tmrTopDressActive(herd, state.clock)
        ? { tmrTopDressActive: true }
        : {}),
    });
    milkPricing = milkComponentPricing({
      ...components,
      scc: sccApplied,
      antibioticScreenPositive: herd.antibioticScreenPositive === true,
      skillFactor: workerSkillFactor(state, milkingOperatorId, 'milking'),
    });
    const parlorMultiplier =
      calibrationConsequence.multiplier * (1 - linerWear.penaltyShare);
    if (parlorMultiplier < 1 && !milkPricing.rejected) {
      const bounded =
        Math.round(Math.max(0, parlorMultiplier) * 10_000) / 10_000;
      milkPricing = {
        ...milkPricing,
        componentMultiplier: milkPricing.componentMultiplier * bounded,
        netMultiplier: milkPricing.netMultiplier * bounded,
      };
    }
    // Persisted dairy spill/fire damage docks the minted milk lot once, using
    // the engine's incident consumption authority. No caller key can clear it.
    const incidentWriteDown = consumeDairyIncidentTick(
      herd.incident?.severityPoints ?? 0,
      herd.incident?.history ?? [],
    ).gradeWriteDownShare;
    if (incidentWriteDown > 0) {
      milkPricing = {
        ...milkPricing,
        netMultiplier: milkPricing.netMultiplier * (1 - incidentWriteDown),
      };
    }
    if (milkPricing.rejected) {
      return {
        state: recordMilkingSession(state, boundMilker ?? '', 0, true),
        code: 'ANTIBIOTIC_SCREEN_POSITIVE',
        data: {
          herdId,
          productId,
          reason: 'positive antibiotic screen: milk rejected, no saleable lot',
          enablingTool: 'manage_livestock action:milk_screen',
        },
      };
    }
  }
  // Component/SCC pricing is applied once, at settlement in sellLivestockProduct.
  // Collect books a ledger-neutral lot at catalog value so the multiplier is
  // never compounded.
  const valueCents =
    herd.speciesId === 'dairy_cow' && productId === 'milk'
      ? milkCollectValueCents(
          product.base_price.amount_cents / unitsPerPriceUnit,
          saleableMilkUnits,
        )
      : Math.max(
          0,
          Math.round(
            (product.base_price.amount_cents * stockUnits) / unitsPerPriceUnit,
          ),
        );
  if (!Number.isSafeInteger(valueCents) || valueCents <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { productId, stockUnits, valueCents },
    };
  }
  const lotId = `LIV-${herd.id}-${state.clock.yearIndex}-${state.clock.day}-${state.clock.phase}-${state.ledger.postings.length + 1}`;
  let ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Collect ${productId}`,
    [
      { accountId: 'inventory', direction: 'debit', amountCents: valueCents },
      {
        accountId: 'livestock_sales',
        direction: 'credit',
        amountCents: valueCents,
      },
    ],
  );
  const discardedMilkUnits =
    herd.speciesId === 'dairy_cow' && productId === 'milk'
      ? Math.max(0, stockUnits - saleableMilkUnits)
      : 0;
  if (discardedMilkUnits > 0) {
    const lossCents = dumpedMilkLossCents({
      productUnits: discardedMilkUnits,
      ...(herd.milkFatPct === undefined ? {} : { fatPct: herd.milkFatPct }),
      ...(herd.milkProteinPct === undefined
        ? {}
        : { proteinPct: herd.milkProteinPct }),
      ...(sccApplied === undefined ? {} : { scc: sccApplied }),
      ...(herd.antibioticScreenPositive === undefined
        ? {}
        : { antibioticScreenPositive: herd.antibioticScreenPositive }),
    });
    if (lossCents > 0) {
      ledger = postLedgerEntry(
        ledger,
        state.clock,
        `Dumped warm bulk milk loss at collect: ${herd.id}`,
        [
          { accountId: 'losses', direction: 'debit', amountCents: lossCents },
          {
            accountId: 'owner_equity',
            direction: 'credit',
            amountCents: lossCents,
          },
        ],
      );
    }
  }
  let milkingWageCents = 0;
  let milkingDayWageSettled = false;
  let workersAfterMilking: readonly WorkerState[] | undefined;
  if (boundMilker !== null && milkingHours > 0) {
    const milker = state.labour?.workers.find(
      (worker) => worker.id === boundMilker,
    );
    if (milker !== undefined) {
      milkingDayWageSettled = milkingWageHours > 0;
      const accruedBefore = milker.payAccruedCents;
      const worked = updateWorkerDay(milker, {
        hoursWorked: milkingHours,
        paidHours: milkingWageHours,
        overtimeAllowed: true,
        overtimeMultiplier: TASK_OVERTIME_MULTIPLIER,
        fatigueGain:
          fatigueGainForHours(milkingHours) +
          PARLOR_FATIGUE_PER_HOUR * milkingHours,
      });
      milkingWageCents = Math.max(0, worked.payAccruedCents - accruedBefore);
      const milkingAbsoluteDay = absoluteRunDay(
        state.clock.yearIndex,
        state.clock.day,
      );
      const hoursRecorded = recordOperatorHoursWorked(
        state,
        milker.id,
        milkingHours,
        milkingAbsoluteDay,
      );
      workerSeamsAfterMilking = recordMilkingHoursWorked(
        hoursRecorded,
        milker.id,
        milkingHours,
        milkingAbsoluteDay,
      ).workerSeams;
      workersAfterMilking = (state.labour?.workers ?? []).map((worker) =>
        worker.id === milker.id ? worked : worker,
      );
    }
  }
  let wornParlor = parlorMachine;
  if (parlorMachine !== undefined && milkingHours > 0) {
    wornParlor = applyMachineWear(parlorMachine, {
      hours: milkingHours,
      wearFactor:
        milkingWeather?.freezing === true ? COLD_WEAR_MULTIPLIER : 0.5,
      ...(milkingWeather === undefined ? {} : { weather: milkingWeather }),
    });
    // Same breakdown authority as the machinery Night pass: overdue-service
    // neglect debt and wet/forced approach traffic risk are layered onto the
    // base hazard instead of a bare `breakdownHazard`. Cold start is a hard
    // gate (COLD_START_REFUSED) above, so it is not re-rolled here.
    const inRegime =
      wornParlor.fuelTankL !== undefined ||
      wornParlor.calibrationDays !== undefined;
    const ledgerDebtPoints =
      (state.upkeep?.items ?? []).length === 0
        ? 0
        : upkeepDebtByCategory(state.upkeep?.items ?? []).machinery;
    const hazard = machineBreakdownProbability(
      breakdownHazard(wornParlor, milkingHours),
      {
        inRegime,
        neglectUplift: inRegime
          ? machineryNeglectUpliftWithLedger(wornParlor, ledgerDebtPoints)
          : 0,
        coldRisk: 0,
        trafficRiskUplift: trafficRiskUplift(milkingWeather),
      },
    );
    const broke = rollBreakdown(
      typeof context?.seed === 'string' ? context.seed : 'farmbench',
      state.clock.day,
      state.clock.phase,
      wornParlor.machineId,
      hazard,
      state.clock.yearIndex,
    );
    if (broke && wornParlor.outOfService !== true) {
      wornParlor = {
        ...wornParlor,
        outOfService: true,
        readyTick: readyTickAfterDays(state.clock.ticks, 2),
      };
    }
    wornParlor = {
      ...wornParlor,
      linerHours:
        Math.round(((wornParlor.linerHours ?? 0) + milkingHours) * 100) / 100,
    };
  }
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    ...decrementProductUnits(herd, productId, draw.bucketBefore, stockUnits),
    ...(productId === 'eggs' ? { ...CLEARED_FLOOR_EGG_STATE } : {}),
    ...(herd.speciesId === 'dairy_cow' && productId === 'milk'
      ? {
          lastMilkDay: state.clock.day,
          lastMilkYear: state.clock.yearIndex,
          missedMilkings: 0,
          milkingQueued: false,
          milkingsToday:
            (herd.lastMilkingOrdinal === milkingOrdinal
              ? (herd.milkingsToday ?? 0)
              : 0) + 1,
          lastMilkingOrdinal: milkingOrdinal,
          ...(milkingDayWageSettled
            ? { milkingWagePaidOrdinal: milkingOrdinal }
            : {}),
          ...(wornParlor === undefined
            ? {}
            : { milkingParlorMachineId: wornParlor.machineId }),
          ...(bulkTankMachine === undefined
            ? {}
            : { bulkTankUsedL: bulkTankMachine.milkUsedL }),
        }
      : {}),
  };
  if (
    herd.speciesId === 'dairy_cow' &&
    productId === 'milk' &&
    herd.individuals !== undefined
  ) {
    const ids = new Set(milkedCowIds ?? []);
    const current = livestock[index];
    if (current !== undefined) {
      // Per-cow milk comes from each cow's own lactation curve and SCC, not a
      // flat average of the herd bucket: a mid-lactation cow yields more than a
      // late-lactation cow, and a high-SCC cow grades lower. Weights are
      // normalized so the cows milked in this round sum to the drawn lot.
      const selected = herd.individuals.filter((cow) => ids.has(cow.id));
      const weights = selected.map((cow) =>
        Math.max(
          0,
          dailyMilkKg(
            {
              id: cow.id,
              daysInMilk: cow.lactationDay ?? herd.lactationDay ?? 0,
              peakYieldKg: calibratedPeakYieldKg(),
              somaticCellCount: cow.scc ?? herd.scc ?? 100,
              mastitisCases: 0,
            },
            herd.milkingsPerDay ?? 2,
          ),
        ),
      );
      const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
      const perCowLb = new Map<string, number>();
      selected.forEach((cow, position) => {
        const share =
          weightTotal > 0
            ? (weights[position] ?? 0) / weightTotal
            : 1 / Math.max(1, selected.length);
        perCowLb.set(cow.id, stockUnits * share);
      });
      const parlorPricingMultiplier =
        Math.round(
          Math.max(
            0,
            parlorCalibrationMultiplier * (1 - parlorLinerPenaltyShare),
          ) * 10_000,
        ) / 10_000;
      livestock[index] = {
        ...current,
        individuals: herd.individuals.map((cow) => {
          if (!ids.has(cow.id)) return cow;
          const cowScc = cow.scc ?? herd.scc ?? 100;
          const cowComponents = deriveMilkComponents({
            daysInMilk: cow.lactationDay ?? herd.lactationDay ?? 0,
            scc: cowScc + parlorLinerSccUplift,
            mastitisCases: herd.mastitis ?? 0,
          });
          const priced = milkComponentPricing({
            fatPct: cowComponents.fatPct,
            proteinPct: cowComponents.proteinPct,
            scc: cowScc + parlorLinerSccUplift,
            skillFactor: workerSkillFactor(state, milkingOperatorId, 'milking'),
          });
          return {
            ...cow,
            milkLbDay: Math.round((perCowLb.get(cow.id) ?? 0) * 100) / 100,
            ...(sccApplied === undefined ? {} : { scc: sccApplied }),
            ...(milkPricing === undefined
              ? {}
              : {
                  milkFatPct:
                    Math.round(priced.fatPct * parlorPricingMultiplier * 100) /
                    100,
                  milkProteinPct:
                    Math.round(
                      priced.proteinPct * parlorPricingMultiplier * 100,
                    ) / 100,
                }),
            saleBlocked: !checkAnimalSaleAllowed(cow, state.clock.ticks)
              .allowed,
            lastMilkedYearIndex: state.clock.yearIndex,
            lastMilkedDay: state.clock.day,
          };
        }),
      };
    }
  }
  const lotQuantity =
    rawInput === undefined
      ? herd.speciesId === 'dairy_cow' && productId === 'milk'
        ? saleableMilkUnits
        : stockUnits
      : Math.max(1, Math.round(stockUnits / LB_PER_KG));
  const lotProductId = rawInput ?? productId;
  const lotUnit = rawInput === undefined ? inventoryUnit : 'kg';
  // Grade and components are settled once here and persisted on the lot, so a
  // later rise in herd SCC cannot upgrade or downgrade this lot at sale and a
  // caller relabel cannot forge a premium grade.
  const settledMilkGrade =
    sccApplied === undefined || milkPricing === undefined
      ? undefined
      : milkGrade({
          fatPct: milkPricing.fatPct,
          proteinPct: milkPricing.proteinPct,
          scc: sccApplied,
        }).grade;
  const collectedState: FarmState = {
    ...state,
    ...(milkingOperatorId === 'W-owner' && milkingHours > 0
      ? {
          extendedSystems: {
            ...(state.extendedSystems ?? {}),
            wellbeing: {
              ...(state.extendedSystems?.wellbeing ?? {
                fatigue: 0,
                sleepDebt: 0,
                stress: 0,
                consecutiveWorkDays: 0,
              }),
              workedHoursToday:
                (state.extendedSystems?.wellbeing?.workedHoursToday ?? 0) +
                milkingHours,
            },
          },
        }
      : {}),
    machinery: {
      machines: state.machinery.machines.map((machine) => {
        if (
          wornParlor !== undefined &&
          machine.machineId === wornParlor.machineId
        ) {
          return wornParlor;
        }
        if (
          bulkTankMachine !== undefined &&
          machine.machineId === bulkTankMachine.machineId
        ) {
          return bulkTankMachine;
        }
        return machine;
      }),
    },
    notices: parlorCalibrationLapsed
      ? [
          ...state.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-PARLOR-CALIBRATION-${state.clock.yearIndex}-${state.clock.day}`,
              state.notices,
            ),
            day: state.clock.day,
            yearIndex: state.clock.yearIndex,
            phase: state.clock.phase,
            code: 'CALIBRATION_STATUS',
            message:
              'Milking parlor calibration overdue: vacuum/liner drift lowers components and raises SCC; use calibrate_equipment kind=milking_parlor',
          },
        ]
      : state.notices,
    ...(workersAfterMilking === undefined || state.labour === undefined
      ? {}
      : { labour: { ...state.labour, workers: workersAfterMilking } }),
    ...(workerSeamsAfterMilking === undefined
      ? {}
      : { workerSeams: workerSeamsAfterMilking }),
    inventory: [
      ...state.inventory,
      {
        id: lotId,
        productId: lotProductId,
        quantity: lotQuantity,
        unit: lotUnit,
        valueCents,
        ...(productId === 'wool' && herd.speciesId === 'sheep'
          ? {
              grade: woolGradeForHerd(herd, state.clock, {
                moistureTaint: woolMoistureTaintForState(state, herd),
              }),
            }
          : {}),
        ...(productId === 'eggs' && herd.speciesId === 'layer'
          ? {
              grade: floorEggContaminated(herd)
                ? 'contaminated'
                : eggLotGrade(herd, state),
              ...(floorEggContaminated(herd)
                ? {
                    quarantined: true,
                    hazardAssay: 'contaminated' as const,
                    eggContaminationPct: floorEggContaminationShare(herd),
                  }
                : {}),
              storageQuality: {
                storedYearIndex: state.clock.yearIndex,
                storedDay: state.clock.day,
                holdingTempC: FLOOR_EGG_COOP_TEMP_C,
                ...(floorEggContaminated(herd)
                  ? { eggContaminationPct: floorEggContaminationShare(herd) }
                  : {}),
              },
            }
          : {}),
        ...(productId === 'milk' &&
        herd.speciesId === 'dairy_cow' &&
        milkPricing !== undefined &&
        sccApplied !== undefined &&
        settledMilkGrade !== undefined
          ? {
              milkFatPct: milkPricing.fatPct,
              milkProteinPct: milkPricing.proteinPct,
              scc: sccApplied,
              grade: settledMilkGrade,
              componentMultiplier: milkPricing.componentMultiplier,
              sccDiscount: milkPricing.sccDiscount,
              netPriceMultiplier: milkPricing.netMultiplier,
            }
          : {}),
        ...(productId === 'milk' && herd.speciesId === 'dairy_cow'
          ? {
              tankTempC: milkTankTempC,
              collectedOrdinal: milkingOrdinal,
              ...(herd.milkHoldUntilTick === undefined
                ? {}
                : { milkHoldUntilTick: herd.milkHoldUntilTick }),
              ...(herd.antibioticScreenPositive === undefined
                ? {}
                : {
                    antibioticScreenPositive: herd.antibioticScreenPositive,
                  }),
              // A spill or active fire quarantines newly collected milk
              // too, so the paid cleanup must post before it can be sold.
              ...(herd.productSpillSourceId === undefined
                ? {}
                : {
                    quarantined: true,
                    productSpill: {
                      sourceId: herd.productSpillSourceId,
                      severityPoints: Math.max(
                        1,
                        Math.floor(herd.incident?.severityPoints ?? 1),
                      ),
                      herdId: herd.id,
                      quarantinedBefore: false,
                    },
                  }),
              ...(herd.incident?.kind === 'fire' &&
              (herd.incident?.severityPoints ?? 0) > 0
                ? {
                    quarantined: true,
                    fireQuarantinedBy: herd.id,
                  }
                : {}),
            }
          : {}),
        origin: {
          herdId,
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
        },
        sourceHerdId: herdId,
      } as InventoryLotWithOrigin,
    ],
    ledger,
    livestock,
  };
  // Real milking satisfies the milk care duty, so the care ledger and the
  // collected lot can never disagree about whether the herd was milked.
  const milkedState =
    productId === 'milk' && herd.speciesId === 'dairy_cow'
      ? recordCareTask(collectedState, herdId, 'milking', state.clock)
      : collectedState;
  // A pure milker never creates a chore ticket, so the settled grade is
  // folded into the worker seam here to make performance and coaching real.
  const milkingQuality =
    settledMilkGrade === 'premium'
      ? 1
      : settledMilkGrade === 'standard'
        ? 0.85
        : 0.6;
  const scoredState =
    productId === 'milk' &&
    herd.speciesId === 'dairy_cow' &&
    boundMilker !== null
      ? recordMilkingSession(milkedState, boundMilker, milkingQuality)
      : milkedState;
  return {
    state: scoredState,
    code: 'OK',
    data: {
      lotId,
      productId: lotProductId,
      quantity: lotQuantity,
      unit: lotUnit,
      valueCents,
      ...(boundMilker === null ? {} : { workerId: boundMilker }),
      ...(milkingWageCents > 0 ? { milkingWageCents } : {}),
      ...(productId === 'eggs' && herd.speciesId === 'layer'
        ? {
            grade: eggLotGrade(herd, state),
            ...(floorEggContaminated(herd)
              ? {
                  floorEggContaminationPct: Math.max(
                    0,
                    Math.min(100, herd.floorEggContaminationPct ?? 0),
                  ),
                }
              : {}),
          }
        : {}),
      ...(rawInput === undefined
        ? {}
        : { sourceProductId: productId, sourceUnits: stockUnits, rawInput }),
      ...(sccApplied === undefined || milkPricing === undefined
        ? {}
        : {
            scc: sccApplied,
            milkFatPct: milkPricing.fatPct,
            milkProteinPct: milkPricing.proteinPct,
            componentMultiplier: milkPricing.componentMultiplier,
            sccDiscount: milkPricing.sccDiscount,
            netPriceMultiplier: milkPricing.netMultiplier,
            milkGrade: settledMilkGrade,
          }),
      ...(observedTankTempC === undefined
        ? {}
        : {
            observedTankTempC,
            ignoredArgs: ['tankTempC'],
          }),
      ...(milkDumpShare > 0
        ? {
            tankDumpShare: milkDumpShare,
            dumpedUnits: Math.max(0, stockUnits - saleableMilkUnits),
          }
        : {}),
      ...(milkingWeather === undefined
        ? {}
        : {
            approachWeatherWearMultiplier:
              weatherWearMultiplier(milkingWeather),
            ...(milkingWeather.waterFraction === undefined
              ? {}
              : { approachWaterFraction: milkingWeather.waterFraction }),
          }),
      ...(parlorMachine === undefined
        ? {}
        : {
            linerHoursThreshold: PARLOR_LINER_HOURS_LIMIT,
            ...(wornParlor?.linerHours === undefined
              ? {}
              : { linerHours: wornParlor.linerHours }),
          }),
    },
  };
}
/** Fills, tests, or repairs the herd water system. */
function waterLivestock(
  state: FarmState,
  input: Record<string, unknown>,
  herdId: string,
  herd: LivestockHerd,
  index: number,
  context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const quantityL = numberArg(input, 'quantityL', 0);
  const waterAction =
    stringArg(input, 'waterAction') || stringArg(input, 'mode') || 'fill';
  if (
    waterAction !== 'fill' &&
    waterAction !== 'test' &&
    waterAction !== 'treat' &&
    waterAction !== 'thaw' &&
    waterAction !== 'repair'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        waterAction,
        allowed: ['fill', 'test', 'treat', 'thaw', 'repair'],
      },
    };
  }
  const waterSystem = state.structures.find(
    (structure) => structure.id === 'water_system',
  );
  const status =
    waterSystem === undefined
      ? null
      : waterSystemStatus(
          state,
          herd,
          typeof context?.seed === 'string' ? context.seed : 'farmbench',
          state.clock.day,
        );
  if (
    waterSystem === undefined ||
    (status?.failed === true && waterAction !== 'repair')
  ) {
    const assetFailure =
      status !== null &&
      (status.failedPumpAssetIds.length > 0 ||
        status.failedWellAssetIds.length > 0);
    const structureFailed =
      waterSystem !== undefined &&
      status !== null &&
      status.structureServiceFactor <= 0;
    const constructBound =
      waterSystem !== undefined &&
      state.workOrders.some(
        (order) =>
          order.status === 'complete' &&
          order.operation === 'construct' &&
          order.effectData?.kind === 'construct_structure' &&
          order.effectData.structureId === 'water_system' &&
          order.id === waterSystem.lastConstructWorkOrderId,
      );
    // Name the reachable remedy for the persisted failure leg: a broken pump or
    // well is an infrastructure asset; a failed water_system structure is
    // repaired by repair_structure (manage_livestock waterAction=repair also
    // restores it directly).
    const enablingTool = structureFailed
      ? 'repair_structure'
      : assetFailure
        ? 'repair_infrastructure_asset'
        : waterSystem === undefined
          ? 'get_structure_status'
          : 'manage_livestock';
    return {
      state,
      code: 'PREREQUISITE',
      data: {
        prerequisite: 'water_system',
        enablingTool,
        ...(structureFailed
          ? {
              alternativeTool: 'manage_livestock',
              alternativeArgs: { action: 'water', waterAction: 'repair' },
            }
          : {}),
        ...(enablingTool === 'manage_livestock'
          ? { action: 'water', waterAction: 'repair' }
          : {}),
        ...(structureFailed && assetFailure
          ? { secondaryTool: 'repair_infrastructure_asset' }
          : {}),
        ...(constructBound && enablingTool !== 'repair_structure'
          ? { alternativeTool: 'repair_structure' }
          : {}),
        ...(waterSystem === undefined
          ? {
              reason: 'water_system structure is missing',
            }
          : structureFailed
            ? {
                reason:
                  'water_system structure condition is at or below the failure threshold; repair it before watering',
                hint: 'repair_structure with structureId "water_system", or manage_livestock with waterAction: "repair", restores the water system',
              }
            : {
                hint: 'repair the failed pump or well asset; manage_livestock with waterAction: "repair" also restores the water system',
              }),
      },
    };
  }
  if (
    waterAction === 'fill' &&
    stockWaterOutage(state, herd, state.clock.day)
  ) {
    return {
      state,
      code: 'WATER_EMPTY',
      data: {
        herdId,
        enablingTool: stockWaterOutageRemedy(state),
        reason: 'stock water outage: restore drinkable water before filling',
      },
    };
  }
  if (waterAction === 'test') {
    const ignoredTestArgs = [
      'feeCents',
      'tMinC',
      'nitratePpm',
      'salinityPpt',
      'heated',
    ].filter((key) => input[key] !== undefined);
    const feeCents = WATER_TEST_FEE_CENTS;
    if (state.finance.cashCents < feeCents) {
      return {
        state,
        code: 'INSUFFICIENT_FUNDS',
        data: {
          enablingTool: 'borrow_operating_line',
          requiredCents: feeCents,
        },
      };
    }
    const ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      `Water test: ${herd.id}`,
      [
        {
          accountId: 'professional_fees',
          direction: 'debit',
          amountCents: feeCents,
        },
        { accountId: 'cash', direction: 'credit', amountCents: feeCents },
      ],
    );
    // A paid lab test derives nitrate/salinity from the run seed, never from
    // caller-supplied values: a caller cannot buy a SAFE result by declaring
    // clean water. Coordinates are stable per herd/year/phase/day, so a retry
    // cannot re-roll the draw.
    const labSeed =
      typeof context?.seed === 'string' ? context.seed : 'farmbench';
    const labPhase = rngPhaseCoordinate(
      state.clock.yearIndex,
      state.clock.phase,
      'water_test',
      herd.id,
    );
    const nitratePpm =
      Math.round(
        uniform(labSeed, 'water', state.clock.day, labPhase, 0) * 1200,
      ) / 10;
    const salinityPpt =
      Math.round(uniform(labSeed, 'water', state.clock.day, labPhase, 1) * 80) /
      10;
    const heated = stockWaterHeated(state, herd, state.clock.day);
    let tMinC = 10;
    try {
      tMinC = dailyWeather(
        typeof context?.seed === 'string' ? context.seed : 'farmbench',
        state.clock.day,
      ).tMinC;
    } catch {
      tMinC = 10;
    }
    const qualityScore = waterQualityFromTest(nitratePpm, salinityPpt);
    const frozenFraction = waterFreezeFraction(tMinC, heated);
    const livestock = [...state.livestock];
    livestock[index] = {
      ...herd,
      waterQuality: {
        qualityScore,
        frozenFraction,
        nitratePpm,
        salinityPpt,
        heated,
        testedYearIndex: state.clock.yearIndex,
        testedDay: state.clock.day,
      },
    };
    return {
      state: {
        ...state,
        ledger,
        livestock,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      },
      code: 'OK',
      data: {
        herdId,
        waterAction,
        feeCents,
        nitratePpm,
        salinityPpt,
        frozenFraction,
        qualityScore,
        ...(ignoredTestArgs.length === 0
          ? {}
          : { ignoredArgs: [...ignoredTestArgs] }),
        labResult:
          nitratePpm > 50 ||
          salinityPpt > 5 ||
          qualityScore < 0.6 ||
          frozenFraction > 0.5
            ? 'UNSAFE'
            : 'SAFE',
      },
    };
  }
  const ignoredWaterArgs = ['costCents', 'hours'].filter(
    (key) => input[key] !== undefined,
  );
  if (waterAction === 'treat') {
    // Per-head published charge with a minimum service call; a caller price
    // is ignored and echoed so a zero-cost treatment cannot understate cost.
    const costCents = Math.max(
      WATER_TREATMENT_MIN_CENTS,
      WATER_TREATMENT_CENTS_PER_HEAD * herd.head,
    );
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
    const ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      `Water treatment: ${herd.id}`,
      [
        {
          accountId: 'utilities',
          direction: 'debit',
          amountCents: costCents,
        },
        { accountId: 'cash', direction: 'credit', amountCents: costCents },
      ],
    );
    return {
      state: {
        ...state,
        ledger,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      },
      code: 'OK',
      data: {
        herdId,
        waterAction,
        costCents,
        treated: true,
        ...(ignoredWaterArgs.length === 0
          ? {}
          : { ignoredArgs: [...ignoredWaterArgs] }),
      },
    };
  }
  if (waterAction === 'thaw') {
    const hours = WATER_THAW_HOURS;
    const costCents = Math.round(WATER_THAW_CENTS_PER_HOUR * hours);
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
    const ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      `Thaw waterers: ${herd.id}`,
      [
        {
          accountId: 'utilities',
          direction: 'debit',
          amountCents: costCents,
        },
        { accountId: 'cash', direction: 'credit', amountCents: costCents },
      ],
    );
    const priorWater = herd.waterQuality;
    const livestock = [...state.livestock];
    livestock[index] = {
      ...herd,
      // Thaw is a same-day service, not a permanent heater: stamp the clear
      // day the heater authority reads and keep `heated` for installed heaters.
      stockWaterClearDay: state.clock.day,
      ...(priorWater === undefined
        ? {}
        : {
            waterQuality: {
              ...priorWater,
              qualityScore: priorWater.qualityScore ?? 1,
              frozenFraction: 0,
            },
          }),
    };
    return {
      state: {
        ...state,
        ledger,
        livestock,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      },
      code: 'OK',
      data: {
        herdId,
        waterAction,
        hours,
        costCents,
        thawed: true,
        thawedDay: state.clock.day,
        ...(ignoredWaterArgs.length === 0
          ? {}
          : { ignoredArgs: [...ignoredWaterArgs] }),
      },
    };
  }
  if (waterAction === 'repair') {
    const gain = Math.max(0, 100 - waterSystem.condition);
    const basis = assetFullConditionValueCents(waterSystem);
    const costCents = Math.max(
      WATER_REPAIR_CENTS,
      Math.round((basis * gain) / 100),
    );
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
    const ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      `Repair water system: ${herd.id}`,
      [
        {
          accountId: 'repairs',
          direction: 'debit',
          amountCents: costCents,
        },
        { accountId: 'cash', direction: 'credit', amountCents: costCents },
      ],
    );
    return {
      state: {
        ...state,
        ledger,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        structures: state.structures.map((structure) =>
          structure.id === 'water_system'
            ? applyStructureConditionWrite(structure, 100)
            : structure,
        ),
      },
      code: 'OK',
      data: {
        herdId,
        waterAction,
        costCents,
        condition: 100,
        ...(ignoredWaterArgs.length === 0
          ? {}
          : { ignoredArgs: [...ignoredWaterArgs] }),
      },
    };
  }
  if (!Number.isSafeInteger(quantityL) || quantityL <= 0) {
    return { state, code: 'VALIDATION_ERROR', data: { quantityL } };
  }
  const catalogAnimal = context?.catalog?.animals.animals.find(
    (candidate) => candidate.id === herd.speciesId,
  );
  const dailyWaterLPerHead = Math.max(
    0,
    catalogAnimal?.daily_water_l_per_head ??
      DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD,
  );
  const dailyNeedL =
    Math.round(
      herd.head *
        dailyWaterLPerHead *
        (droughtActiveForState(state, state.clock)
          ? LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER
          : 1) *
        100,
    ) / 100;
  const heldWaterL = Math.max(0, herd.waterReserveL ?? 0);
  const reserveCapL = dailyNeedL * MAX_STOCK_WATER_RESERVE_DAYS;
  const maximumFillL = Math.max(0, Math.floor(reserveCapL - heldWaterL + 1e-9));
  if (quantityL > maximumFillL) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'quantityL',
        quantityL,
        maximumFillL,
        heldWaterL,
        dailyNeedL,
        reserveCapDays: MAX_STOCK_WATER_RESERVE_DAYS,
        reason: `water reserve may not exceed ${MAX_STOCK_WATER_RESERVE_DAYS} current-day needs`,
      },
    };
  }
  // Pumping fee: filling the stock-water reserve debits utilities/cash at the
  // published per-litre rate, so water has a recurring operating cost like fuel.
  const pumpingCents = Math.max(
    1,
    Math.round(quantityL * STOCK_WATER_PUMPING_CENTS_PER_L),
  );
  if (state.finance.cashCents < pumpingCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: pumpingCents,
        cashCents: state.finance.cashCents,
      },
    };
  }
  const pumpingLedger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Stock water fill: ${herdId}`,
    [
      {
        accountId: 'utilities',
        direction: 'debit',
        amountCents: pumpingCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: pumpingCents },
    ],
  );
  // Trough/flow sizing: precise sizing is rewarded with full production;
  // one trough for the whole mob discounts drinkability for shy drinkers.
  const troughSpaces = numberArg(
    input,
    'troughSpaces',
    numberArg(input, 'trough_spaces', -1),
  );
  const flowLpm = numberArg(input, 'flowLpm', numberArg(input, 'flow_lpm', -1));
  const sizing =
    troughSpaces >= 0 && flowLpm >= 0
      ? sizeWater(herd.speciesId, herd.head, troughSpaces, flowLpm)
      : null;
  const priorQuality = herd.waterQuality;
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    waterReserveL: (herd.waterReserveL ?? 0) + quantityL,
    ...(sizing === null && priorQuality === undefined
      ? {}
      : {
          waterQuality: {
            qualityScore:
              sizing !== null && !sizing.adequate
                ? Math.min(priorQuality?.qualityScore ?? 1, 0.7)
                : (priorQuality?.qualityScore ?? 1),
            frozenFraction: priorQuality?.frozenFraction ?? 0,
            ...(priorQuality?.nitratePpm === undefined
              ? {}
              : { nitratePpm: priorQuality.nitratePpm }),
            ...(priorQuality?.salinityPpt === undefined
              ? {}
              : { salinityPpt: priorQuality.salinityPpt }),
            ...(priorQuality?.heated === undefined
              ? {}
              : { heated: priorQuality.heated }),
            ...(sizing === null
              ? {}
              : {
                  troughSpaces: Math.floor(troughSpaces),
                  flowLpm,
                }),
            ...(priorQuality?.testedYearIndex === undefined ||
            priorQuality.testedDay === undefined
              ? {
                  testedYearIndex: state.clock.yearIndex,
                  testedDay: state.clock.day,
                }
              : {
                  testedYearIndex: priorQuality.testedYearIndex,
                  testedDay: priorQuality.testedDay,
                }),
          },
        }),
  };
  const next = {
    ...state,
    ledger: pumpingLedger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(pumpingLedger, 'cash'),
    },
    livestock,
  };
  const cared = recordCareTask(next, herdId, 'water');
  return {
    state: cared,
    code: sizing === null || sizing.adequate ? 'OK' : sizing.code,
    data: {
      ...(cared.livestock[index] as object),
      costCents: pumpingCents,
      ...(sizing === null ? {} : { waterSizing: sizing }),
      waterSizingCode: sizing === null || sizing.adequate ? null : sizing.code,
      ...(input['heated'] === undefined ? {} : { ignoredArgs: ['heated'] }),
    },
  };
}

/** Catalog salvage price for a spent hen, when the feed catalog is available. */
function catalogSpentHenPriceCents(
  context: ToolInvocationContext | undefined,
): number | undefined {
  const amount = context?.catalog?.products.products.find(
    (product) => product.id === 'spent-hens',
  )?.base_price.amount_cents;
  return Number.isSafeInteger(amount) && (amount as number) > 0
    ? (amount as number)
    : undefined;
}

function liveSaleListedPriceCentsPerHead(
  state: FarmState,
  herd: LivestockHerd,
  context: ToolInvocationContext | undefined,
  animalIds?: readonly string[],
): number {
  const effectiveWeightKg = effectiveHerdWeightKg(herd);
  const priceInput = {
    speciesId: herd.speciesId,
    ...(effectiveWeightKg === undefined
      ? {}
      : { avgWeightKg: effectiveWeightKg }),
    ...(herd.conditionScore === undefined
      ? {}
      : { conditionScore: herd.conditionScore }),
  };
  const applyGenetics = (baseCentsPerHead: number): number =>
    geneticsAdjustedHeadPriceCents(
      baseCentsPerHead,
      state.genetics?.records ?? [],
      context?.catalog?.genetics,
      herd.speciesId,
    );
  if (animalIds === undefined || animalIds.length === 0) {
    return applyGenetics(defaultCullPriceCentsPerHead(priceInput));
  }

  const individuals = new Map(
    (herd.individuals ?? []).map((animal) => [animal.id, animal]),
  );
  const fallbackWeightKg =
    effectiveWeightKg ?? DEFAULT_CULL_WEIGHT_KG[herd.speciesId];
  let totalWeightKg = 0;
  for (const id of animalIds) {
    const weightKg = individuals.get(id)?.weightKg;
    if (
      typeof weightKg === 'number' &&
      Number.isFinite(weightKg) &&
      weightKg > 0
    ) {
      totalWeightKg += weightKg;
    } else if (
      typeof fallbackWeightKg === 'number' &&
      Number.isFinite(fallbackWeightKg) &&
      fallbackWeightKg > 0
    ) {
      totalWeightKg += fallbackWeightKg;
    } else {
      return applyGenetics(defaultCullPriceCentsPerHead(priceInput));
    }
  }
  return applyGenetics(
    defaultCullPriceCentsPerHead({
      ...priceInput,
      avgWeightKg: totalWeightKg / animalIds.length,
    }),
  );
}

// @lat: [[livestock#Livestock and apiary#Dairy and processing]]
/**
 * Read-only cull quote: class, lateness and price are derived from herd state.
 * Kept separate from the mutation so an agent can quote before committing.
 */
export function cullQuoteForHerd(
  state: FarmState,
  herd: LivestockHerd,
  context?: ToolInvocationContext,
  animalIds?: readonly string[],
): {
  readonly cullClass: string;
  readonly monthsLate: number;
  readonly reason: string;
  readonly priceCentsPerHead: number;
  readonly listedPriceCentsPerHead: number;
  readonly carcassLb?: number;
} {
  return cullQuoteForHerdState(state, herd, {
    ...(animalIds === undefined ? {} : { animalIds }),
    ...(context?.catalog?.genetics === undefined
      ? {}
      : { geneticsCatalog: context.catalog.genetics }),
    ...(catalogSpentHenPriceCents(context) === undefined
      ? {}
      : { spentHenPriceCents: catalogSpentHenPriceCents(context) }),
  });
}

// @lat: [[livestock#Livestock and apiary#Herds#Herd detail and withdrawal chain]]
/**
 * One live-head outlet gate: the authoritative sale gate, the shared lot
 * food-safety hold and the apiary trade hold, in the same order product sales
 * apply them. Every rejection returns before cash or inventory moves.
 */
export function liveHeadSaleGateBlock(
  state: FarmState,
  herd: LivestockHerd,
  animalIds?: readonly string[],
): {
  readonly state: FarmState;
  readonly block: ToolInvocationResult | null;
  readonly lateSaleFeedWaste?: boolean;
  readonly evasionFineCents?: number;
  readonly evasionFinePosted?: boolean;
} {
  const gate = livestockSaleGate(state, {
    herd,
    ordinal: state.clock.yearIndex * 365 + state.clock.day,
    currentTick: state.clock.ticks,
    allowImmatureLiveSale: true,
    ...(animalIds === undefined ? {} : { animalIds }),
  });
  if (!gate.allowed) {
    const deadstock = gate.code === 'DEADSTOCK_NOT_SALEABLE';
    return {
      state: gate.state,
      block: {
        state: gate.state,
        code: deadstock ? DEADSTOCK_REJECTION_CODE : gate.code,
        data: {
          herdId: herd.id,
          reason: gate.reason,
          enablingTool: gate.enablingTool,
          ...(gate.code === 'STANDSTILL_BLOCK'
            ? { daysRemaining: gate.daysRemaining }
            : {}),
          ...(gate.code === 'QUARANTINE_BLOCK'
            ? { pathogen: gate.pathogen }
            : {}),
          withdrawalTicksRemaining: gate.withdrawalTicksRemaining,
          blockingTreatmentId: gate.blockingTreatmentId,
          ...(gate.withdrawalTicksRemaining > 0 &&
          gate.code.includes('WITHDRAWAL')
            ? {
                withdrawalCause: withdrawalCauseView(
                  herd,
                  gate.withdrawalTicksRemaining,
                  gate.blockingTreatmentId,
                ),
              }
            : {}),
          blockedIds: gate.blockedIds,
          ...(deadstock ? { domainCode: 'DEADSTOCK_NOT_SALEABLE' } : {}),
          ...(gate.evasionFinePosted
            ? { evasionFineCents: gate.evasionFineCents }
            : {}),
        },
      },
    };
  }
  const gatedState = gate.state;
  const cullProductId =
    herdCullProductId(herd) ?? CULL_PRODUCT_BY_SPECIES[herd.speciesId];
  const lotHold = lotFoodSafetyBlock(
    gatedState.inventory.filter((lot) => lot.productId === cullProductId),
  );
  if (lotHold !== null) {
    return {
      state: gatedState,
      block: {
        state: gatedState,
        code: lotHold.code,
        data: {
          herdId: herd.id,
          ...lotHold,
          enablingTool: 'manage_livestock action:inspect',
        },
      },
    };
  }
  const honeyBlock = honeyTradeBlocked(gatedState, cullProductId ?? '');
  return {
    state: honeyBlock?.state ?? gatedState,
    block: honeyBlock,
    ...(gate.lateSaleFeedWaste === true ? { lateSaleFeedWaste: true } : {}),
    ...(gate.evasionFinePosted
      ? {
          evasionFineCents: gate.evasionFineCents,
          evasionFinePosted: true,
        }
      : {}),
  };
}

/** Sells cull stock at the engine cull price with transport welfare. */
function sellLivestock(
  initialState: FarmState,
  input: Record<string, unknown>,
  herdId: string,
  herd: LivestockHerd,
  index: number,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  let state = initialState;
  const animalIdsArg = input['animalIds'];
  const rawIds = Array.isArray(animalIdsArg)
    ? animalIdsArg.filter((value): value is string => typeof value === 'string')
    : undefined;
  // Naming specific animals is itself a head selection: a caller that lists
  // ids does not also have to restate the count.
  const head =
    input['head'] === undefined && rawIds !== undefined
      ? rawIds.length
      : numberArg(
          input,
          'head',
          numberArg(input, 'headCount', numberArg(input, 'head_count', 0)),
        );
  // Settlement always uses the engine cull value: caller price marks would
  // let the agent set its own sale revenue, so they are accepted for
  // compatibility but never used (no counterparty/contract path exists).
  const callerPriceCentsPerHead = numberArg(input, 'priceCentsPerHead', -1);
  const callerPriceCentsPerKg = numberArg(input, 'priceCentsPerKg', Number.NaN);
  const ignoredPriceArgs = [
    ...(Number.isSafeInteger(callerPriceCentsPerHead) &&
    callerPriceCentsPerHead >= 0
      ? ['priceCentsPerHead']
      : []),
    ...(Number.isFinite(callerPriceCentsPerKg) && callerPriceCentsPerKg >= 0
      ? ['priceCentsPerKg']
      : []),
  ];
  const listedPriceCentsPerHead = liveSaleListedPriceCentsPerHead(
    state,
    herd,
    context,
    rawIds,
  );
  const priceDefaulted = true;
  // Cull class and lateness are state-derived. A caller may only self-report a
  // MORE discounted class/later date (never an upgrade to prime), so it cannot
  // mint value by asserting a premium class on a cull-ready animal.
  const quoted = cullQuoteForHerd(state, herd, context, rawIds);
  const callerClass = stringArg(input, 'cullClass');
  const callerMonthsLate = numberArg(input, 'monthsLate', 0);
  const rejectedCullArgs: string[] = [];
  let cullClass = quoted.cullClass;
  let monthsLate = quoted.monthsLate;
  if (callerClass !== '') {
    const callerDiscount = CULL_CLASS_DISCOUNT[callerClass];
    const stateDiscount = CULL_CLASS_DISCOUNT[quoted.cullClass] ?? 1;
    if (callerDiscount === undefined || callerDiscount >= stateDiscount) {
      rejectedCullArgs.push('cullClass');
    } else {
      cullClass = callerClass;
    }
  }
  if (
    input['monthsLate'] !== undefined &&
    callerMonthsLate < quoted.monthsLate
  ) {
    rejectedCullArgs.push('monthsLate');
  } else if (callerMonthsLate > 0) {
    monthsLate = Math.max(monthsLate, callerMonthsLate);
  }
  const curve = cullPriceCurve({
    cullClass,
    basePriceCentsPerHead: Math.max(0, listedPriceCentsPerHead),
    monthsLate,
  });
  // One authoritative spent-hen salvage price: the catalog floor always wins
  // over the discounted cull curve so the two live-head outlets agree.
  const catalogFloor =
    cullClass === 'spent_hen' ? (catalogSpentHenPriceCents(context) ?? 0) : 0;
  const settledCullPrice =
    curve.cullClass === 'prime'
      ? listedPriceCentsPerHead
      : Math.max(curve.priceCentsPerHead, catalogFloor);
  const welfareScore = herdWelfare(state, herd).score;
  const welfareMultiplier = welfarePremiumMultiplier(welfareScore);
  const priceCentsPerHead = Math.round(
    procedureAdjustedSaleCents(
      settledCullPrice,
      procedureSaleMultiplier(herd.procedures, state.clock.day),
    ) * welfareMultiplier,
  );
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
  // A blacklisted buyer is refused before the sale can settle on a price.
  const livestockBuyerBlock = buyerStandingBlock(state, 'livestock_buyer');
  if (livestockBuyerBlock !== null) {
    return {
      state,
      code: livestockBuyerBlock.code,
      data: {
        herdId,
        buyer: 'livestock_buyer',
        enablingTool: livestockBuyerBlock.enablingTool,
      },
    };
  }
  // Terms come from the settled buyer standing and the published ring fee
  // schedule. Caller commission/shrink marks are echoed as ignored, never used
  // to write a private revenue number onto a live-head sale.
  const buyerStanding = getBuyerStanding(state, 'livestock_buyer');
  const commissionBps = auctionFeeSchedule({
    head,
    repeatSeller:
      buyerStanding.band === 'trusted' || buyerStanding.band === 'good',
  }).commissionBps;
  const ignoredTermsArgs = ['commissionBps', 'shrinkPct'].filter(
    (key) => input[key] !== undefined,
  );
  // One authoritative live-head gate: sale prerequisites, lot food-safety
  // hold and apiary trade hold. No cash or inventory moves before it clears.
  if (rawIds !== undefined && rawIds.length !== head) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { herdId, head, selectedAnimalCount: rawIds.length },
    };
  }
  const gateResult = liveHeadSaleGateBlock(state, herd, rawIds);
  if (gateResult.block !== null) return gateResult.block;
  state = gateResult.state;
  // The live-head outlet takes the same late-sale dock the processing
  // outlets apply, so a batch held past its market window pays the feed waste
  // on every route rather than only through the processor.
  const lateSaleDock = applyLateSaleDiscountCents(
    priceCentsPerHead,
    gateResult.lateSaleFeedWaste === true,
  );
  const settledPriceCentsPerHead = lateSaleDock.netCents;
  {
    if (rawIds !== undefined) {
      const known = new Set(
        (herd.individuals ?? []).map((animal) => animal.id),
      );
      if (known.size > 0 && rawIds.some((id) => !known.has(id))) {
        return {
          state,
          code: 'ANIMAL_NOT_FOUND',
          data: { herdId, missing: rawIds.filter((id) => !known.has(id)) },
        };
      }
    }
    // Deadstock is a disposal duty, never a sale: reject a scoped dead id
    // before any cash is posted so no phantom revenue can settle.
    const deadIds = (herd.individuals ?? [])
      .filter(
        (animal) =>
          rawIds !== undefined &&
          rawIds.includes(animal.id) &&
          isDeadAnimal(animal),
      )
      .map((animal) => animal.id);
    if (deadIds.length > 0) {
      return {
        state,
        code: DEADSTOCK_REJECTION_CODE,
        data: {
          herdId,
          deadIds,
          domainCode: 'DEADSTOCK_NOT_SALEABLE',
          enablingTool: livestockSaleEnablingTool('DEADSTOCK_NOT_SALEABLE'),
          reason: 'deadstock must be disposed of, not sold',
        },
      };
    }
  }
  const revenueCents = head * settledPriceCentsPerHead;
  if (!Number.isSafeInteger(revenueCents)) {
    return { state, code: 'VALIDATION_ERROR', data: { revenueCents } };
  }
  const transportConditionValue =
    stringArgAny(input, 'transport', 'transportCondition') || 'standard';
  if (
    transportConditionValue !== 'standard' &&
    transportConditionValue !== 'careful' &&
    transportConditionValue !== 'poor'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        transportCondition: transportConditionValue,
        allowed: ['careful', 'standard', 'poor'],
      },
    };
  }
  const requestedTransportHours = numberArg(
    input,
    'transportHours',
    numberArg(input, 'hours', LIVE_SALE_TRANSPORT_HOURS_DEFAULT),
  );
  if (
    !Number.isFinite(requestedTransportHours) ||
    requestedTransportHours < 0
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { transportHours: requestedTransportHours },
    };
  }
  const clampedTransport = clampLiveSaleTransportHours(requestedTransportHours);
  const ignoredTransportArgs = clampedTransport.clamped
    ? [
        ...(input['transportHours'] !== undefined ? ['transportHours'] : []),
        ...(input['hours'] !== undefined ? ['hours'] : []),
      ]
    : [];
  const transport = transportWelfare({
    condition: transportConditionValue,
    hours: clampedTransport.hours,
    head,
    welfareScore,
  });
  const mortalityHead = Math.min(
    transport.mortalityHead,
    Math.max(0, herd.head - head),
  );
  const netHeadRemoved = head + mortalityHead;
  // Shrink is already priced inside `transport.payoutMultiplier`; do not
  // subtract a second caller- or table-derived shrink from the same load.
  const shrinkCents = 0;
  const commissionCents = Math.round((revenueCents * commissionBps) / 10_000);
  const netRevenueBeforeTransport =
    revenueCents - shrinkCents - commissionCents;
  const netRevenueCents = Math.round(
    netRevenueBeforeTransport * transport.payoutMultiplier,
  );
  if (!Number.isSafeInteger(netRevenueCents) || netRevenueCents < 0) {
    return { state, code: 'VALIDATION_ERROR', data: { netRevenueCents } };
  }
  const saleState = transport.violation
    ? recordWelfareViolation(state, herd.id)
    : state;
  const settlementTicketId = cullSettlementTicketId(state, herd);
  // A live-head sale retires the same genetics records as `cull_livestock`,
  // so pedigree retention cannot differ by outlet.
  let saleGenetics = saleState.genetics;
  const salePrefix = `${herdId}-C${saleState.clock.yearIndex}-${saleState.clock.day}-`;
  let saleGeneticsSequence = nextGeneticsRecordSequence(
    saleGenetics,
    salePrefix,
  );
  for (let headIndex = 0; headIndex < head; headIndex += 1) {
    saleGenetics = appendGeneticsRecord(saleGenetics, {
      id: `${salePrefix}${saleGeneticsSequence}`,
      herdId,
      speciesId: herd.speciesId,
      role: 'offspring',
      status: 'culled',
    });
    saleGeneticsSequence += 1;
  }
  const saleStateWithGenetics =
    saleGenetics === undefined
      ? saleState
      : { ...saleState, genetics: saleGenetics };
  const saleRemoval = removeHeadAndValue(herd, head, {
    status: 'sold',
    ...(rawIds === undefined ? {} : { animalIds: rawIds }),
  });
  const premisesId = saleRemoval.herd.premisesId ?? `PREM-${herd.id}`;
  const afterSale = appendHerdMovement(saleRemoval.herd, {
    kind: 'sale',
    head,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    tick: state.clock.ticks,
    ...(stringArg(input, 'counterpartyId') === ''
      ? {}
      : { counterpartyId: stringArg(input, 'counterpartyId') }),
    premisesId,
    note: 'live-animal sale',
    settlementTicketId,
    ...(saleRemoval.removedAnimalIds.length === 0
      ? {}
      : { animalIds: saleRemoval.removedAnimalIds.slice(0, 500) }),
  });
  const mortalityRemoval =
    mortalityHead > 0
      ? removeHeadAndValue(afterSale, mortalityHead, { status: 'dead' })
      : null;
  const valueRemoved =
    saleRemoval.valueRemovedCents + (mortalityRemoval?.valueRemovedCents ?? 0);
  const ledgerEntries = livestockSaleBookValueEntries(
    saleRemoval.valueRemovedCents,
    {
      proceedsCents: netRevenueCents,
      proceedsAccountId: 'cash',
      writeOffCents: mortalityRemoval?.valueRemovedCents ?? 0,
    },
  );
  const ledger =
    ledgerEntries.length === 0
      ? saleStateWithGenetics.ledger
      : postLedgerEntry(
          saleStateWithGenetics.ledger,
          saleStateWithGenetics.clock,
          `Sell ${head} ${herd.speciesId}`,
          ledgerEntries,
          settlementTicketId,
        );
  const afterSaleHerd: FarmState['livestock'][number] = mortalityRemoval
    ? appendHerdMovement(mortalityRemoval.herd, {
        kind: 'death',
        head: mortalityHead,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        premisesId,
        note: 'transport mortality during live-animal sale',
        ...(mortalityRemoval.removedAnimalIds.length === 0
          ? {}
          : { animalIds: mortalityRemoval.removedAnimalIds.slice(0, 500) }),
      })
    : afterSale;
  // A herd that still owns a poultry cycle keeps its zero-head row so the
  // incubator and hatchery batches are not lost; otherwise the fully sold
  // herd leaves the collection and its id is retired (BR-18 parity with
  // `removeHead`). The persisted high-water keeps a later restock on a fresh id.
  const herdRemoved =
    afterSaleHerd.head <= 0 && herd.poultryCycle === undefined;
  const livestock: FarmState['livestock'] = herdRemoved
    ? saleState.livestock.filter((_, position) => position !== index)
    : saleState.livestock.map((candidate, position) =>
        position === index ? afterSaleHerd : candidate,
      );
  const herdSequence = Number(herdId.replace(/^H-/, ''));
  const herdIdHighWater =
    herdRemoved && Number.isSafeInteger(herdSequence)
      ? Math.max(saleState.extendedSystems?.herdIdHighWater ?? 0, herdSequence)
      : undefined;
  const settled = recordSaleReputation(
    {
      ...saleStateWithGenetics,
      ledger,
      finance: {
        ...saleState.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      livestock,
      ...(herdIdHighWater === undefined
        ? {}
        : {
            extendedSystems: {
              ...saleState.extendedSystems,
              herdIdHighWater,
            },
          }),
    },
    'livestock_buyer',
    netRevenueCents,
  );
  return {
    state:
      mortalityHead > 0 ? recordCareTask(settled, herdId, 'dispose') : settled,
    code: 'OK',
    data: {
      herdId,
      head,
      ...(gateResult.evasionFinePosted === true
        ? {
            evasionFineCents: gateResult.evasionFineCents,
            evasionFinePosted: true,
          }
        : {}),
      settlementTicketId,
      priceCentsPerHead: settledPriceCentsPerHead,
      ...(lateSaleDock.discountCents > 0
        ? {
            lateSaleFeedWaste: true,
            lateSaleDiscountCents: lateSaleDock.discountCents,
          }
        : {}),
      ...(priceDefaulted ? { priceSource: 'cull-value-default' } : {}),
      ignoredArgs: [
        ...ignoredPriceArgs,
        ...ignoredTermsArgs,
        ...ignoredTransportArgs,
      ],
      commissionBps,
      ...(rejectedCullArgs.length === 0
        ? {}
        : { rejectedCullArgs: [...rejectedCullArgs] }),
      revenueCents,
      shrinkCents,
      commissionCents,
      netRevenueCents,
      herdValueRemovedCents: valueRemoved,
      cullClass: curve.cullClass,
      cullClassSource: 'state',
      cullMultiplier: curve.multiplier,
      cullNote: curve.note,
      transportCondition: transport.condition,
      transportHours: transport.hours,
      transportScore: transport.transportScore,
      transportShrinkPct: transport.shrinkPct,
      transportMortalityHead: mortalityHead,
      netHeadRemoved,
      welfareScore,
      welfareMultiplier,
      welfareBand: welfareBand(welfareScore),
      welfareMeetsMinimumStandard: welfareScore >= WELFARE_MINIMUM_STANDARD,
      ...(welfareMultiplier < 1
        ? {
            welfareDiscountPct: Math.round((1 - welfareMultiplier) * 1000) / 10,
          }
        : {}),
      welfareDelta: transport.welfareDelta,
      welfareViolation: transport.violation,
    },
  };
}

/**
 * Records a milk antibiotic screen on a dairy herd. Purpose: gives the
 * advertised positive-screen rejection a live writer so collect and sale can
 * gate on persisted truth. Owner: livestock health. Sync: only this action
 * writes `herd.antibioticScreenPositive`; collect/sale never accept the flag
 * from a caller argument.
 */
function milkScreenLivestock(
  state: FarmState,
  input: Record<string, unknown>,
  herdId: string,
  herd: LivestockHerd,
  index: number,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  if (herd.speciesId !== 'dairy_cow') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { herdId, reason: 'milk_screen is dairy-only' },
    };
  }
  const callerResult = input['result'] ?? input['screenResult'];
  if (
    callerResult !== undefined &&
    callerResult !== 'positive' &&
    callerResult !== 'negative'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { herdId, result: callerResult, allowed: ['positive', 'negative'] },
    };
  }
  const persistedPositive = herd.antibioticScreenPositive === true;
  if (persistedPositive && callerResult === 'negative') {
    return {
      state,
      code: 'ANTIBIOTIC_SCREEN_POSITIVE',
      data: {
        herdId,
        antibioticScreenPositive: true,
        reason:
          'a caller negative cannot clear a persisted positive screen; run a new lab screen',
        ignoredArgs: ['result'],
      },
    };
  }
  const seed = context?.seed ?? 'farmbench';
  const draw = uniform(
    seed,
    'livestock',
    state.clock.day,
    rngPhaseCoordinate(
      state.clock.yearIndex,
      state.clock.phase,
      'milk_screen',
      herd.id,
    ),
    0,
  );
  const withdrawal = checkLivestockSaleAllowed(
    herd.id,
    herd.treatments ?? [],
    state.clock.ticks,
  );
  const sccRisk = Math.max(0, Math.min(1, ((herd.scc ?? 100) - 200) / 600));
  const mastitisRisk = Math.max(0, Math.min(1, (herd.mastitis ?? 0) * 0.25));
  const priorRisk = persistedPositive ? 0.5 : 0;
  const positiveProbability = withdrawal.allowed
    ? Math.max(sccRisk, mastitisRisk, priorRisk)
    : 1;
  const antibioticScreenPositive = draw < positiveProbability;
  // A lab screen is a paid service; repeated zero-cost screens could otherwise
  // clear a persisted positive for free at 50% per phase.
  const feeCents = MILK_SCREEN_FEE_CENTS;
  if (state.finance.cashCents < feeCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        herdId,
        requiredCents: feeCents,
        enablingTool: 'borrow_operating_line',
      },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Milk antibiotic screen lab fee: ${herd.id}`,
    [
      { accountId: 'veterinary', direction: 'debit', amountCents: feeCents },
      { accountId: 'cash', direction: 'credit', amountCents: feeCents },
    ],
    `milk-screen-fee:${herd.id}:${state.clock.yearIndex}:${state.clock.day}:${state.clock.phase}`,
  );
  if (ledger === state.ledger) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        herdId,
        reason: 'milk screen already charged in this phase',
      },
    };
  }
  const livestock = [...state.livestock];
  livestock[index] = { ...herd, antibioticScreenPositive };
  const ignoredArgs = ['result', 'screenResult'].filter(
    (key) => input[key] !== undefined,
  );
  return {
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      livestock,
    },
    code: 'OK',
    data: {
      herdId,
      antibioticScreenPositive,
      result: antibioticScreenPositive ? 'positive' : 'negative',
      costCents: feeCents,
      source: withdrawal.allowed ? 'seeded_lab_screen' : 'treatment_withdrawal',
      ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
    },
  };
}

/** Paid manure removal: prices handling via `manureHandlingEconomics` and clears stored kg. */
function removeManureLivestock(
  state: FarmState,
  input: Record<string, unknown>,
  herdId: string,
  herd: LivestockHerd,
  index: number,
): ToolInvocationResult {
  // A species with no manure profile (a guardian dog) has nothing to remove:
  // refuse with a shaped code instead of letting the rate helper throw.
  if (manureProfileIdForSpecies(herd.speciesId) === null) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        herdId,
        speciesId: herd.speciesId,
        reason: 'species has no manure profile',
      },
    };
  }
  const availableKg = Math.max(0, herd.manureKg ?? 0);
  if (availableKg <= 0) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: { herdId, availableKg },
    };
  }
  const rawStorageDays = input['storageDays'] ?? input['storage_days'] ?? 30;
  const storageDays =
    typeof rawStorageDays === 'number' && Number.isFinite(rawStorageDays)
      ? Math.max(1, Math.min(180, Math.floor(rawStorageDays)))
      : 30;
  const rawDistanceKm = input['distanceKm'] ?? input['distance_km'] ?? 2;
  const distanceKm =
    typeof rawDistanceKm === 'number' && Number.isFinite(rawDistanceKm)
      ? Math.max(0, Math.min(50, rawDistanceKm))
      : 2;
  const groundFrozen =
    input['groundFrozen'] ?? input['ground_frozen'] ?? undefined;
  const rawSnow = input['snowCoverCm'] ?? input['snow_cover_cm'];
  const snowCoverCm =
    typeof rawSnow === 'number' && Number.isFinite(rawSnow)
      ? Math.max(0, Math.min(200, rawSnow))
      : undefined;
  const numericOrUndefined = (...keys: string[]): number | undefined => {
    for (const key of keys) {
      const value = input[key];
      if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
        return value;
      }
    }
    return undefined;
  };
  const econ = manureHandlingEconomics({
    speciesId: herd.speciesId,
    head: herd.head,
    housing: herd.housing ?? 'confined',
    storageDays,
    distanceKm,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    ...(typeof groundFrozen === 'boolean' ? { groundFrozen } : {}),
    ...(snowCoverCm === undefined ? {} : { snowCoverCm }),
    ...(numericOrUndefined('distanceToWaterM', 'distance_to_water_m') ===
    undefined
      ? {}
      : {
          distanceToWaterM: numericOrUndefined(
            'distanceToWaterM',
            'distance_to_water_m',
          ) as number,
        }),
    ...(numericOrUndefined('distanceToWellM', 'distance_to_well_m') ===
    undefined
      ? {}
      : {
          distanceToWellM: numericOrUndefined(
            'distanceToWellM',
            'distance_to_well_m',
          ) as number,
        }),
    ...(numericOrUndefined('distanceToHouseM', 'distance_to_house_m') ===
    undefined
      ? {}
      : {
          distanceToHouseM: numericOrUndefined(
            'distanceToHouseM',
            'distance_to_house_m',
          ) as number,
        }),
  });
  if (econ.blocked) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        herdId,
        reason: 'manure handling waits: winter ban, frozen ground or snow',
        warnings: [...econ.warnings],
        enablingTool: 'apply_manure',
      },
    };
  }
  const removedKg = Math.min(
    availableKg,
    Math.max(0, Math.round(econ.manureKg * 100) / 100),
  );
  if (removedKg <= 0) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: { herdId, availableKg },
    };
  }
  const costCents = Math.max(0, Math.round(econ.handlingCostCents));
  if (state.finance.cashCents < costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        herdId,
        requiredCents: costCents,
      },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Remove manure: ${herdId}`,
    [
      {
        accountId: 'contractor_expense',
        direction: 'debit',
        amountCents: costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    manureKg: Math.round((availableKg - removedKg) * 100) / 100,
  };
  const paid: FarmState = {
    ...state,
    livestock,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
  const cared = recordCareTask(paid, herdId, 'clean');
  return {
    state: cared,
    code: 'OK',
    data: {
      herdId,
      removedKg,
      costCents,
      remainingManureKg: Math.max(0, availableKg - removedKg),
      enablingTool: 'apply_manure',
    },
  };
}

/** Bounded paid cleanup/repair for one persisted herd fire/spill incident. */
function cleanIncidentLivestock(
  state: FarmState,
  input: Record<string, unknown>,
  herdId: string,
  herd: LivestockHerd,
  index: number,
): ToolInvocationResult {
  const incident = (
    herd as LivestockHerd & {
      readonly incident?: {
        readonly kind: 'fire' | 'spill';
        readonly severityPoints: number;
        readonly history?: readonly number[];
      };
    }
  ).incident;
  if (incident === undefined || !(incident.severityPoints > 0)) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: { herdId, reason: 'no live fire/spill incident on this herd' },
    };
  }
  if (careTaskClaimedThisTick(herd, 'clean', state.clock)) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: { herdId, reason: 'cleanup already claimed in this phase' },
    };
  }
  const rawPoints = input['points'] ?? incident.severityPoints;
  const points =
    typeof rawPoints === 'number' && Number.isFinite(rawPoints)
      ? Math.max(
          1,
          Math.min(Math.floor(incident.severityPoints), Math.floor(rawPoints)),
        )
      : Math.floor(incident.severityPoints);
  const costCents = herdIncidentCleanupCostCents(points);
  if (state.finance.cashCents < costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        herdId,
        requiredCents: costCents,
      },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Clean ${incident.kind}: ${herdId}`,
    [
      { accountId: 'repairs', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
    `herd-incident-clean:${herdId}:${incident.kind}:${state.clock.yearIndex}:${state.clock.day}:${state.clock.phase}`,
  );
  if (ledger === state.ledger) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: { herdId, reason: 'cleanup charge already posted in this phase' },
    };
  }
  const remaining = Math.round((incident.severityPoints - points) * 100) / 100;
  const tick = applyHerdIncidentTick(remaining, incident.history ?? []);
  const livestock = [...state.livestock];
  livestock[index] =
    tick.residualSeverity <= 0 && remaining <= 0
      ? ((): LivestockHerd => {
          const { incident: _dropped, ...rest } = herd as LivestockHerd & {
            readonly incident?: unknown;
          };
          void _dropped;
          return { ...rest };
        })()
      : {
          ...herd,
          incident: {
            kind: incident.kind,
            severityPoints: tick.residualSeverity,
            history: tick.history,
          },
        };
  const paid: FarmState = {
    ...state,
    livestock,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
  const cared = recordCareTask(paid, herdId, 'clean');
  return {
    state: cared,
    code: 'OK',
    data: {
      herdId,
      kind: incident.kind,
      cleanedPoints: points,
      costCents,
      residualSeverity: tick.residualSeverity,
      enablingTool: 'manage_livestock',
    },
  };
}

/** Paid pen-remediation round: one 3,500c charge per phase, no history erase. */
function remediatePenLivestock(
  state: FarmState,
  _input: Record<string, unknown>,
  herdId: string,
  herd: LivestockHerd,
  _index: number,
): ToolInvocationResult {
  if (careTaskClaimedThisTick(herd, 'clean', state.clock)) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: { herdId, reason: 'pen remediation already claimed in this phase' },
    };
  }
  if (state.finance.cashCents < PEN_REMEDIATION_FEE_CENTS) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        herdId,
        requiredCents: PEN_REMEDIATION_FEE_CENTS,
      },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Pen remediation: ${herdId}`,
    [
      {
        accountId: 'repairs',
        direction: 'debit',
        amountCents: PEN_REMEDIATION_FEE_CENTS,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: PEN_REMEDIATION_FEE_CENTS,
      },
    ],
    `pen-remediation:${herdId}:${state.clock.yearIndex}:${state.clock.day}:${state.clock.phase}`,
  );
  if (ledger === state.ledger) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        herdId,
        reason: 'remediation charge already posted in this phase',
      },
    };
  }
  const paid: FarmState = {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
  return {
    state: applyPenRemediation(paid, herdId, state.clock),
    code: 'OK',
    data: {
      herdId,
      costCents: PEN_REMEDIATION_FEE_CENTS,
      beddingConditionPct: PEN_REMEDIATION_BEDDING_PCT,
      enablingTool: 'manage_livestock',
    },
  };
}

// @lat: [[tool-plumbing#Tool plumbing#Livestock sales and processing]]
/**
 * Buys livestock through the sales handler and settles the persisted dairy
 * state the flat catalog price omits: a caller's lactation claim can never
 * write unpriced lactation onto a new herd, and the premium is one balanced
 * ledger entry booked to the same herd value, so cash and NAV agree.
 */
export function buyLivestock(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const speciesId = canonicalSpeciesId(
    stringArg(input, 'speciesId') || stringArg(input, 'species'),
  );
  if (speciesId !== 'dairy_cow') {
    return buyLivestockFromSales(state, args, context);
  }
  const targetHerd = purchaseTargetHerd(state, 'dairy_cow', input);
  const callerLactating =
    input['lactating'] === undefined ? undefined : input['lactating'] === true;
  const rawCallerDay = numberArg(input, 'lactationDay', Number.NaN);
  const callerLactationDay = Number.isFinite(rawCallerDay)
    ? rawCallerDay
    : undefined;
  // A first dairy herd has no persisted productive state to price, but the
  // caller may still seed a bounded lactation day (advertised on buy_livestock
  // and clamped by `purchaseLactationDay`). The claim then prices the animal
  // through the same `dairyReplacementValuation` seam a restock uses, instead
  // of being a no-op that buys an open heifer.
  const firstHerd = targetHerd === undefined;
  const claimedFirstHerdDay = firstHerd
    ? purchaseLactationDay({
        speciesId,
        ...(callerLactating === undefined
          ? {}
          : { lactating: callerLactating }),
        ...(callerLactationDay === undefined
          ? {}
          : { lactationDay: callerLactationDay }),
      })
    : 0;
  const bought = buyLivestockFromSales(state, input, context);
  if (bought.code !== 'OK') return bought;
  const data = asRecord(bought.data);
  const herdId = typeof data['herdId'] === 'string' ? data['herdId'] : '';
  const head = typeof data['head'] === 'number' ? data['head'] : 0;
  const basePricePerHead = numberArg(data, 'pricePerHead', 0);
  const productiveHerd =
    targetHerd !== undefined && targetHerd.head > 0 ? targetHerd : undefined;
  const priceBasis =
    productiveHerd ??
    (claimedFirstHerdDay > 0
      ? {
          lactationDay: claimedFirstHerdDay,
          scc: 100,
          mastitis: 0,
          healthPct: 100,
        }
      : undefined);
  const policy = dairyReplacementValuation({
    basePriceCentsPerHead: basePricePerHead,
    ...(priceBasis === undefined ? {} : { persisted: priceBasis }),
    ...(callerLactating === undefined ? {} : { callerLactating }),
    ...(callerLactationDay === undefined ? {} : { callerLactationDay }),
  });
  // On a first-herd purchase the caller's lactation claim was applied (not
  // echoed), so it is not reported as ignored.
  const policyIgnored = firstHerd
    ? policy.ignoredArgs.filter(
        (key) => key !== 'lactating' && key !== 'lactationDay',
      )
    : policy.ignoredArgs;
  const priorIgnored = Array.isArray(data['ignoredArgs'])
    ? data['ignoredArgs'].filter(
        (key): key is string => typeof key === 'string',
      )
    : [];
  const ignoredArgs = [...new Set([...priorIgnored, ...policyIgnored])];
  const pricedData = {
    ...data,
    lactationDay: policy.lactationDay,
    ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
  };
  if (policy.premiumCentsPerHead <= 0 || head <= 0) {
    return { ...bought, data: pricedData };
  }
  const premiumCents = policy.premiumCentsPerHead * head;
  if (
    !Number.isSafeInteger(premiumCents) ||
    bought.state.finance.cashCents < premiumCents
  ) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        requiredCents: premiumCents,
        lactationPremiumCents: premiumCents,
        lactationDay: policy.lactationDay,
        cashCents: state.finance.cashCents,
        reason: 'state-derived lactation premium exceeds remaining cash',
        enablingTool: 'sell_product',
      },
    };
  }
  const ledger = postLedgerEntry(
    bought.state.ledger,
    bought.state.clock,
    `Lactation premium: ${head} ${speciesId}`,
    [
      {
        accountId: 'livestock',
        direction: 'debit',
        amountCents: premiumCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: premiumCents },
    ],
  );
  const livestock = bought.state.livestock.map((herd) =>
    herd.id === herdId
      ? { ...herd, valueCents: herd.valueCents + premiumCents }
      : herd,
  );
  return {
    ...bought,
    state: {
      ...bought.state,
      ledger,
      livestock,
      finance: {
        ...bought.state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: {
      ...pricedData,
      pricePerHead: basePricePerHead + policy.premiumCentsPerHead,
      costCents: numberArg(data, 'costCents', 0) + premiumCents,
      totalCostCents: numberArg(data, 'totalCostCents', 0) + premiumCents,
      lactationPremiumPerHeadCents: policy.premiumCentsPerHead,
      lactationPremiumCents: premiumCents,
      lactationValueSource: firstHerd ? 'purchase_claim' : 'persisted',
    },
  };
}

/** Agent-advertised `manage_livestock` action enum, including thermal care. */
export const MANAGE_LIVESTOCK_ACTIONS = [
  'inspect',
  'feed',
  'water',
  'collect',
  'set_milking',
  'dry_off',
  'treat',
  'sell',
  'movement',
  'movement_permit',
  'movement_paperwork',
  'report_disease',
  'reportable_disease',
  'disease_order',
  'standstill',
  'standstill_status',
  'depopulate',
  'depopulation',
  'depopulation_order',
  'minerals',
  'mineral',
  'mineral_supplement',
  'supplement_minerals',
  'set_mineral_deficiencies',
  'set_deficiencies',
  'record_deficiencies',
  'assess_mineral_status',
  'assess_copper_risk',
  'copper_risk',
  'colostrum',
  'give_colostrum',
  'feed_colostrum',
  'wean',
  'wean_calves',
  'lambing_prep',
  'breed',
  'reserves',
  'growth_curve',
  'shelter',
  'microclimate',
  'parturition',
  'footbath',
  'fly_control',
  'fec_test',
  'drench',
  'housing_check',
  'programme_status',
  'shear',
  'famacha_score',
  'scrapie_tag',
  'milk_screen',
  'call_vet',
  'pregnancy_check',
  'assist_birth',
  'processor_queue',
  'genetics',
  'mating_plan',
  'auction',
  'processor_delivery',
  'remove_manure',
  'clean_incident',
  'remediate_pen',
  'pen_cleaning',
  'dehorn',
  'castrate',
  'tag_id',
  'hoof_trim',
  'dental',
  'follow_up',
] as const;

/** Takes the annual sheep wool clip through the shared `shearWool` seam. */
function shearLivestock(
  state: FarmState,
  _input: Record<string, unknown>,
  herdId: string,
  _herd: LivestockHerd,
  _index: number,
  _context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const result = shearWool(state, herdId, state.clock);
  if (!result.ok) {
    return {
      state,
      code: result.code,
      data: {
        herdId,
        ...(result.enablingTool === undefined
          ? {}
          : { enablingTool: result.enablingTool }),
        ...(result.details === undefined ? {} : result.details),
      },
    };
  }
  return {
    state: result.state,
    code: 'OK',
    data: {
      herdId,
      quantityLb: result.quantity,
      ...(result.lotId === undefined ? {} : { lotId: result.lotId }),
      ...(result.grade === undefined ? {} : { grade: result.grade }),
      ...(result.valueCents === undefined
        ? {}
        : { valueCents: result.valueCents }),
      ...(result.costCents === undefined
        ? {}
        : { costCents: result.costCents }),
    },
  };
}

const LIVESTOCK_ACTION_HANDLERS: Readonly<
  Record<string, LivestockActionHandler>
> = {
  feed: feedLivestock,
  collect: collectLivestock,
  milk_screen: milkScreenLivestock,
  water: waterLivestock,
  sell: sellLivestock,
  shear: shearLivestock,
  remove_manure: removeManureLivestock,
  clean_incident: cleanIncidentLivestock,
  remediate_pen: remediatePenLivestock,
};

/** Every action name `manage_livestock` dispatches, including hidden aliases. */
export const ALL_MANAGE_LIVESTOCK_ACTIONS: readonly string[] = [
  ...new Set([
    ...MANAGE_LIVESTOCK_ACTIONS,
    ...Object.keys(LIVESTOCK_ACTION_HANDLERS),
    ...FOLLOWUP_MANAGE_LIVESTOCK_ACTIONS,
    ...HUSBANDRY_MANAGE_LIVESTOCK_ACTIONS,
    ...DEPTH_MANAGE_LIVESTOCK_ACTIONS,
    'trim',
  ]),
].sort();

const KNOWN_MANAGE_LIVESTOCK_ACTIONS: ReadonlySet<string> = new Set(
  ALL_MANAGE_LIVESTOCK_ACTIONS,
);

export { manageBees } from './registry-livestock-bees.ts';
export { getGeneticsStatus } from './registry-livestock-depth.ts';
export {
  breedingSpeciesForHerd,
  HERD_CAPACITY_CAPS,
  sellLivestockProduct,
  speciesForLivestockProduct,
} from './registry-livestock-sales.ts';
