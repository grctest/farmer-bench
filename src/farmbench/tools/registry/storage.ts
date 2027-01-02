/** Defines agent tools for grain storage, drying, and inventory handling. */
import { findCropDefinition } from '../../catalog/crops.ts';
import { errorMessage } from '../../core/errors.ts';
import {
  gateAndPerformBinEntry,
  probeBinAtmosphere,
} from '../../engine/bin-entry.ts';
import { haulBushelWeightLbForCrop } from '../../engine/crop-haul.ts';
import {
  ambientProduceHoldingConditions,
  binOccupancyBu,
  derivedRootCellarClimateForLot,
  germinationAfterHeatDamage,
  grainGradeAfterDryingBatch,
  grainMoistureBandsForCrop,
  grainWeightLbPerBushel,
  isGrainWeightLot,
  potatoHoldingProfile,
  produceHoldingLoss,
  produceHoldingProfileForCrop,
  protectClampLot,
  rootHoldingDays,
} from '../../engine/crop-quality.ts';
import { ORG_OWNER_ID } from '../../engine/delegation.ts';
import {
  AERATION_EXCHANGE_RATE_PER_HOUR,
  AERATION_FAN_COST_CENTS_PER_HOUR,
  aerateGrainLot,
  CO_STORAGE_ISOLATION_COST_CENTS,
  commercialDryingFeeCents,
  commercialScheduleFromFeeBand,
  coStorageIsolationOnceKey,
  cropHeatDamageShare,
  DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
  DRYER_LITRES_PER_GALLON,
  type DryerState,
  type DryingBatchState,
  dryerBatchFeeOnceKey,
  dryerBatchOnceKey,
  dryerFuelCostCents,
  dryGrainLot,
  dryingBatchId,
  dryingBatchQueueOf,
  dryingFuelRateBand,
  dryingHeatDamageApplies,
  effectiveDryingAirTempC,
  estimateDrying,
  heatDamageShare,
  isStagedGrainLot,
  lotIsStagedOutdoor,
  MAX_DRYING_AIR_TEMP_C,
  maxDryingAirTempCForCrop,
  PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR,
  planDryerBatch,
  recordFinishedDryingBatch,
  safeStorageMoisture,
  setDryingAirTempC,
  wetHoldingClockAtHarvest,
} from '../../engine/drying.ts';
import {
  freightCostCents,
  truckLoadsForBushels,
} from '../../engine/elevator.ts';
import {
  FLOWER_HANDLING_CLASS,
  FLOWER_SALE_UNIT,
  isFlowerLot,
} from '../../engine/flower-contract.ts';
import {
  NO_COOLER_RH_PCT,
  NO_COOLER_TEMPERATURE_C,
} from '../../engine/flower-quality.ts';
import { disposeRefusedLot } from '../../engine/food-safety.ts';
import { forageFor } from '../../engine/forage.ts';
import {
  FORAGE_STORAGE,
  FORAGE_STORAGE_CAPACITY_KG,
  type ForageStorageId,
} from '../../engine/forage-constants.ts';
import { fuelDeliveryCostCents } from '../../engine/fuel-pricing.ts';
import {
  applyDryerRuntimeWear,
  cleanStorageStructure,
  DRYER_BUILD_SPEC,
  DRYER_SERVICE_COST_CENTS,
  dryerProvisionalFuelLitresPerBu,
  failedStorageSpoilageFactor,
  flowerCoolerCapacityGate,
  flowerCoolerLoadBunches,
  flowerCoolerStructures,
  flowerCoolingGate,
  serviceDryer,
  setFlowerCoolerSetpoint,
  storageDustStatus,
  structureProvidesService,
} from '../../engine/infrastructure-assets.ts';
import { STRUCTURE_FAILED_CONDITION_PCT } from '../../engine/infrastructure-service.ts';
import { ownerDailyHourCeiling } from '../../engine/labor.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from '../../engine/ledger.ts';
import {
  dryerAuctionSettlement,
  dryerResaleValueCents,
  withDryerDisposed,
} from '../../engine/machinery.ts';
import { haulReservedQuantity } from '../../engine/market-sale-paths.ts';
import { marketCrop } from '../../engine/markets.ts';
import { EGG_SAFE_STORAGE_TEMP_C } from '../../engine/species-husbandry.ts';
import type {
  InventoryLotState,
  InventoryStorageQualityState,
  StructureState,
} from '../../engine/state/storage-state.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  BIN_PREP_COST_CENTS,
  BIN_PREP_EMPTY_FRACTION,
  BIN_PREP_OWNER_HOURS,
  baitStoragePests,
  binMixingDecision,
  binPrepStampMatchesYear,
  clearCoStorageStamps,
  fundRootStore,
  GRAIN_STORE_OWNER_HOURS,
  grainStorageHandlingCostCents,
  isRootWeightUnit,
  nextRootStructureId,
  ROOT_STORE_BUILD_OWNER_HOURS,
  ROOT_STORE_LOAD_OWNER_HOURS,
  rootStorageHandlingCostCents,
  rootCwtToBuEquivalent,
  rootOccupancyCwt,
  rootQuantityCwt,
  rootQuantityFromCwt,
  rootStoreBuildQuoteCents,
  STAGE_COVER_COST_CENTS,
  STAGE_COVER_OWNER_HOURS,
  STAGE_VERMIN_CONTROL_COST_CENTS,
  STAGE_VERMIN_CONTROL_OWNER_HOURS,
  STORAGE_AIR_OVERRIDE_KEYS,
  storageAirForDay,
  storageCapacityAvailable,
  storageOverflowBu,
  storagePestExposure,
  storageQualityAtBinEntry,
  storedQuantityByUnit,
  transferGrainLot,
  withAerationMetadata,
} from '../../engine/storage-logistics.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { resolveBinEntryInput } from './infrastructure.ts';
import { haulDistanceKm, rankHaulDestinations } from './logistics.ts';

/** Provisional single-shift dryer operating window (hours) per dry_batch call. */
const PROVISIONAL_DRYER_AVAILABLE_HOURS = 10;

/**
 * Headroom applied when `store_root_crop` auto-creates a missing cellar.
 * Purpose: a tight-fit store must not force the agent to pay for twice the
 * lot's weight capacity; 10% covers a split lot without a 2x capital surprise.
 * Owner: storage registry. Sync: only the auto-create default; an explicit
 * `build_root_storage` call still chooses any capacity.
 */
const ROOT_STORE_AUTO_CREATE_HEADROOM = 1.1;

/**
 * Conservative storage work-order seam (GB-08). Fill/draw stay synchronous:
 * there is no capacity-bounded queue that could honestly settle a queued
 * `store_grain`/`draw_grain` order, so a capacity block is rejected with the
 * operation name and the enabling tool that removes the block. No work order
 * is minted and state never changes on the rejection.
 */
export const STORAGE_WORK_ORDER_OPERATIONS = {
  store: 'store_grain',
  draw: 'draw_grain',
} as const;

/** Actionable disclosure attached to a capacity-blocked storage operation. */
export function storageCapacityWorkOrderBlock(
  operation: (typeof STORAGE_WORK_ORDER_OPERATIONS)[keyof typeof STORAGE_WORK_ORDER_OPERATIONS],
): {
  readonly operation: string;
  readonly enablingTool: string;
  readonly queued: false;
} {
  return {
    operation,
    enablingTool: 'build_structure',
    queued: false,
  };
}

// @lat: [[crop-operations#Crop operations#Hauling and storage#Storage logistics and market settlement]]
/**
 * The intake-block rule the engine actually enforces, projected as data: bale
 * intake, mowing/raking scheduling and grain bins are capacity-gated. Capacities
 * come from the engine tables, never a second copy.
 */
export function storageIntakeRuleReadout(state: FarmState): {
  readonly baleIntake: {
    readonly blockedWhenFull: true;
    readonly refusalCode: 'STORAGE_FULL';
    readonly enablingTool: 'manage_forage';
    readonly blocksMowing: true;
    readonly blocksRaking: true;
    readonly storage: readonly {
      readonly storageId: ForageStorageId;
      readonly capacityKg: number;
      readonly occupiedKg: number;
      readonly availableKg: number;
      readonly atCapacity: boolean;
    }[];
  };
  readonly mowing: {
    readonly blockedByStorage: boolean;
    readonly basis: string;
  };
  readonly raking: {
    readonly blockedByStorage: boolean;
    readonly basis: string;
  };
  readonly grainStore: {
    readonly blockedWhenFull: true;
    readonly refusalCode: 'UNSAFE_STORAGE';
    readonly enablingTool: 'build_structure';
    readonly bins: readonly {
      readonly structureId: string;
      readonly capacityBu: number;
      readonly occupiedBu: number;
      readonly availableBu: number;
      readonly atCapacity: boolean;
    }[];
  };
} {
  const forageLots = forageFor(state)?.lots ?? [];
  const forageStorage = (Object.keys(FORAGE_STORAGE) as ForageStorageId[]).map(
    (storageId) => {
      const capacityKg = FORAGE_STORAGE_CAPACITY_KG[storageId];
      const occupiedKg = forageLots
        .filter((lot) => lot.storageId === storageId && !lot.depleted)
        .reduce((total, lot) => total + Math.max(0, lot.quantityKg), 0);
      const availableKg = storageCapacityAvailable(occupiedKg, capacityKg);
      return {
        storageId,
        capacityKg,
        occupiedKg,
        availableKg,
        atCapacity: availableKg <= 0,
      };
    },
  );
  const grainBins = state.structures
    .filter((structure) => structure.capacityUnit === 'bu')
    .map((structure) => {
      const occupiedBu = binOccupancyBu(state.inventory, structure.id);
      const availableBu = storageCapacityAvailable(
        occupiedBu,
        structure.capacity,
      );
      return {
        structureId: structure.id,
        capacityBu: structure.capacity,
        occupiedBu,
        availableBu,
        atCapacity: availableBu <= 0,
      };
    });
  return {
    baleIntake: {
      blockedWhenFull: true,
      refusalCode: 'STORAGE_FULL',
      enablingTool: 'manage_forage',
      blocksMowing: true,
      blocksRaking: true,
      storage: forageStorage,
    },
    mowing: {
      blockedByStorage: forageStorage.every((row) => row.atCapacity),
      basis:
        'mow_forage schedule refuses STORAGE_FULL when no store can accept the projected bale quantity',
    },
    raking: {
      blockedByStorage: forageStorage.every((row) => row.atCapacity),
      basis:
        'rake_forage schedule refuses STORAGE_FULL when no store can accept the projected bale quantity',
    },
    grainStore: {
      blockedWhenFull: true,
      refusalCode: 'UNSAFE_STORAGE',
      enablingTool: 'build_structure',
      bins: grainBins,
    },
  };
}

// @lat: [[crops#Crops and soil#Engine-authoritative settlement]]
function potatoStorageHoldingWindow(
  lot: Pick<InventoryLotState, 'id' | 'productId' | 'storageQuality'>,
):
  | {
      readonly lotId: string;
      readonly cropId: string;
      readonly windowDays: number;
    }
  | undefined {
  const cropId = lot.storageQuality?.cropId ?? lot.productId;
  if (cropId !== 'potato') return undefined;
  const profile = potatoHoldingProfile();
  return {
    lotId: lot.id,
    cropId: profile.cropId,
    windowDays: profile.windowDays,
  };
}

// AERATION_FAN_COST_CENTS_PER_HOUR is the engine authority (engine/drying.ts):
// the tool gate and the engine cost posting use the same fan tariff.

/** Paid clamp-protection charge (cents, integer). Posts once per protect_clamp call. */
export const PROTECT_CLAMP_COST_CENTS = 1_200;

/**
 * Paid clamp-protection exit for root lots.
 * Purpose: consumes the pure protectClampLot (+0.1 storability to 0.95 cap,
 * clampCondition protected) with one costed ledger posting and no minting.
 * Idempotent: an already-protected lot returns PRECONDITION_FAILED with no
 * second charge; unprotected clamps otherwise decay monotonically at Night.
 */
function protectClampPaid(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
): ToolInvocationResult {
  const lotId = stringArg(input, 'lotId');
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { lotId, reason: 'inventory lot must exist' },
    };
  }
  const quality = lot.storageQuality;
  if (quality === undefined || quality.storability === undefined) {
    return {
      state,
      code: 'NO_ROOT_QUALITY',
      data: { lotId, reason: 'lot has no curing/storability record' },
    };
  }
  if (!isRootWeightUnit(lot.unit) || quality.handlingClass === 'produce') {
    return {
      state,
      code: 'NON_ROOT_CROP',
      data: {
        lotId,
        cropId: lot.productId,
        reason: 'clamp protection applies to root lots only',
        enablingTool: 'store_root_crop',
      },
    };
  }
  if (lot.storageStructureId === undefined) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        lotId,
        reason: 'only a root lot stored in a structure can be clamp-protected',
        enablingTool: 'store_root_crop',
      },
    };
  }
  if (quality.clampCondition === 'protected') {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        lotId,
        reason: 'clamp already protected',
        enablingTool: 'manage_storage',
      },
    };
  }
  const costCents = Math.max(
    1,
    Math.min(10_000, Math.round(PROTECT_CLAMP_COST_CENTS)),
  );
  if (!Number.isSafeInteger(costCents) || costCents <= 0) {
    return { state, code: 'VALIDATION_ERROR', data: { lotId, costCents } };
  }
  if (state.finance.cashCents < costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        lotId,
        requiredCents: costCents,
      },
    };
  }
  const protectedLot = protectClampLot(lot);
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Protect clamp ${lotId}`,
    [
      { accountId: 'storage', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return {
    state: {
      ...state,
      inventory: state.inventory.map((candidate) =>
        candidate.id === lotId ? protectedLot : candidate,
      ),
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    code: 'OK',
    data: {
      action,
      lotId,
      costCents,
      storability: protectedLot.storageQuality?.storability ?? null,
      clampCondition: 'protected',
      clampProtectionBasis: 'paid',
    },
  };
}

function withoutStagedExposure(lot: InventoryLotState): InventoryLotState {
  if (lot.stagedExposure === undefined) return lot;
  const { stagedExposure: _removed, ...rest } = lot;
  return rest;
}

/** Defensive daily weather read used by the storage/aeration controls. */
function storageWeather(
  state: FarmState,
  seed: string | undefined,
):
  | {
      readonly tMinC: number;
      readonly tMaxC: number;
      readonly relativeHumidityPct: number;
    }
  | undefined {
  try {
    const weather = weatherForRunDay({
      seed: seed ?? 'farmbench',
      climate: state.climate,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    return {
      tMinC: weather.tMinC,
      tMaxC: weather.tMaxC,
      relativeHumidityPct: weather.relativeHumidityPct,
    };
  } catch {
    return undefined;
  }
}

/** Resolved structure plus the state that already carries its funded basis. */
type RootStructureResolution =
  | {
      readonly ok: true;
      readonly structure: StructureState;
      readonly state: FarmState;
      readonly created: boolean;
      readonly costCents: number;
    }
  | {
      readonly ok: false;
      readonly code: 'INSUFFICIENT_CASH' | 'NO_OPERATOR' | 'VALIDATION_ERROR';
      readonly data: Record<string, unknown>;
    };

/** Finds a root-capacity structure with room, or funds one from catalog truth. */
function findOrCreateRootStructure(
  state: FarmState,
  lotId: string,
  lotUnit: string,
  lotCwt: number,
): RootStructureResolution {
  const existing = state.structures.find((candidateStructure) => {
    if (candidateStructure.capacityUnit !== lotUnit) return false;
    if (!structureProvidesService(candidateStructure)) return false;
    if (
      !Number.isFinite(candidateStructure.capacity) ||
      candidateStructure.capacity <= 0
    ) {
      return false;
    }
    return (
      rootOccupancyCwt(state.inventory, candidateStructure.id, lotId) +
        lotCwt <=
      rootQuantityCwt(
        candidateStructure.capacity,
        candidateStructure.capacityUnit,
      )
    );
  });
  if (existing !== undefined) {
    return {
      ok: true,
      structure: existing,
      state,
      created: false,
      costCents: 0,
    };
  }
  const capacityCwt = Math.max(
    1_000,
    Math.ceil(lotCwt * ROOT_STORE_AUTO_CREATE_HEADROOM),
  );
  const capacity = Math.ceil(rootQuantityFromCwt(capacityCwt, lotUnit));
  let costCents: number;
  try {
    costCents = rootStoreBuildQuoteCents(capacity, lotUnit);
  } catch {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      data: {
        lotId,
        field: 'capacity',
        reason: 'root store capacity is out of range',
      },
    };
  }
  if (state.finance.cashCents < costCents) {
    return {
      ok: false,
      code: 'INSUFFICIENT_CASH',
      data: {
        lotId,
        costCents,
        cashCents: state.finance.cashCents,
        enablingTool: 'build_root_storage',
      },
    };
  }
  const wellbeing = state.extendedSystems?.wellbeing;
  const workedHoursToday = wellbeing?.workedHoursToday ?? 0;
  const ownerHourCeiling = ownerDailyHourCeiling();
  if (
    wellbeing !== undefined &&
    workedHoursToday + ROOT_STORE_BUILD_OWNER_HOURS > ownerHourCeiling
  ) {
    return {
      ok: false,
      code: 'OWNER_HOURS_EXCEEDED',
      data: {
        lotId,
        workedHoursToday,
        requestedHours: ROOT_STORE_BUILD_OWNER_HOURS,
        limitHours: ownerHourCeiling,
        maxHoursPerDay: ownerHourCeiling,
        enablingTool: 'advance_one_day',
      },
    };
  }
  const structure: StructureState = {
    id: nextRootStructureId(state.structures),
    name: 'Ventilated root store',
    capacity,
    capacityUnit: lotUnit,
    condition: 100,
    resaleValueCents: costCents,
    costBasisCents: costCents,
    fullResaleValueCents: costCents,
  };
  const staffedState =
    wellbeing === undefined
      ? state
      : {
          ...state,
          extendedSystems: {
            ...state.extendedSystems,
            wellbeing: {
              ...wellbeing,
              workedHoursToday: workedHoursToday + ROOT_STORE_BUILD_OWNER_HOURS,
            },
          },
        };
  const funded = fundRootStore(
    { ...staffedState, structures: [...state.structures, structure] },
    structure,
    costCents,
  );
  return {
    ok: true,
    structure,
    state: funded,
    created: true,
    costCents,
  };
}

/** Provisional dryer fuel use (litres per bushel per moisture point). */
export const PROVISIONAL_DRYER_FUEL_LITRES_PER_BU =
  DRYER_FUEL_GALLONS_PER_BU_PER_POINT * DRYER_LITRES_PER_GALLON;

/**
 * Resolves dryer throughput only from persisted dryer state or the published
 * provisional profile. Caller capacity and fuel keys are never consulted.
 */
function resolveDryer(state: unknown): DryerState {
  const record = asRecord(asRecord(state)['dryer']);
  return {
    capacityBuPerHour:
      typeof record?.['capacityBuPerHour'] === 'number'
        ? record['capacityBuPerHour']
        : PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR,
    fuelLitresPerBu:
      typeof record?.['fuelLitresPerBu'] === 'number'
        ? record['fuelLitresPerBu']
        : PROVISIONAL_DRYER_FUEL_LITRES_PER_BU,
  };
}

/** True when a persisted dryer is serviced and able to run a batch. */
function dryerIsServiced(dryer: FarmState['dryer']): boolean {
  if (dryer === undefined) return true;
  return (
    dryer.outOfService !== true &&
    (dryer.conditionPct === undefined || dryer.conditionPct > 0)
  );
}

/**
 * Dryer state after one batch burns its fuel. Purpose: a metered tank must
 * actually fall when fuel is burned, or `NO_DRYER_FUEL` can never clear from
 * real use. Owner: storage tools; Sync: only a persisted tank is decremented,
 * and it never goes negative.
 */
function withDryerFuelBurned(
  dryer: FarmState['dryer'],
  fuelGallons: number,
): FarmState['dryer'] {
  if (dryer === undefined || dryer.fuelGallonsAvailable === undefined) {
    return dryer;
  }
  const burned = dryer.fuelGallonsAvailable - fuelGallons;
  return { ...dryer, fuelGallonsAvailable: Math.max(0, burned) };
}

/**
 * Whole litres of delivered fuel a cash budget buys. Purpose: the tank is
 * metered in gallons while fuel is sold by the litre, so the purchase is
 * solved against the one delivered-fuel price authority instead of a second
 * exchange rate. Owner: storage tools; Sync: `cost` is monotonic in litres.
 */
function dryerFuelLitresForBudget(budgetCents: number): number {
  let low = 0;
  let high = Math.max(0, Math.floor(budgetCents));
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (fuelDeliveryCostCents(mid) <= budgetCents) low = mid;
    else high = mid - 1;
  }
  return low;
}

/**
 * Pays for the one on-farm grain dryer fixed asset (GD-01). Owner: storage
 * tools; Sync: debits `equipment`/`cash` once, stamps the full-condition
 * resale basis, the calibrated midpoint fuel rate and condition 100, and
 * refuses a second build with `ALREADY_INSTALLED` without another debit.
 */
function buildDryer(state: FarmState, action: string): ToolInvocationResult {
  if (state.dryer !== undefined) {
    return {
      state,
      code: 'ALREADY_INSTALLED',
      data: {
        action,
        dryerId: state.dryer.id,
        reason: 'an on-farm grain dryer is already installed',
      },
    };
  }
  const costCents = DRYER_BUILD_SPEC.costCents;
  if (state.finance.cashCents < costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        action,
        requiredCents: costCents,
        availableCents: state.finance.cashCents,
        enablingTool: 'borrow_operating_line',
      },
    };
  }
  const wellbeing = state.extendedSystems?.wellbeing;
  const workedHoursToday = wellbeing?.workedHoursToday ?? 0;
  const ownerHourCeiling = ownerDailyHourCeiling();
  if (
    wellbeing !== undefined &&
    workedHoursToday + DRYER_BUILD_SPEC.ownerHours > ownerHourCeiling
  ) {
    return {
      state,
      code: 'OWNER_HOURS_EXCEEDED',
      data: {
        action,
        workedHoursToday,
        requestedHours: DRYER_BUILD_SPEC.ownerHours,
        limitHours: ownerHourCeiling,
        enablingTool: 'advance_one_day',
      },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Build grain dryer ${DRYER_BUILD_SPEC.id}`,
    [
      {
        accountId: 'equipment',
        direction: 'debit',
        amountCents: costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const dryer = {
    id: DRYER_BUILD_SPEC.id,
    capacityBuPerHour: PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR,
    fuelLitresPerBu: dryerProvisionalFuelLitresPerBu(),
    conditionPct: 100,
    fullResaleValueCents: DRYER_BUILD_SPEC.fullResaleValueCents,
  };
  return {
    state: {
      ...state,
      dryer,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      ...(wellbeing === undefined
        ? {}
        : {
            extendedSystems: {
              ...state.extendedSystems,
              wellbeing: {
                ...wellbeing,
                workedHoursToday:
                  workedHoursToday + DRYER_BUILD_SPEC.ownerHours,
              },
            },
          }),
    },
    code: 'OK',
    data: {
      action,
      dryerId: dryer.id,
      capacityBuPerHour: dryer.capacityBuPerHour,
      fuelLitresPerBu: dryer.fuelLitresPerBu,
      conditionPct: dryer.conditionPct,
      fullResaleValueCents: dryer.fullResaleValueCents,
      costCents,
      ownerHours: DRYER_BUILD_SPEC.ownerHours,
      fuelRateBand: dryingFuelRateBand(),
    },
  };
}

/**
 * Disposes of the persisted grain dryer through the shared auction seam
 * (GD-02). Owner: storage tools; Sync: one balanced cash/equipment/gain/loss
 * posting, the dryer and its `grain_dryer_controller` are dropped together,
 * and a second sale returns `PRECONDITION_FAILED` with no posting.
 */
function sellDryer(state: FarmState, action: string): ToolInvocationResult {
  const dryer = state.dryer;
  if (dryer === undefined) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        action,
        reason: 'no persisted dryer to sell',
        enablingTool: 'manage_storage',
        enablingAction: 'build_dryer',
      },
    };
  }
  const settlement = dryerAuctionSettlement(dryer);
  const bookValueCents = dryerResaleValueCents(dryer);
  const gainCents = Math.max(0, settlement.netCents - bookValueCents);
  const lossCents = Math.max(0, bookValueCents - settlement.netCents);
  const entries = [
    ...(settlement.netCents > 0
      ? [
          {
            accountId: 'cash',
            direction: 'debit' as const,
            amountCents: settlement.netCents,
          },
        ]
      : []),
    ...(bookValueCents > 0
      ? [
          {
            accountId: 'equipment',
            direction: 'credit' as const,
            amountCents: bookValueCents,
          },
        ]
      : []),
    ...(gainCents > 0
      ? [
          {
            accountId: 'other_income',
            direction: 'credit' as const,
            amountCents: gainCents,
          },
        ]
      : []),
    ...(lossCents > 0
      ? [
          {
            accountId: 'losses',
            direction: 'debit' as const,
            amountCents: lossCents,
          },
        ]
      : []),
  ];
  const ledger =
    entries.length > 0
      ? postLedgerEntry(
          state.ledger,
          state.clock,
          `Dryer sale ${dryer.id}`,
          entries,
        )
      : state.ledger;
  const disposed = withDryerDisposed(state);
  const automationAssets = disposed.extendedSystems?.automationAssets?.assets;
  const keptAutomationAssets = automationAssets?.filter(
    (asset) => asset.kind !== 'grain_dryer_controller',
  );
  const nextState: FarmState = {
    ...disposed,
    ledger,
    finance: {
      ...disposed.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    ...(keptAutomationAssets === undefined
      ? {}
      : {
          extendedSystems: {
            ...disposed.extendedSystems,
            automationAssets: {
              ...disposed.extendedSystems?.automationAssets,
              assets: keptAutomationAssets,
            },
          },
        }),
  };
  return {
    state: nextState,
    code: 'OK',
    data: {
      action,
      dryerId: dryer.id,
      grossCents: settlement.grossCents,
      commissionCents: settlement.commissionCents,
      transportCents: settlement.transportCents,
      netCents: settlement.netCents,
      bookValueCents,
      gainCents,
      lossCents,
      controllerRemoved:
        automationAssets !== undefined &&
        keptAutomationAssets !== undefined &&
        keptAutomationAssets.length < automationAssets.length,
    },
  };
}

/**
 * Paid dryer refuel: tops up the persisted tank at the delivered-fuel price.
 * Purpose: `NO_DRYER_FUEL` must name a recovery that can actually refill the
 * dryer, unlike the generator refuel tool. Owner: storage tools; Sync: spends
 * at most `amountCents` (an argument the manage_storage schema admits) and
 * posts one `fuel_expense`/`cash` entry.
 */
function refuelDryer(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
): ToolInvocationResult {
  // No free fabrication: an opening farm must buy the dryer through
  // `manage_storage action=build_dryer` before it can be refuelled (GD-01/GD-12).
  const dryer = state.dryer;
  if (dryer === undefined) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        action,
        reason: 'no persisted dryer to refuel',
        enablingTool: 'manage_storage',
        enablingAction: 'build_dryer',
      },
    };
  }
  const baseState = state;
  const requestedCents = numberArg(input, 'amountCents', NaN);
  if (!Number.isFinite(requestedCents) || requestedCents <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        action,
        field: 'amountCents',
        reason: 'amountCents must be positive',
      },
    };
  }
  const budgetCents = Math.min(
    Math.round(requestedCents),
    baseState.finance.cashCents,
  );
  const litres = dryerFuelLitresForBudget(budgetCents);
  if (litres <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        action,
        field: 'amountCents',
        reason: 'amountCents buys less than one litre of fuel',
      },
    };
  }
  const costCents = fuelDeliveryCostCents(litres);
  const gallons = litres / DRYER_LITRES_PER_GALLON;
  const ledger = postLedgerEntry(
    baseState.ledger,
    baseState.clock,
    `Dryer fuel ${dryer.id}`,
    dryerFuelLedgerLines(costCents),
  );
  const fuelGallonsAvailable = (dryer.fuelGallonsAvailable ?? 0) + gallons;
  return {
    state: {
      ...baseState,
      dryer: { ...dryer, fuelGallonsAvailable },
      ledger,
      finance: {
        ...baseState.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    code: 'OK',
    data: {
      action,
      dryerId: dryer.id,
      litres,
      gallons,
      costCents,
      fuelGallonsAvailable,
    },
  };
}

/**
 * Paid dryer service restoring the persisted dryer to full condition.
 * Purpose: the night controller and manual `dry_batch` both idle on an
 * out-of-service or zero-condition dryer; this exposes the existing
 * `serviceDryer` seam so the `manage_storage` recovery hint is actionable
 * instead of a dead end. Owner: storage tools; Sync: the price is the
 * published `DRYER_SERVICE_COST_CENTS` and the posting is one balanced pair.
 */
function repairDryer(state: FarmState, action: string): ToolInvocationResult {
  const dryer = state.dryer;
  if (dryer === undefined) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        action,
        reason: 'no persisted dryer to repair',
        enablingTool: 'manage_storage',
        enablingAction: 'build_dryer',
      },
    };
  }
  const result = serviceDryer(state, state.clock);
  if (!result.serviced) {
    const noRepairNeeded =
      dryer.outOfService !== true && (dryer.conditionPct ?? 100) >= 100;
    return {
      state,
      code: noRepairNeeded ? 'PRECONDITION_FAILED' : 'INSUFFICIENT_FUNDS',
      data: {
        action,
        dryerId: dryer.id,
        ...(noRepairNeeded
          ? { reason: 'NO_REPAIR_NEEDED' }
          : {
              reason: 'insufficient cash for dryer service',
              costCents: DRYER_SERVICE_COST_CENTS,
              enablingTool: 'borrow_operating_line',
            }),
      },
    };
  }
  return {
    state: result.state,
    code: 'OK',
    data: {
      action,
      dryerId: dryer.id,
      serviced: true,
      costCents: result.costCents,
      conditionPct: 100,
    },
  };
}

/** Balanced ledger lines for one metered dryer fuel burn. */
function dryerFuelLedgerLines(cents: number) {
  return cents > 0
    ? [
        {
          accountId: 'fuel_expense',
          direction: 'debit' as const,
          amountCents: cents,
        },
        {
          accountId: 'cash',
          direction: 'credit' as const,
          amountCents: cents,
        },
      ]
    : [];
}

/** Published per-bushel drying rate taken from the lot's handling profile. */
function dryingRateCentsPerBu(
  profile:
    | {
        elevator_drying_fee_cents_per_bu_per_point?: {
          min: number;
          max: number;
        } | null;
      }
    | undefined,
): number {
  const range = profile?.elevator_drying_fee_cents_per_bu_per_point;
  if (range === undefined || range === null) return 8;
  const rate = Math.round((range.min + range.max) / 2);
  return Number.isFinite(rate) && rate > 0 ? rate : 8;
}

/** Weight-unit move settlement for root lots; null for non-root lots. */
function rootMoveResult(
  state: FarmState,
  moveLot: FarmState['inventory'][number],
  destination: StructureState,
  action: string,
  structureId: string,
): ToolInvocationResult | null {
  if (!isRootWeightUnit(moveLot.unit)) return null;
  if (!isRootWeightUnit(destination.capacityUnit)) {
    return {
      state,
      code: 'INVALID_ROOT_STRUCTURE',
      data: {
        structureId,
        capacityUnit: destination.capacityUnit,
        enablingTool: 'build_root_storage',
      },
    };
  }
  const lotCwt = rootQuantityCwt(moveLot.quantity, moveLot.unit);
  const capacityCwt = rootQuantityCwt(
    destination.capacity,
    destination.capacityUnit,
  );
  const occupiedCwt = rootOccupancyCwt(
    state.inventory,
    destination.id,
    moveLot.id,
  );
  const availableCwt = Math.max(0, capacityCwt - occupiedCwt);
  if (lotCwt > availableCwt) {
    return {
      state,
      code: 'UNSAFE_STORAGE',
      data: {
        action,
        lotId: moveLot.id,
        structureId,
        quantityCwt: lotCwt,
        occupiedCwt,
        availableCwt,
        capacityShortfallCwt: lotCwt - availableCwt,
        storageOverflowBu: storageOverflowBu(
          rootCwtToBuEquivalent(occupiedCwt + lotCwt),
          rootCwtToBuEquivalent(capacityCwt),
        ),
        overflowBasis: 'derived bushel-equivalent at 60 lb/bu',
        redirect: ['sell_spot', 'sell_direct'],
        reason: 'root storage is weight-limited, not bushel-limited',
      },
    };
  }
  return {
    state: {
      ...state,
      inventory: state.inventory.map((candidate) =>
        candidate.id === moveLot.id
          ? { ...candidate, storageStructureId: destination.id }
          : candidate,
      ),
    },
    code: 'OK',
    data: {
      action,
      lotId: moveLot.id,
      structureId,
      moved: true,
      storedCwt: lotCwt,
      occupiedCwt: occupiedCwt + lotCwt,
      remainingCapacityCwt: availableCwt - lotCwt,
      unit: moveLot.unit,
    },
  };
}

function prepBin(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
): ToolInvocationResult {
  const structureId = stringArg(input, 'structureId');
  const structure = state.structures.find(
    (candidate) => candidate.id === structureId,
  );
  if (structure === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        structureId,
        reason: 'storage structure must exist',
      },
    };
  }
  if (structure.capacityUnit !== 'bu') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        structureId,
        reason: 'bin prep applies to bushel-capacity bins only',
      },
    };
  }
  if (input['baited'] !== undefined && typeof input['baited'] !== 'boolean') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'baited', reason: 'baited must be a boolean' },
    };
  }
  const baited = typeof input['baited'] === 'boolean' ? input['baited'] : true;
  // Idempotent only for an identical ritual on the same run day: a same-day
  // upgrade (baited:false -> true) or a later-day refresh must be allowed, so
  // the short-circuit keys on the full (year, day) stamp plus the bait flag.
  if (
    structure.lastBinPrepYearIndex === state.clock.yearIndex &&
    structure.lastBinPrepDay === state.clock.day &&
    (structure.binBaited ?? true) === baited
  ) {
    const stampedYear = structure.lastBinPrepYearIndex as number;
    const stampedDay = structure.lastBinPrepDay;
    return {
      state,
      code: 'OK',
      data: {
        action,
        structureId,
        alreadyPrepped: true,
        baited,
        costCents: 0,
        ownerHours: 0,
        preppedYearIndex: stampedYear,
        preppedDay: stampedDay,
        prepStamp: `${stampedYear}:${stampedDay}`,
        stampMatchesYear: binPrepStampMatchesYear(structure, state.clock),
      },
    };
  }
  if (!Number.isFinite(structure.capacity) || structure.capacity < 0) {
    throw new RangeError('storage structure capacity is invalid');
  }
  const occupiedBu = binOccupancyBu(state.inventory, structureId);
  const emptyThresholdBu = Math.max(
    1,
    structure.capacity * BIN_PREP_EMPTY_FRACTION,
  );
  if (occupiedBu > emptyThresholdBu) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        structureId,
        occupiedBu,
        emptyThresholdBu,
        reason: 'bin must be empty-ish for prep (sweep/bait/aeration)',
      },
    };
  }
  if (state.finance.cashCents < BIN_PREP_COST_CENTS) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: BIN_PREP_COST_CENTS,
        availableCents: state.finance.cashCents,
      },
    };
  }
  const wellbeing = state.extendedSystems?.wellbeing;
  const workedHoursToday = wellbeing?.workedHoursToday ?? 0;
  const ownerHourCeiling = ownerDailyHourCeiling();
  if (
    wellbeing !== undefined &&
    workedHoursToday + BIN_PREP_OWNER_HOURS > ownerHourCeiling
  ) {
    return {
      state,
      code: 'OWNER_HOURS_EXCEEDED',
      data: {
        workedHoursToday,
        requestedHours: BIN_PREP_OWNER_HOURS,
        limitHours: ownerHourCeiling,
        maxHoursPerDay: ownerHourCeiling,
        enablingTool: 'advance_one_day',
      },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Bin prep ${structureId}`,
    [
      {
        accountId: 'storage',
        direction: 'debit',
        amountCents: BIN_PREP_COST_CENTS,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: BIN_PREP_COST_CENTS,
      },
    ],
  );
  return {
    state: {
      ...state,
      structures: state.structures.map((candidate) =>
        candidate.id === structureId
          ? {
              ...candidate,
              lastBinPrepYearIndex: state.clock.yearIndex,
              lastBinPrepDay: state.clock.day,
              binBaited: baited,
            }
          : candidate,
      ),
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      ledger,
      ...(wellbeing === undefined
        ? {}
        : {
            extendedSystems: {
              ...state.extendedSystems,
              wellbeing: {
                ...wellbeing,
                workedHoursToday: workedHoursToday + BIN_PREP_OWNER_HOURS,
              },
            },
          }),
    },
    code: 'OK',
    data: {
      action,
      structureId,
      baited,
      costCents: BIN_PREP_COST_CENTS,
      ownerHours: BIN_PREP_OWNER_HOURS,
      preppedYearIndex: state.clock.yearIndex,
      preppedDay: state.clock.day,
      prepStamp: `${state.clock.yearIndex}:${state.clock.day}`,
      stampMatchesYear: true,
    },
  };
}

function binPrepStatus(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
): ToolInvocationResult {
  const structureId = stringArg(input, 'structureId');
  const exposed = storagePestExposure(state);
  return {
    state,
    code: 'OK',
    data: {
      action,
      currentYearIndex: state.clock.yearIndex,
      intakeRules: storageIntakeRuleReadout(state),
      ...(exposed.length === 0 ? {} : { storagePestExposure: exposed }),
      structures: state.structures
        .filter(
          (candidate) =>
            candidate.capacityUnit === 'bu' &&
            (structureId.length === 0 || candidate.id === structureId),
        )
        .map((structure) => ({
          structureId: structure.id,
          lastBinPrepYearIndex: structure.lastBinPrepYearIndex ?? null,
          lastBinPrepDay: structure.lastBinPrepDay ?? null,
          binBaited: structure.binBaited ?? null,
          prepStamp:
            structure.lastBinPrepYearIndex === undefined ||
            structure.lastBinPrepDay === undefined
              ? null
              : `${structure.lastBinPrepYearIndex}:${structure.lastBinPrepDay}`,
          stampMatchesYear: binPrepStampMatchesYear(structure, state.clock),
        })),
    },
  };
}

function enterBin(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
  seed: string | undefined,
): ToolInvocationResult {
  const resolved = resolveBinEntryInput(state, input);
  if (!resolved.ok) {
    return {
      state,
      code: resolved.code,
      data: { action, ...resolved.data },
    };
  }
  const safety = resolved.safety;
  const air = storageAirForDay({}, storageWeather(state, seed));
  // The dust-load gate is authoritative for every bin entry, not just the
  // surface that happens to call it: the shared gate authorizes against the
  // lot's structure before measuring atmosphere on either entry surface.
  const result = gateAndPerformBinEntry(state, input, air, state.clock, safety);
  return {
    state: result.state,
    code: result.code,
    data: {
      action,
      ...result.data,
      ...(safety.ignoredArgs.length > 0
        ? { ignoredArgs: safety.ignoredArgs }
        : {}),
    },
  };
}

function probeBin(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
): ToolInvocationResult {
  const structureId = stringArgAny(input, 'structureId', 'structure_id');
  if (structureId.length === 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { action, field: 'structureId' },
    };
  }
  const result = probeBinAtmosphere(state, structureId, state.clock);
  if (!result.probed) {
    return {
      state: result.state,
      code: 'PRECONDITION_FAILED',
      data: {
        action,
        structureId,
        reason:
          'structure is not a bushel bin or the probe fee exceeds available cash',
        enablingTool: 'borrow_operating_line',
      },
    };
  }
  return {
    state: result.state,
    code: 'OK',
    data: {
      action,
      structureId,
      costCents: result.costCents,
      oxygenPct: result.oxygenPct,
      ...(input['oxygenPct'] === undefined
        ? {}
        : { ignoredArgs: ['oxygenPct'] }),
    },
  };
}

function cleanBin(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
): ToolInvocationResult {
  const structureId = stringArgAny(input, 'structureId', 'structure_id');
  if (structureId.length === 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { action, field: 'structureId' },
    };
  }
  const result = cleanStorageStructure(state, structureId, state.clock);
  if (!result.cleaned) {
    return {
      state: result.state,
      code: 'PRECONDITION_FAILED',
      data: {
        action,
        structureId,
        costCents: result.costCents,
        reason:
          'structure has no infrastructure asset or the cleanup fee exceeds available cash',
        enablingTool: 'borrow_operating_line',
      },
    };
  }
  const dust = storageDustStatus(result.state, structureId);
  return {
    state: result.state,
    code: 'OK',
    data: {
      action,
      structureId,
      costCents: result.costCents,
      dustLoadPct: dust.dustLoadPct,
    },
  };
}

function assignBinObserver(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
): ToolInvocationResult {
  const workerId = stringArgAny(input, 'workerId', 'worker_id');
  if (workerId.length === 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { action, field: 'workerId' },
    };
  }
  const worker = state.labour?.workers.find(
    (candidate) => candidate.id === workerId,
  );
  if (worker === undefined) {
    return {
      state,
      code: 'UNKNOWN_WORKER',
      data: { action, workerId, enablingTool: 'hire_worker' },
    };
  }
  if (
    worker.id === ORG_OWNER_ID ||
    !worker.employed ||
    worker.injury !== undefined ||
    worker.illness !== undefined ||
    worker.resignedDay !== undefined ||
    (worker.timeOffDays ?? 0) > 0 ||
    worker.fatigue >= 90
  ) {
    return {
      state,
      code: 'PREREQUISITE',
      data: {
        action,
        workerId,
        reason: 'standby observer must be an available hired worker',
        enablingTool: 'set_worker_schedule',
      },
    };
  }
  return {
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        binEntrySafety: {
          ...state.extendedSystems?.binEntrySafety,
          standbyObserverId: workerId,
        },
      },
    },
    code: 'OK',
    data: { action, workerId },
  };
}

/**
 * Records one finished drying batch on the persisted queue.
 * Purpose: `dry_batch` returns a batch identity that the ledger once keys and
 * the save/load path can read back, instead of an anonymous lot mutation.
 */
function recordDryingBatch(
  state: FarmState,
  input: {
    readonly lotId: string;
    readonly startMoisturePct: number;
    readonly targetMoisturePct: number;
    readonly hours: number;
    readonly fuelUsedL: number;
  },
): {
  readonly batches: readonly DryingBatchState[];
  readonly batch: DryingBatchState;
} {
  const recorded = recordFinishedDryingBatch(dryingBatchQueueOf(state), {
    batchId: dryingBatchId({
      lotId: input.lotId,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      ticks: state.clock.ticks,
      startMoisturePct: input.startMoisturePct,
      targetMoisturePct: input.targetMoisturePct,
    }),
    lotId: input.lotId,
    startMoisturePct: input.startMoisturePct,
    targetMoisturePct: input.targetMoisturePct,
    hours: input.hours,
    fuelUsedL: input.fuelUsedL,
  });
  return { batches: recorded.queue.batches, batch: recorded.batch };
}

function dryBatch(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
  context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const lotId = stringArg(input, 'lotId');
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { lotId, reason: 'inventory lot must exist' },
    };
  }
  const reservedHaulBushels = haulReservedQuantity(state, lotId);
  if (reservedHaulBushels > 0) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        lotId,
        reservedHaulBushels,
        reason: 'drying would change quantity reserved by a pending haul',
        enablingTool: 'activate_work_order',
        alternativeTool: 'cancel_work_order',
      },
    };
  }
  if (lot.unit !== 'bu') {
    return {
      state,
      code: 'NON_GRAIN_LOT',
      data: {
        lotId,
        unit: lot.unit,
        reason: 'only bushel grain lots can be dried',
        enablingTool: 'store_grain',
      },
    };
  }
  const cropHandlingProfile = context?.catalog?.grainHandling.profiles.find(
    (profile) =>
      profile.crop_id === lot.productId ||
      profile.crop_id === marketCrop(lot.productId),
  );
  if (cropHandlingProfile === undefined) {
    return {
      state,
      code: 'GRAIN_HANDLING_PROFILE_UNAVAILABLE',
      data: {
        lotId,
        productId: lot.productId,
        reason: 'no published grain handling profile for this lot',
      },
    };
  }
  const persistedDryer = state.dryer;
  if (!dryerIsServiced(persistedDryer)) {
    return {
      state,
      code: 'DRYER_BROKEN',
      data: {
        lotId,
        dryerId: persistedDryer?.id,
        enablingTool: 'manage_storage',
        enablingAction: 'repair_dryer',
        reason: 'the persisted dryer is out of service or at zero condition',
      },
    };
  }
  const targetMoisturePct = Object.hasOwn(input, 'targetMoisturePct')
    ? numberArg(input, 'targetMoisturePct', 15)
    : (cropHandlingProfile?.safe_storage_moisture_pct?.max ?? 15);
  const rateCentsPerBu = dryingRateCentsPerBu(cropHandlingProfile);
  const ignoredDryerArgs = [
    'capacityBuPerHour',
    'fuelLitresPerBu',
    'rateCentsPerBu',
    'dryingTempC',
    'exposureHours',
  ].filter((key) => input[key] !== undefined);
  // Capacity-limited plan FIRST: one call dries at most
  // capacityBuPerHour x availableHours, with an engine-owned hard ceiling.
  const dryer = resolveDryer(state);
  const availableHours = numberArg(
    input,
    'availableHours',
    PROVISIONAL_DRYER_AVAILABLE_HOURS,
  );
  const moisturePct =
    typeof lot.moisturePct === 'number' ? lot.moisturePct : targetMoisturePct;
  if (moisturePct <= targetMoisturePct) {
    return {
      state,
      code: 'ALREADY_DRY',
      data: {
        lotId,
        moisturePct,
        targetMoisturePct,
        reason: 'lot is already at or below the safe moisture target',
      },
    };
  }
  // Effective air temperature and exposure are derived from persisted dryer
  // state and the accepted batch; caller override keys are echoed as ignored.
  const dryingTempC = effectiveDryingAirTempC(
    asRecord(persistedDryer),
    lot.productId,
  );
  const dryingTempSource =
    persistedDryer !== undefined &&
    typeof persistedDryer.airTemperatureC === 'number' &&
    Number.isFinite(persistedDryer.airTemperatureC)
      ? 'persisted_dryer_state'
      : 'crop_ceiling_default';
  const fuelMetered = persistedDryer?.fuelGallonsAvailable !== undefined;
  const plan = planDryerBatch(
    lot.quantity,
    moisturePct,
    targetMoisturePct,
    dryer,
    availableHours,
    { dryingTempC, cropId: lot.productId },
  );
  const heatShare = dryingHeatDamageApplies(
    moisturePct - targetMoisturePct,
    moisturePct,
    lot.heatDamageApplied,
  )
    ? (plan.heatDamageShare ?? 0)
    : 0;
  // GD-09: a manual batch is operator work, priced in owner hours against the
  // day's ceiling before any state mutation.
  const ownerHours = plan.dryingHours;
  const wellbeing = state.extendedSystems?.wellbeing;
  const workedHoursToday = wellbeing?.workedHoursToday ?? 0;
  const ownerHourCeiling = ownerDailyHourCeiling();
  if (
    ownerHours > 0 &&
    wellbeing !== undefined &&
    workedHoursToday + ownerHours > ownerHourCeiling
  ) {
    return {
      state,
      code: 'OWNER_HOURS_EXCEEDED',
      data: {
        lotId,
        workedHoursToday,
        requestedHours: ownerHours,
        limitHours: ownerHourCeiling,
        maxHoursPerDay: ownerHourCeiling,
        enablingTool: 'advance_one_day',
      },
    };
  }
  const applyBatchWear = (dryer: FarmState['dryer']): FarmState['dryer'] => {
    if (dryer === undefined) return undefined;
    return applyDryerRuntimeWear(dryer, plan.dryingHours, {
      key: `${state.clock.yearIndex}:${state.clock.day}:${state.clock.ticks}:${lotId}`,
      seed: context?.seed,
    }).dryer;
  };
  const ownerHoursPatch =
    wellbeing === undefined || ownerHours <= 0
      ? {}
      : {
          extendedSystems: {
            ...state.extendedSystems,
            wellbeing: {
              ...wellbeing,
              workedHoursToday: workedHoursToday + ownerHours,
            },
          },
        };
  // Optional destination gate: drying into a named bin cannot overfill it or
  // leave the lot above the profile's safe storage moisture.
  const structureId =
    typeof input['structureId'] === 'string' ? input['structureId'] : undefined;
  if (structureId !== undefined) {
    const destination = state.structures.find(
      (structure) => structure.id === structureId,
    );
    const used = binOccupancyBu(state.inventory, structureId);
    const own = lot.storageStructureId === structureId ? lot.quantity : 0;
    const ownBu =
      lot.storageStructureId === structureId && isGrainWeightLot(lot)
        ? lot.quantity / (grainWeightLbPerBushel(lot.productId) ?? 1)
        : own;
    const available = storageCapacityAvailable(
      used - ownBu,
      destination?.capacity ?? 0,
    );
    const destinationMismatch =
      destination === undefined || destination.capacityUnit !== 'bu';
    const safe = safeStorageMoisture(
      targetMoisturePct,
      cropHandlingProfile.safe_storage_moisture_pct?.max ?? 15,
    );
    if (destinationMismatch || plan.acceptedBu > available || !safe) {
      return {
        state,
        code: 'UNSAFE_STORAGE',
        data: {
          lotId,
          structureId,
          acceptedBu: plan.acceptedBu,
          availableBu: available,
          safe,
          redirect: ['store_grain'],
          reason:
            'dryer destination is missing, full, or unsafe for the target moisture',
        },
      };
    }
  }
  if (plan.overflowBu <= 1e-9) {
    const dried = dryGrainLot(
      lot,
      targetMoisturePct,
      rateCentsPerBu,
      undefined,
      dryer.capacityBuPerHour,
    );
    // Whole-bushel accounting: state quantities must stay safe
    // integers, so the dried lot rounds to the nearest bushel with
    // value re-priced at the lot's pre-dry unit price.
    const dryUnitPrice = lot.quantity > 0 ? lot.valueCents / lot.quantity : 0;
    const driedQuantity = Math.round(dried.lot.quantity);
    const driedLot = {
      ...dried.lot,
      quantity: driedQuantity,
      valueCents: Math.round(dryUnitPrice * driedQuantity),
      grade: grainGradeAfterDryingBatch({
        productId: lot.productId,
        grade: lot.grade,
        moisturePct: dried.lot.moisturePct ?? targetMoisturePct,
        safeMoistureMaxPct: grainMoistureBandsForCrop(lot.productId).safeMaxPct,
        gradeAtStorageEntry: lot.storageQuality?.gradeAtStorageEntry,
        proteinPct: lot.proteinPct ?? lot.harvestReport?.proteinPct,
        germinationPct: lot.germinationPct ?? lot.harvestReport?.germinationPct,
        donRiskPct: lot.donRiskPct,
        fusariumRejected: lot.fusariumRejected,
        cumulativeQuality: lot.harvestReport?.cumulativeDailyQuality,
      }),
    };
    // Drying reconditions the grain, so the storage-quality aging clock
    // restarts at the drying day: otherwise the Night aging pass re-applies the
    // pre-drying elapsed days and undoes the recovered grade. `dryGrainLot`
    // already updated the record; this only moves the date the ladder reads.
    const reconditionedQuality =
      driedLot.storageQuality === undefined
        ? undefined
        : {
            ...driedLot.storageQuality,
            storedYearIndex: state.clock.yearIndex,
            storedDay: state.clock.day,
          };
    const reconditionedLot =
      reconditionedQuality === undefined
        ? driedLot
        : { ...driedLot, storageQuality: reconditionedQuality };
    const gradedLot =
      heatShare > 0
        ? {
            ...reconditionedLot,
            valueCents: Math.round(
              reconditionedLot.valueCents * (1 - heatShare),
            ),
            grade: 'heat_damaged',
            heatDamageShare: heatShare,
            ...(reconditionedLot.productId === 'barley' &&
            typeof reconditionedLot.germinationPct === 'number'
              ? {
                  germinationPct: germinationAfterHeatDamage(
                    reconditionedLot.germinationPct,
                    heatShare,
                  ),
                }
              : {}),
            heatDamageApplied: {
              tempC: dryingTempC,
              share: heatShare,
              moisturePct,
            },
          }
        : reconditionedLot;
    const fuelGallons = dried.estimate.fuelGallons;
    if (
      persistedDryer?.fuelGallonsAvailable !== undefined &&
      fuelGallons > persistedDryer.fuelGallonsAvailable
    ) {
      return {
        state,
        code: 'NO_DRYER_FUEL',
        data: {
          lotId,
          requiredGallons: fuelGallons,
          availableGallons: persistedDryer.fuelGallonsAvailable,
          enablingTool: 'manage_storage',
          enablingAction: 'refuel_dryer',
          suggestedAmountCents: dryerFuelCostCents(fuelGallons),
        },
      };
    }
    const fuelCostCents = dryerFuelCostCents(fuelGallons);
    const dryerAfterBatch = applyBatchWear(
      withDryerFuelBurned(persistedDryer, fuelGallons),
    );
    const totalCents = dried.costCents + fuelCostCents;
    if (totalCents > 0 && state.finance.cashCents < totalCents) {
      return {
        state,
        code: 'INSUFFICIENT_FUNDS',
        data: {
          enablingTool: 'borrow_operating_line',
          requiredCents: totalCents,
          availableCents: state.finance.cashCents,
        },
      };
    }
    const recordedBatch = recordDryingBatch(state, {
      lotId,
      startMoisturePct: moisturePct,
      targetMoisturePct,
      hours: plan.dryingHours,
      fuelUsedL: fuelGallons * DRYER_LITRES_PER_GALLON,
    });
    const batch = recordedBatch.batch;
    if (hasLedgerOnceKey(state.ledger, dryerBatchOnceKey(batch.batchId))) {
      return {
        state,
        code: 'OK',
        data: { action, lotId, batchId: batch.batchId, replayed: true },
      };
    }
    let ledger = state.ledger;
    if (dried.costCents > 0) {
      ledger = postOnceKeyedLedgerEntry(
        ledger,
        state.clock,
        `Dry grain lot ${lotId}`,
        [
          {
            accountId: 'storage',
            direction: 'debit',
            amountCents: dried.costCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: dried.costCents,
          },
        ],
        dryerBatchFeeOnceKey(batch.batchId),
      ).ledger;
    }
    if (fuelCostCents > 0) {
      ledger = postOnceKeyedLedgerEntry(
        ledger,
        state.clock,
        `Dry grain fuel ${lotId}`,
        dryerFuelLedgerLines(fuelCostCents),
        dryerBatchOnceKey(batch.batchId),
      ).ledger;
    }
    return {
      state: {
        ...state,
        ...ownerHoursPatch,
        inventory: state.inventory.map((candidate) =>
          candidate.id === lotId ? gradedLot : candidate,
        ),
        ...(dryerAfterBatch === undefined ? {} : { dryer: dryerAfterBatch }),
        dryingBatches: recordedBatch.batches,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        ledger,
      },
      code: 'OK',
      data: {
        action,
        lotId,
        batchId: batch.batchId,
        dryingBatch: batch,
        costCents: dried.costCents,
        dryerFeeCents: dried.costCents,
        totalCostCents: dried.costCents + fuelCostCents,
        ...dried.estimate,
        quantityBu: driedQuantity,
        requestedBu: plan.requestedBu,
        acceptedBu: plan.acceptedBu,
        overflowBu: plan.overflowBu,
        capacityBuPerHour: dryer.capacityBuPerHour,
        availableHours: plan.availableHours,
        dryingTempC,
        maxDryingAirTempC:
          plan.maxDryingAirTempC ?? maxDryingAirTempCForCrop(lot.productId),
        dryingTempSource,
        heatDamageShare: heatShare,
        fuelGallons,
        fuelCostCents,
        fuelMetered,
        fuelRateSource: 'calibrated_drying_band',
        fuelRateBand: dryingFuelRateBand(),
        rateSource: 'catalog-handling-profile',
        dryerSource:
          persistedDryer === undefined
            ? 'provisional_implicit'
            : 'persisted_dryer',
        operatorHours: ownerHours,
        storageQualityClockDay: reconditionedQuality?.storedDay ?? null,
        ...(ignoredDryerArgs.length > 0
          ? { ignoredArgs: ignoredDryerArgs }
          : {}),
      },
    };
  }
  // Over capacity: dry only the accepted bushels; the overflow
  // remainder stays in the lot at its original moisture.
  const unitPrice = lot.quantity > 0 ? lot.valueCents / lot.quantity : 0;
  const acceptedValueCents = Math.round(unitPrice * plan.acceptedBu);
  const partial = dryGrainLot(
    {
      ...lot,
      quantity: plan.acceptedBu,
      valueCents: acceptedValueCents,
    },
    targetMoisturePct,
    rateCentsPerBu,
    undefined,
    dryer.capacityBuPerHour,
  );
  const fuelGallons = partial.estimate.fuelGallons;
  if (
    persistedDryer?.fuelGallonsAvailable !== undefined &&
    fuelGallons > persistedDryer.fuelGallonsAvailable
  ) {
    return {
      state,
      code: 'NO_DRYER_FUEL',
      data: {
        lotId,
        requiredGallons: fuelGallons,
        availableGallons: persistedDryer.fuelGallonsAvailable,
        enablingTool: 'manage_storage',
        enablingAction: 'refuel_dryer',
        suggestedAmountCents: dryerFuelCostCents(fuelGallons),
      },
    };
  }
  const fuelCostCents = dryerFuelCostCents(fuelGallons);
  const dryerAfterBatch = applyBatchWear(
    withDryerFuelBurned(persistedDryer, fuelGallons),
  );
  const totalCents = partial.costCents + fuelCostCents;
  if (totalCents > 0 && state.finance.cashCents < totalCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: totalCents,
        availableCents: state.finance.cashCents,
      },
    };
  }
  const recordedBatch = recordDryingBatch(state, {
    lotId,
    startMoisturePct: moisturePct,
    targetMoisturePct,
    hours: plan.dryingHours,
    fuelUsedL: fuelGallons * DRYER_LITRES_PER_GALLON,
  });
  const batch = recordedBatch.batch;
  if (hasLedgerOnceKey(state.ledger, dryerBatchOnceKey(batch.batchId))) {
    return {
      state,
      code: 'OK',
      data: { action, lotId, batchId: batch.batchId, replayed: true },
    };
  }
  let cappedLedger = state.ledger;
  if (partial.costCents > 0) {
    cappedLedger = postOnceKeyedLedgerEntry(
      cappedLedger,
      state.clock,
      `Dry grain lot ${lotId}`,
      [
        {
          accountId: 'storage',
          direction: 'debit',
          amountCents: partial.costCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: partial.costCents,
        },
      ],
      dryerBatchFeeOnceKey(batch.batchId),
    ).ledger;
  }
  if (fuelCostCents > 0) {
    cappedLedger = postOnceKeyedLedgerEntry(
      cappedLedger,
      state.clock,
      `Dry grain fuel ${lotId}`,
      dryerFuelLedgerLines(fuelCostCents),
      dryerBatchOnceKey(batch.batchId),
    ).ledger;
  }
  const mergedQuantity = Math.round(partial.lot.quantity + plan.overflowBu);
  const driedMoisture = partial.lot.moisturePct ?? targetMoisturePct;
  const mergedMoisturePct =
    mergedQuantity > 0
      ? Math.round(
          ((partial.lot.quantity * driedMoisture +
            plan.overflowBu * moisturePct) /
            mergedQuantity) *
            10,
        ) / 10
      : targetMoisturePct;
  const mergedLot = {
    ...partial.lot,
    quantity: mergedQuantity,
    moisturePct: mergedMoisturePct,
    valueCents:
      heatShare > 0
        ? Math.round(
            unitPrice *
              (plan.overflowBu +
                partial.lot.quantity * Math.max(0, 1 - heatShare)),
          )
        : Math.round(unitPrice * mergedQuantity),
    grade: grainGradeAfterDryingBatch({
      productId: lot.productId,
      grade: lot.grade,
      moisturePct: mergedMoisturePct,
      safeMoistureMaxPct: grainMoistureBandsForCrop(lot.productId).safeMaxPct,
      gradeAtStorageEntry: lot.storageQuality?.gradeAtStorageEntry,
      proteinPct: lot.proteinPct ?? lot.harvestReport?.proteinPct,
      germinationPct: lot.germinationPct ?? lot.harvestReport?.germinationPct,
      donRiskPct: lot.donRiskPct,
      fusariumRejected: lot.fusariumRejected,
      cumulativeQuality: lot.harvestReport?.cumulativeDailyQuality,
    }),
  };
  // Only the accepted bushels were reconditioned; the overflow stays wet. The
  // storage record must describe the merged lot, not just the dried slice:
  // its moisture copy is the blend, its loss share keeps the overflow's prior
  // loss, and its aging clock restarts at the drying day like a full batch.
  const priorQuality = lot.storageQuality;
  const mergedQuality =
    priorQuality === undefined
      ? undefined
      : {
          ...priorQuality,
          moisturePct: mergedMoisturePct,
          storageLossPct:
            mergedQuantity > 0
              ? Math.round(
                  (((priorQuality.storageLossPct ?? 0) * plan.overflowBu) /
                    mergedQuantity) *
                    1e4,
                ) / 1e4
              : 0,
          storedYearIndex: state.clock.yearIndex,
          storedDay: state.clock.day,
        };
  // The accepted slice may have left the wet window while the overflow is
  // still wet; the merged lot keeps the clock whenever its blended moisture is
  // above the profile's safe ceiling.
  const priorWetLimitHours = lot.wetHoldingLimitHours;
  const mergedWetClock =
    mergedMoisturePct >
      (cropHandlingProfile.safe_storage_moisture_pct?.max ?? 15) &&
    priorWetLimitHours !== undefined
      ? {
          wetHoldingHours: lot.wetHoldingHours ?? 0,
          wetHoldingLimitHours: priorWetLimitHours,
        }
      : {};
  const heatMergedLot =
    heatShare > 0
      ? {
          ...mergedLot,
          ...(mergedQuality === undefined
            ? {}
            : { storageQuality: mergedQuality }),
          ...mergedWetClock,
          grade: 'heat_damaged',
          heatDamageShare: heatShare,
          ...(mergedLot.productId === 'barley' &&
          typeof mergedLot.germinationPct === 'number'
            ? {
                germinationPct: germinationAfterHeatDamage(
                  mergedLot.germinationPct,
                  heatShare,
                ),
              }
            : {}),
          heatDamageApplied: {
            tempC: dryingTempC,
            share: heatShare,
            moisturePct,
          },
        }
      : {
          ...mergedLot,
          ...(mergedQuality === undefined
            ? {}
            : { storageQuality: mergedQuality }),
          ...mergedWetClock,
        };
  const commercialSchedule = commercialScheduleFromFeeBand(rateCentsPerBu, 0);
  const commercialOverflowFeeCents = commercialDryingFeeCents(
    plan.overflowBu,
    Math.max(0, moisturePct - targetMoisturePct),
    commercialSchedule,
  );
  return {
    state: {
      ...state,
      ...ownerHoursPatch,
      inventory: state.inventory.map((candidate) =>
        candidate.id === lotId ? heatMergedLot : candidate,
      ),
      ...(dryerAfterBatch === undefined ? {} : { dryer: dryerAfterBatch }),
      dryingBatches: recordedBatch.batches,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(cappedLedger, 'cash'),
      },
      ledger: cappedLedger,
    },
    code: 'CAPACITY_EXCEEDED',
    data: {
      action,
      lotId,
      batchId: batch.batchId,
      dryingBatch: batch,
      costCents: partial.costCents,
      dryerFeeCents: partial.costCents,
      totalCostCents: partial.costCents + fuelCostCents,
      ...partial.estimate,
      requestedBu: plan.requestedBu,
      acceptedBu: plan.acceptedBu,
      overflowBu: plan.overflowBu,
      commercialDryingFeeCents: commercialOverflowFeeCents,
      commercialDryingAlternative: 'elevator_or_commercial',
      commercialDryingSchedule: commercialSchedule,
      driedAcceptedBu: partial.estimate.outputQuantityBu,
      mergedQuantityBu: mergedQuantity,
      capacityBuPerHour: dryer.capacityBuPerHour,
      availableHours: plan.availableHours,
      dryingTempC,
      maxDryingAirTempC:
        plan.maxDryingAirTempC ?? maxDryingAirTempCForCrop(lot.productId),
      dryingTempSource,
      heatDamageShare: heatShare,
      fuelGallons,
      fuelCostCents,
      fuelMetered,
      fuelRateSource: 'calibrated_drying_band',
      fuelRateBand: dryingFuelRateBand(),
      rateSource: 'catalog-handling-profile',
      dryerSource:
        persistedDryer === undefined
          ? 'provisional_implicit'
          : 'persisted_dryer',
      operatorHours: ownerHours,
      ...(ignoredDryerArgs.length > 0 ? { ignoredArgs: ignoredDryerArgs } : {}),
      reason:
        'dryer capacity covers only part of the lot in one operating window',
    },
  };
}

function aerateStorage(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
  seed: string | undefined,
): ToolInvocationResult {
  const air = storageAirForDay(
    input,
    storageWeather(state, seed),
    state.clock.phase,
  );
  const result = aerateGrainLot(
    state,
    {
      lotId: stringArg(input, 'lotId'),
      airTemperatureC: air.airTemperatureC,
      airflowHours: numberArg(input, 'airflowHours', 24),
      // The exchange rate is a physical property of the fan and bin, not a
      // caller knob; a supplied value is echoed as ignored below.
      exchangeRatePerHour: AERATION_EXCHANGE_RATE_PER_HOUR,
      fanCostCentsPerHour: AERATION_FAN_COST_CENTS_PER_HOUR,
      relativeHumidityPct: air.relativeHumidityPct,
      ...(input['force'] === true ? { force: true } : {}),
    },
    state.clock,
  );
  // Echo every air key the resolver treats as an override plus the fan keys
  // the engine owns, not a hand-picked subset: a declared key such as
  // temperatureC must never be silently ignored.
  const ignoredAirArgs = [
    ...new Set([
      ...STORAGE_AIR_OVERRIDE_KEYS,
      'exchangeRatePerHour',
      'fanCostCentsPerHour',
    ]),
  ].filter((key) => input[key] !== undefined);
  return result.ok
    ? {
        state: withAerationMetadata(
          result.state,
          stringArg(input, 'lotId'),
          air,
          Number(result.data['equilibriumMoisturePct'] ?? 13),
        ),
        code: 'OK',
        data: {
          action,
          airSource: air.source,
          ...result.data,
          ...(ignoredAirArgs.length > 0 ? { ignoredArgs: ignoredAirArgs } : {}),
        },
      }
    : {
        state,
        code: result.code,
        data: {
          lotId: stringArg(input, 'lotId'),
          ...(result.reason === undefined ? {} : { reason: result.reason }),
          // Every engine refusal here is a persisted precondition: map the
          // specific reason first so a staged lot points at store_grain, the
          // fan-hour cap points at the readout where the agent can see today's
          // remaining window, and only a genuinely broken fan points at the
          // repair tool.
          enablingTool: (result.reason ?? '').includes('fan-hour cap')
            ? 'get_storage_status'
            : (result.reason ?? '').includes('fan is out of service')
              ? 'repair_machine'
              : (result.reason ?? '').includes('bushel storage structure')
                ? 'store_grain'
                : 'manage_storage',
          ...(ignoredAirArgs.length > 0 ? { ignoredArgs: ignoredAirArgs } : {}),
        },
      };
}

/**
 * Places an ornamental bunch lot into cold holding. Purpose: flower bunches
 * need a published 2-5 C / high-humidity holding record without ever entering
 * a grain or produce path. Owner: storage tools; Sync: reads the catalog
 * `ornamental` handling class and writes cooler-derived setpoints on
 * `storageQuality`; caller grade, price and setpoint keys are ignored.
 */
function holdFlowers(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
): ToolInvocationResult {
  const lotId = stringArg(input, 'lotId');
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { lotId, reason: 'inventory lot must exist' },
    };
  }
  if (!isFlowerLot(lot) || lot.unit !== FLOWER_SALE_UNIT) {
    return {
      state,
      code: 'NON_ORNAMENTAL_LOT',
      data: {
        lotId,
        unit: lot.unit,
        handlingClass: lot.storageQuality?.handlingClass ?? null,
        reason: 'hold_flowers accepts only ornamental lots in bunch units',
        enablingTool: 'manage_storage action=hold_flowers',
      },
    };
  }
  if (!Number.isFinite(lot.quantity) || lot.quantity <= 0) {
    return {
      state,
      code: 'INVALID_QUANTITY',
      data: { lotId, reason: 'only positive-quantity flower lots can be held' },
    };
  }
  // Partial hold: a cut larger than one cooler can still be cooled a slice at
  // a time. Without this the minted bunch lot could never be held, sold, or
  // disposed of because every outlet needs a cooler-held lot.
  const requestedQuantity =
    input['quantity'] === undefined && input['qty'] === undefined
      ? lot.quantity
      : numberArg(input, 'quantity', numberArg(input, 'qty', Number.NaN));
  if (
    !Number.isSafeInteger(requestedQuantity) ||
    requestedQuantity <= 0 ||
    requestedQuantity > lot.quantity
  ) {
    return {
      state,
      code: 'INVALID_QUANTITY',
      data: {
        lotId,
        lotQuantity: lot.quantity,
        requestedQuantity:
          input['quantity'] === undefined ? null : input['quantity'],
        reason: 'quantity must be a positive integer no larger than the lot',
      },
    };
  }
  const ignoredArgs = [
    'holdingTempC',
    'temperatureC',
    'holdingRhPct',
    'relativeHumidityPct',
    'grade',
    'priceCents',
  ].filter((key) => input[key] !== undefined);
  const heldCoolerId =
    typeof lot.storageStructureId === 'string' ? lot.storageStructureId : null;
  const heldCooling =
    heldCoolerId === null ? undefined : flowerCoolingGate(state, heldCoolerId);
  const alreadyHeldCooler = heldCooling !== undefined && heldCooling.ok;
  const alreadyHeldAmbient =
    !alreadyHeldCooler && lot.storageQuality?.holdingMode === 'no_cooler';
  const alreadyHeld = alreadyHeldCooler || alreadyHeldAmbient;
  if (alreadyHeld && requestedQuantity !== lot.quantity) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        lotId,
        reason:
          'lot is already held; quantity is only accepted for an unheld lot',
      },
    };
  }
  const hasServiceableCooler = flowerCoolerStructures(state).some(
    (cooler) => flowerCoolingGate(state, cooler.id).ok,
  );
  const ambientHolding =
    alreadyHeldAmbient || (!alreadyHeldCooler && !hasServiceableCooler);
  if (ambientHolding) {
    const quality: InventoryStorageQualityState = lot.storageQuality ?? {};
    const {
      holdingTempC: _oldTemp,
      holdingRhPct: _oldRh,
      ...qualityRest
    } = quality;
    void _oldTemp;
    void _oldRh;
    const storageQuality: InventoryStorageQualityState = {
      ...qualityRest,
      cropId: quality.cropId ?? lot.productId,
      handlingClass: FLOWER_HANDLING_CLASS,
      holdingMode: 'no_cooler',
      ...(quality.storedYearIndex === undefined
        ? { storedYearIndex: state.clock.yearIndex }
        : {}),
      ...(quality.storedDay === undefined
        ? { storedDay: state.clock.day }
        : {}),
    };
    const partial = requestedQuantity < lot.quantity;
    const heldLotId = partial ? uniqueFlowerHeldLotId(state, lotId) : lotId;
    const heldValueCents = partial
      ? Math.round(lot.valueCents * (requestedQuantity / lot.quantity))
      : lot.valueCents;
    const heldLot = {
      ...lot,
      id: heldLotId,
      quantity: requestedQuantity,
      valueCents: heldValueCents,
      storageStructureId: undefined,
      storageQuality,
    };
    const inventory = partial
      ? [
          ...state.inventory.map((candidate) =>
            candidate.id === lotId
              ? {
                  ...candidate,
                  quantity: lot.quantity - requestedQuantity,
                  valueCents: lot.valueCents - heldValueCents,
                }
              : candidate,
          ),
          heldLot,
        ]
      : state.inventory.map((candidate) =>
          candidate.id === lotId ? heldLot : candidate,
        );
    return {
      state: { ...state, inventory },
      code: 'OK',
      data: {
        action,
        lotId,
        heldLotId,
        heldQuantity: requestedQuantity,
        remainingLotQuantity: lot.quantity - requestedQuantity,
        unit: lot.unit,
        handlingClass: FLOWER_HANDLING_CLASS,
        structureId: null,
        bunchCapacity: null,
        heldBunches: 0,
        remainingBunches: null,
        holdingTempC: NO_COOLER_TEMPERATURE_C,
        holdingRhPct: NO_COOLER_RH_PCT,
        holdingSource: 'ambient',
        holdingMode: 'no_cooler',
        flowerGrade: quality.flowerQuality?.grade ?? lot.grade ?? null,
        enablingTool: 'get_storage_status',
        ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
      },
    };
  }
  // Pick a serviceable cooler with room for the requested bunches. More than
  // one cooler may exist, so the oldest cooler is not necessarily the one with
  // free capacity.
  let cooling = alreadyHeldCooler ? heldCooling : undefined;
  let capacity: ReturnType<typeof flowerCoolerCapacityGate> | null = null;
  if (cooling === undefined) {
    let chosen: typeof cooling;
    let fullGate: ReturnType<typeof flowerCoolerCapacityGate> | undefined;
    let failedGate: ReturnType<typeof flowerCoolingGate> | undefined;
    for (const cooler of flowerCoolerStructures(state)) {
      const coolingGate = flowerCoolingGate(state, cooler.id);
      if (!coolingGate.ok) {
        failedGate = failedGate ?? coolingGate;
        continue;
      }
      const fitting = flowerCoolerCapacityGate(
        state,
        requestedQuantity,
        cooler.id,
      );
      if (fitting.ok) {
        chosen = coolingGate;
        capacity = fitting;
        break;
      }
      fullGate = fullGate ?? fitting;
    }
    if (chosen === undefined) {
      const failure = fullGate ?? failedGate;
      if (failure !== undefined) {
        return { state, code: failure.code, data: { lotId, ...failure.data } };
      }
      const noCooler = flowerCoolerCapacityGate(state, requestedQuantity);
      return { state, code: noCooler.code, data: { lotId, ...noCooler.data } };
    }
    cooling = chosen;
  }
  if (cooling === undefined || !cooling.ok) {
    const failure = cooling ?? flowerCoolingGate(state);
    return {
      state,
      code: failure.code,
      data: {
        lotId,
        ...('data' in failure
          ? failure.data
          : { reason: 'no flower cooler is available' }),
      },
    };
  }
  const heldBunches =
    capacity === null
      ? flowerCoolerLoadBunches(state, cooling.structureId)
      : capacity.heldBunches + capacity.acceptedBunches;
  const remainingBunches = Math.max(0, cooling.capacityBunches - heldBunches);
  const holdingTempC = cooling.holdingTempC;
  const holdingRhPct = cooling.holdingRhPct;
  const quality: InventoryStorageQualityState = lot.storageQuality ?? {};
  const storageQuality: InventoryStorageQualityState = {
    ...quality,
    cropId: quality.cropId ?? lot.productId,
    handlingClass: FLOWER_HANDLING_CLASS,
    holdingMode: 'cooler',
    holdingTempC,
    holdingRhPct,
    ...(quality.storedYearIndex === undefined
      ? { storedYearIndex: state.clock.yearIndex }
      : {}),
    ...(quality.storedDay === undefined ? { storedDay: state.clock.day } : {}),
  };
  const partial = requestedQuantity < lot.quantity;
  const heldLotId = partial ? uniqueFlowerHeldLotId(state, lotId) : lotId;
  const heldValueCents = partial
    ? Math.round(lot.valueCents * (requestedQuantity / lot.quantity))
    : lot.valueCents;
  const heldLot = {
    ...lot,
    id: heldLotId,
    quantity: requestedQuantity,
    valueCents: heldValueCents,
    storageStructureId: cooling.structureId,
    storageQuality,
  };
  const inventory = partial
    ? [
        ...state.inventory.map((candidate) =>
          candidate.id === lotId
            ? {
                ...candidate,
                quantity: lot.quantity - requestedQuantity,
                valueCents: lot.valueCents - heldValueCents,
              }
            : candidate,
        ),
        heldLot,
      ]
    : state.inventory.map((candidate) =>
        candidate.id === lotId ? heldLot : candidate,
      );
  return {
    state: {
      ...state,
      inventory,
    },
    code: 'OK',
    data: {
      action,
      lotId,
      heldLotId,
      heldQuantity: requestedQuantity,
      remainingLotQuantity: lot.quantity - requestedQuantity,
      unit: lot.unit,
      handlingClass: FLOWER_HANDLING_CLASS,
      structureId: cooling.structureId,
      bunchCapacity: cooling.capacityBunches,
      heldBunches,
      remainingBunches,
      holdingTempC,
      holdingRhPct,
      holdingSource: 'cooler',
      holdingMode: 'cooler',
      flowerGrade: quality.flowerQuality?.grade ?? lot.grade ?? null,
      enablingTool: 'get_storage_status',
      ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
    },
  };
}

/**
 * Writes one flower cooler's persisted holding temperature/RH setpoint.
 * Purpose: the night decay curve and daily operating cost read the structure
 * setpoint, so the agent must be able to correct a warm hold instead of
 * relying on an engine-fixed 3.5 C / 92.5 % default. Owner: storage tools;
 * Sync: `setFlowerCoolerSetpoint` owns the published band and mutation.
 */
function setCoolerSetpoint(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
): ToolInvocationResult {
  const hasTemp =
    input['holdingTempC'] !== undefined || input['temperatureC'] !== undefined;
  const hasRh =
    input['holdingRhPct'] !== undefined ||
    input['relativeHumidityPct'] !== undefined ||
    input['humidityPct'] !== undefined;
  if (!hasTemp && !hasRh) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        action,
        reason: 'provide holdingTempC and/or holdingRhPct',
      },
    };
  }
  const holdingTempC = hasTemp
    ? numberArg(
        input,
        'holdingTempC',
        numberArg(input, 'temperatureC', Number.NaN),
      )
    : undefined;
  const holdingRhPct = hasRh
    ? numberArg(
        input,
        'holdingRhPct',
        numberArg(
          input,
          'relativeHumidityPct',
          numberArg(input, 'humidityPct', Number.NaN),
        ),
      )
    : undefined;
  if (hasTemp && !Number.isFinite(holdingTempC)) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        action,
        field: 'holdingTempC',
        reason: 'temperature must be finite',
      },
    };
  }
  if (hasRh && !Number.isFinite(holdingRhPct)) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        action,
        field: 'holdingRhPct',
        reason: 'humidity must be finite',
      },
    };
  }
  const coolers = flowerCoolerStructures(state);
  let structureId = stringArgAny(input, 'structureId', 'structure_id');
  if (structureId.length === 0) {
    const serviceable = coolers.find(
      (cooler) => flowerCoolingGate(state, cooler.id).ok,
    );
    structureId = (serviceable ?? coolers[0])?.id ?? '';
  }
  if (structureId.length === 0) {
    return {
      state,
      code: 'COOLING_REQUIRED',
      data: {
        action,
        reason: 'no flower cooler is available',
        enablingTool: 'build_structure',
      },
    };
  }
  if (!coolers.some((cooler) => cooler.id === structureId)) {
    return {
      state,
      code: 'COOLING_REQUIRED',
      data: {
        action,
        structureId,
        reason: 'the flower cooler does not exist',
        enablingTool: 'build_structure',
      },
    };
  }
  try {
    const result = setFlowerCoolerSetpoint(state, {
      structureId,
      ...(holdingTempC === undefined
        ? {}
        : { holdingTempC: holdingTempC as number }),
      ...(holdingRhPct === undefined
        ? {}
        : { holdingRhPct: holdingRhPct as number }),
      clock: state.clock,
    });
    return {
      state: result.state,
      code: 'OK',
      data: {
        action,
        structureId: result.structureId,
        holdingTempC: result.holdingTempC,
        holdingRhPct: result.holdingRhPct,
        changed: result.changed,
        energyCents: result.cost.energyCents,
        handlingCents: result.cost.handlingCents,
        operatingCostCents: result.cost.totalCents,
        enablingTool: 'manage_storage',
        enablingAction: 'hold_flowers',
      },
    };
  } catch (error) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { action, structureId, reason: errorMessage(error) },
    };
  }
}

/** Next free id for a cooler-held slice split out of a larger flower lot. */
function uniqueFlowerHeldLotId(state: FarmState, lotId: string): string {
  const used = new Set(state.inventory.map((candidate) => candidate.id));
  for (let index = 1; index <= 100_000; index += 1) {
    const candidate = `${lotId}-H${index}`;
    if (!used.has(candidate)) return candidate;
  }
  throw new RangeError(`no free held-lot id for ${lotId}`);
}

/**
 * Places a processed finished-good lot into a temperature-controlled holding
 * structure. Purpose: `finishedShelfLifeMultiplier` reads the holding
 * structure's temperature, so without a public placement the cold-chain
 * shelf-life leg was unreachable for processed lots. Owner: storage tools;
 * Sync: writes the same `coldHoldingStructureId` the multiplier reads and caps
 * a structure's finished-goods load at its published capacity.
 */
function holdFinishedGood(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
): ToolInvocationResult {
  const lotId = stringArg(input, 'lotId');
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { lotId, reason: 'inventory lot must exist' },
    };
  }
  if (!lot.productId.startsWith('processed_') || lot.unit !== 'kg') {
    return {
      state,
      code: 'NON_FINISHED_GOOD',
      data: {
        lotId,
        productId: lot.productId,
        unit: lot.unit,
        reason:
          'hold_finished_good accepts only processed finished-good lots in kg',
      },
    };
  }
  if (!Number.isFinite(lot.quantity) || lot.quantity <= 0) {
    return {
      state,
      code: 'INVALID_QUANTITY',
      data: {
        lotId,
        reason: 'only positive-quantity finished lots can be held',
      },
    };
  }
  const requestedStructureId = stringArgAny(
    input,
    'structureId',
    'structure_id',
  );
  const coldCandidates = state.structures.filter(
    (structure) =>
      structure.holdingTempC !== undefined &&
      Number.isFinite(structure.holdingTempC),
  );
  const assetFailed = (structure: StructureState): boolean => {
    const assetId = structure.infrastructureAssetId ?? structure.id;
    return (
      state.extendedSystems?.infrastructure?.assets.find(
        (candidate) => candidate.id === assetId,
      )?.failed === true
    );
  };
  let structure: StructureState | undefined;
  if (requestedStructureId.length > 0) {
    structure = coldCandidates.find(
      (candidate) => candidate.id === requestedStructureId,
    );
    if (structure === undefined) {
      return {
        state,
        code: 'UNKNOWN_STRUCTURE',
        data: {
          structureId: requestedStructureId,
          reason:
            'the structure does not exist or has no controlled holding temperature',
          enablingTool: 'build_structure',
        },
      };
    }
    if (
      structure.condition <= STRUCTURE_FAILED_CONDITION_PCT ||
      assetFailed(structure)
    ) {
      return {
        state,
        code: 'STRUCTURE_FAILED',
        data: {
          lotId,
          structureId: structure.id,
          reason: 'the cold-holding structure is not serviceable',
          enablingTool: 'repair_structure',
        },
      };
    }
  } else {
    structure = coldCandidates.find(
      (candidate) =>
        candidate.condition > STRUCTURE_FAILED_CONDITION_PCT &&
        !assetFailed(candidate),
    );
    if (structure === undefined) {
      return {
        state,
        code: 'PRECONDITION_FAILED',
        data: {
          lotId,
          reason: 'no serviceable cold-holding structure is available',
          enablingTool: 'build_structure',
        },
      };
    }
  }
  const usedKg = state.inventory.reduce(
    (total, candidate) =>
      total +
      (candidate.id !== lot.id &&
      candidate.coldHoldingStructureId === structure.id &&
      candidate.productId.startsWith('processed_') &&
      candidate.unit === 'kg'
        ? Math.max(0, candidate.quantity)
        : 0),
    0,
  );
  const capacityKg = Math.max(0, structure.capacity);
  if (usedKg + lot.quantity > capacityKg + 1e-9) {
    return {
      state,
      code: 'COOLER_FULL',
      data: {
        lotId,
        structureId: structure.id,
        capacityKg,
        usedKg,
        requestedKg: lot.quantity,
        remainingKg: Math.max(0, capacityKg - usedKg),
        enablingTool: 'get_storage_status',
      },
    };
  }
  const inventory = state.inventory.map((candidate) =>
    candidate.id === lotId
      ? { ...candidate, coldHoldingStructureId: structure.id }
      : candidate,
  );
  return {
    state: { ...state, inventory },
    code: 'OK',
    data: {
      action,
      lotId,
      structureId: structure.id,
      holdingTempC: structure.holdingTempC,
      capacityKg,
      heldKg: usedKg + lot.quantity,
      remainingKg: Math.max(0, capacityKg - usedKg - lot.quantity),
      enablingTool: 'get_value_added_status',
    },
  };
}

/**
 * Records the actual holding temperature of a stored egg lot. Purpose: the
 * Night cold-chain pass reads `storageQuality.holdingTempC`; without a live
 * writer the warm branch (7/14 day haircut/spoil) was unreachable.
 */
function holdEggs(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
): ToolInvocationResult {
  const lotId = stringArg(input, 'lotId');
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { lotId, reason: 'inventory lot must exist' },
    };
  }
  if (lot.productId !== 'eggs' || lot.unit !== 'egg') {
    return {
      state,
      code: 'NON_EGG_LOT',
      data: {
        lotId,
        unit: lot.unit,
        reason: 'hold_eggs accepts only egg lots in egg units',
        enablingTool: 'get_storage_status',
      },
    };
  }
  if (!Number.isFinite(lot.quantity) || lot.quantity <= 0) {
    return {
      state,
      code: 'INVALID_QUANTITY',
      data: { lotId, reason: 'only positive-quantity egg lots can be held' },
    };
  }
  const temperatureC = numberArg(
    input,
    'temperatureC',
    numberArg(input, 'holdingTempC', NaN),
  );
  if (
    !Number.isFinite(temperatureC) ||
    temperatureC < -30 ||
    temperatureC > 50
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        lotId,
        reason: 'temperatureC must be a finite physical reading',
      },
    };
  }
  const ambient = ambientProduceHoldingConditions(state, state.clock);
  const hasCoolingAsset =
    (state.extendedSystems?.postharvest?.lines ?? []).some(
      (line) =>
        (line.kind === 'hydro_cooler' || line.kind === 'forced_air_cooler') &&
        line.conditionPct > 20,
    ) ||
    (state.structures ?? []).some(
      (structure) =>
        structure.holdingTempC !== undefined &&
        Number.isFinite(structure.holdingTempC) &&
        structure.condition > 20,
    );
  if (
    ambient !== undefined &&
    temperatureC < ambient.temperatureC - 1 &&
    !hasCoolingAsset
  ) {
    return {
      state,
      code: 'COOLING_REQUIRED',
      data: {
        lotId,
        requestedTemperatureC: temperatureC,
        ambientTemperatureC: Math.round(ambient.temperatureC * 10) / 10,
        reason:
          'a cool egg hold below ambient requires an operational cooler or cold room',
        enablingTool: 'build_structure',
      },
    };
  }
  const quality: InventoryStorageQualityState = lot.storageQuality ?? {};
  return {
    state: {
      ...state,
      inventory: state.inventory.map((candidate) =>
        candidate.id === lotId
          ? {
              ...candidate,
              storageQuality: {
                ...quality,
                storedYearIndex:
                  quality.storedYearIndex ?? state.clock.yearIndex,
                storedDay: quality.storedDay ?? state.clock.day,
                holdingTempC: temperatureC,
              },
            }
          : candidate,
      ),
    },
    code: 'OK',
    data: {
      action,
      lotId,
      holdingTempC: temperatureC,
      safeStorageTempC: EGG_SAFE_STORAGE_TEMP_C,
      enablingTool: 'get_storage_status',
    },
  };
}

/**
 * Wet-into-dry and handling-class gate for a stored-lot transfer: the same
 * `binMixingDecision` the fresh-store path applies, so a move cannot blend
 * across moisture bins or oilseed/grain classes either.
 */
function transferMixingGate(
  state: FarmState,
  lot: InventoryLotState,
  toStructureId: string,
): { readonly code: string; readonly data: Record<string, unknown> } | null {
  const residents = state.inventory.filter(
    (candidate) =>
      candidate.storageStructureId === toStructureId && candidate.id !== lot.id,
  );
  const residentMoistures = residents.map(
    (candidate) => candidate.moisturePct ?? null,
  );
  const residentHandlingClasses = residents.map(
    (candidate) => candidate.storageQuality?.handlingClass ?? null,
  );
  const incomingHandlingClass = lot.storageQuality?.handlingClass ?? null;
  const mixing = binMixingDecision(
    lot.moisturePct ?? null,
    residentMoistures,
    undefined,
    incomingHandlingClass,
    residentHandlingClasses,
  );
  if (mixing.allowed) return null;
  return {
    code: mixing.code ?? 'BIN_MOISTURE_SPREAD',
    data: {
      lotId: lot.id,
      structureId: toStructureId,
      moisturePct: lot.moisturePct ?? null,
      residentMoistures,
      handlingClass: incomingHandlingClass,
      residentHandlingClasses,
      spreadPct: mixing.spreadPct,
      reason: mixing.detail,
    },
  };
}

function moveStorageLot(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
  context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const moveLotId = stringArg(input, 'lotId');
  const toStructureId =
    stringArg(input, 'structureId') ||
    stringArg(input, 'toStructureId') ||
    stringArg(input, 'destinationStructureId');
  const moveLot = state.inventory.find(
    (candidate) => candidate.id === moveLotId,
  );
  const destination = state.structures.find(
    (candidate) => candidate.id === toStructureId,
  );
  if (moveLot === undefined || destination === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        lotId: moveLotId,
        structureId: toStructureId,
        reason: 'inventory lot and storage structure must exist',
      },
    };
  }
  const rootMove = rootMoveResult(
    state,
    moveLot,
    destination,
    action,
    toStructureId,
  );
  if (rootMove !== null) return rootMove;
  // A bushel bin holds bushels: a produce lot in pounds (or any other
  // non-bushel lot the oilseed weight bridge does not cover) cannot enter it.
  if (
    destination.capacityUnit === 'bu' &&
    moveLot.unit !== 'bu' &&
    !isGrainWeightLot(moveLot)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        lotId: moveLotId,
        structureId: toStructureId,
        lotUnit: moveLot.unit,
        capacityUnit: destination.capacityUnit,
        reason: 'a bushel-capacity structure accepts only bushel lots',
        allowedCapacityUnits: [
          ...new Set(state.structures.map((entry) => entry.capacityUnit)),
        ],
      },
    };
  }
  if (destination.capacityUnit !== 'bu') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        structureId: toStructureId,
        reason: 'grain requires a bushel-capacity structure',
      },
    };
  }
  if (!Number.isFinite(destination.capacity) || destination.capacity < 0) {
    throw new RangeError('storage structure capacity is invalid');
  }
  // An oilseed lot is booked in pounds but a bin's capacity is bushels;
  // convert on the catalog test-weight basis so capacity is enforced in one
  // canonical unit, exactly as `store_grain` does.
  const oilseedLbPerBu = isGrainWeightLot(moveLot)
    ? grainWeightLbPerBushel(moveLot.productId)
    : undefined;
  const moveLotBushels =
    oilseedLbPerBu === undefined
      ? moveLot.quantity
      : moveLot.quantity / oilseedLbPerBu;
  // Re-homing is bin entry too: a lot that arrives without a storage record
  // gets the same stored date and handling class the fresh-store path stamps,
  // so the Night aging clock and the outlet handling reads start here.
  const moveProfile = context?.catalog?.grainHandling.profiles.find(
    (profile) =>
      profile.crop_id === moveLot.productId ||
      profile.crop_id === marketCrop(moveLot.productId),
  );
  const moveEntryQuality = storageQualityAtBinEntry(
    moveLot,
    moveProfile?.handling_class ?? 'grain',
    state.clock,
  );
  if (moveLot.storageStructureId === toStructureId) {
    const occupiedBu = binOccupancyBu(state.inventory, toStructureId);
    const completedMoveQuality =
      moveEntryQuality === undefined ||
      moveEntryQuality === moveLot.storageQuality
        ? undefined
        : moveEntryQuality;
    return {
      state:
        completedMoveQuality === undefined
          ? state
          : {
              ...state,
              inventory: state.inventory.map((candidate) =>
                candidate.id === moveLotId
                  ? { ...candidate, storageQuality: completedMoveQuality }
                  : candidate,
              ),
            },
      code: 'OK',
      data: {
        action,
        lotId: moveLotId,
        structureId: toStructureId,
        moved: false,
        storedBushels: moveLotBushels,
        occupiedBu,
        availableBu: storageCapacityAvailable(occupiedBu, destination.capacity),
      },
    };
  }
  const fromStructureId = moveLot.storageStructureId ?? null;
  const transferMixing = transferMixingGate(state, moveLot, toStructureId);
  if (transferMixing !== null) {
    return {
      state,
      code: transferMixing.code,
      data: { action, ...transferMixing.data },
    };
  }
  const occupiedBu = binOccupancyBu(state.inventory, toStructureId);
  const availableBu = storageCapacityAvailable(
    occupiedBu,
    destination.capacity,
  );
  if (moveLotBushels > availableBu) {
    // Overflow/hauling completion: the bin refuses the lot, and the
    // refusal carries the haul plan for the overflow — truckloads,
    // freight and the best ranked buyer — instead of a dead end.
    const overflowBu = moveLotBushels - availableBu;
    const overflowLoads = truckLoadsForBushels(
      overflowBu,
      haulBushelWeightLbForCrop(moveLot.productId),
    );
    const overflowRanked = rankHaulDestinations(
      state,
      context,
      moveLot.productId,
      overflowBu,
      typeof moveLot.moisturePct === 'number' ? moveLot.moisturePct : 15,
    );
    const overflowDest = overflowRanked[0]?.buyerId ?? 'elevator';
    return {
      state,
      code: 'UNSAFE_STORAGE',
      data: {
        action,
        lotId: moveLotId,
        structureId: toStructureId,
        movedFrom: fromStructureId,
        quantityBu: moveLotBushels,
        occupiedBu,
        availableBu,
        capacityShortfallBu: moveLotBushels - availableBu,
        ...storageCapacityWorkOrderBlock(STORAGE_WORK_ORDER_OPERATIONS.draw),
        overflowHaul: {
          overflowBu,
          truckLoads: overflowLoads,
          distanceKm: haulDistanceKm(overflowDest),
          freightCents: freightCostCents(
            haulDistanceKm(overflowDest),
            overflowLoads,
          ),
          suggestedDest: overflowDest,
          rankedDestinations: overflowRanked.map((offer) => ({
            buyerId: offer.buyerId,
            netRevenueCents: offer.netRevenueCents,
            basisCents: offer.basisCents,
            premiumCents: offer.premiumCents,
            queueWaitHours: offer.queueWaitHours,
          })),
        },
      },
    };
  }
  const transferred =
    oilseedLbPerBu === undefined
      ? transferGrainLot(
          state.inventory,
          moveLotId,
          toStructureId,
          destination.capacity,
        )
      : state.inventory.map((candidate) =>
          candidate.id === moveLotId
            ? { ...candidate, storageStructureId: toStructureId }
            : candidate,
        );
  // The physical lot keeps its quality through the move; the only record work
  // is completing a missing entry stamp, and the co-storage stamps of both
  // bins are stale because their membership changed.
  const moved = clearCoStorageStamps(
    transferred.map((candidate) =>
      candidate.id === moveLotId && moveEntryQuality !== undefined
        ? { ...candidate, storageQuality: moveEntryQuality }
        : candidate,
    ),
    [moveLot.storageStructureId, toStructureId],
  );
  const mateRiskIndexes = moveLot.coStoredMateRiskIndexes;
  const isolationOnceKey =
    mateRiskIndexes !== undefined && mateRiskIndexes.length > 0
      ? coStorageIsolationOnceKey(
          moveLot.id,
          state.clock.yearIndex,
          state.clock.day,
        )
      : undefined;
  const isolation =
    isolationOnceKey === undefined
      ? undefined
      : postOnceKeyedLedgerEntry(
          state.ledger,
          state.clock,
          `Co-storage isolation ${moveLot.id}`,
          [
            {
              accountId: 'labor',
              direction: 'debit',
              amountCents: CO_STORAGE_ISOLATION_COST_CENTS,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: CO_STORAGE_ISOLATION_COST_CENTS,
            },
          ],
          isolationOnceKey,
        );
  return {
    state: {
      ...state,
      inventory: [...moved],
      ...(isolation === undefined
        ? {}
        : {
            ledger: isolation.ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(isolation.ledger, 'cash'),
            },
          }),
    },
    code: 'OK',
    data: {
      action,
      lotId: moveLotId,
      structureId: toStructureId,
      moved: true,
      movedFrom: fromStructureId,
      storedBushels: moveLotBushels,
      occupiedBu: occupiedBu + moveLotBushels,
      remainingCapacityBu: availableBu - moveLotBushels,
      ...(isolation === undefined
        ? {}
        : {
            isolationCostCents: isolation.posted
              ? CO_STORAGE_ISOLATION_COST_CENTS
              : 0,
            isolationOnceKey,
            isolationPosted: isolation.posted,
          }),
    },
  };
}

function manageStagedPile(
  state: FarmState,
  input: Record<string, unknown>,
  action: 'cover_grain' | 'bait_pile',
): ToolInvocationResult {
  const lotId = stringArgAny(input, 'lotId', 'lot_id');
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { action, lotId, reason: 'inventory lot must exist' },
    };
  }
  if (
    !isStagedGrainLot(lot) ||
    !lotIsStagedOutdoor(lot, state.structures) ||
    lot.storageStructureId !== undefined
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        action,
        lotId,
        reason: 'only unstored grain or oilseed piles can be covered or baited',
      },
    };
  }
  const field = action === 'cover_grain' ? 'covered' : 'verminControlled';
  const rawValue =
    action === 'cover_grain'
      ? input['covered']
      : (input['verminControlled'] ?? input['controlled']);
  if (rawValue !== undefined && typeof rawValue !== 'boolean') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { action, field, reason: `${field} must be a boolean` },
    };
  }
  const desired = typeof rawValue === 'boolean' ? rawValue : true;
  const current =
    action === 'cover_grain'
      ? (lot.stagedExposure?.covered ?? false)
      : (lot.stagedExposure?.verminControlled ?? false);
  if (current === desired) {
    return {
      state,
      code: 'OK',
      data: {
        action,
        lotId,
        covered: lot.stagedExposure?.covered ?? false,
        verminControlled: lot.stagedExposure?.verminControlled ?? false,
        costCents: 0,
        ownerHours: 0,
        coverState: lot.stagedExposure?.covered ? 'covered' : 'uncovered',
        verminControlState: lot.stagedExposure?.verminControlled
          ? 'controlled'
          : 'uncontrolled',
      },
    };
  }
  const costCents =
    action === 'cover_grain'
      ? STAGE_COVER_COST_CENTS
      : STAGE_VERMIN_CONTROL_COST_CENTS;
  const ownerHours =
    action === 'cover_grain'
      ? STAGE_COVER_OWNER_HOURS
      : STAGE_VERMIN_CONTROL_OWNER_HOURS;
  if (state.finance.cashCents < costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        action,
        lotId,
        enablingTool: 'borrow_operating_line',
        requiredCents: costCents,
        availableCents: state.finance.cashCents,
      },
    };
  }
  const wellbeing = state.extendedSystems?.wellbeing;
  const workedHoursToday = wellbeing?.workedHoursToday ?? 0;
  const ownerHourCeiling = ownerDailyHourCeiling();
  if (
    wellbeing !== undefined &&
    workedHoursToday + ownerHours > ownerHourCeiling
  ) {
    return {
      state,
      code: 'OWNER_HOURS_EXCEEDED',
      data: {
        action,
        lotId,
        workedHoursToday,
        requestedHours: ownerHours,
        limitHours: ownerHourCeiling,
        maxHoursPerDay: ownerHourCeiling,
        enablingTool: 'advance_one_day',
      },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `${action === 'cover_grain' ? 'Stage cover' : 'Stage vermin control'} ${lotId}`,
    [
      {
        accountId: 'storage',
        direction: 'debit',
        amountCents: costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const prior = lot.stagedExposure;
  const nextExposure = {
    sinceYearIndex: prior?.sinceYearIndex ?? state.clock.yearIndex,
    sinceDay: prior?.sinceDay ?? state.clock.day,
    nightsPriced: prior?.nightsPriced ?? 0,
    covered: action === 'cover_grain' ? desired : (prior?.covered ?? false),
    verminControlled:
      action === 'bait_pile' ? desired : (prior?.verminControlled ?? false),
    ...(prior?.coveredYearIndex === undefined
      ? action === 'cover_grain'
        ? { coveredYearIndex: state.clock.yearIndex }
        : {}
      : { coveredYearIndex: prior.coveredYearIndex }),
    ...(prior?.coveredDay === undefined
      ? action === 'cover_grain'
        ? { coveredDay: state.clock.day }
        : {}
      : { coveredDay: prior.coveredDay }),
    ...(prior?.verminControlledYearIndex === undefined
      ? action === 'bait_pile'
        ? { verminControlledYearIndex: state.clock.yearIndex }
        : {}
      : {
          verminControlledYearIndex: prior.verminControlledYearIndex,
        }),
    ...(prior?.verminControlledDay === undefined
      ? action === 'bait_pile'
        ? { verminControlledDay: state.clock.day }
        : {}
      : { verminControlledDay: prior.verminControlledDay }),
    ...(prior?.inCart === true ? { inCart: true } : {}),
  };
  return {
    state: {
      ...state,
      inventory: state.inventory.map((candidate) =>
        candidate.id === lotId
          ? { ...candidate, stagedExposure: nextExposure }
          : candidate,
      ),
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      ...(wellbeing === undefined
        ? {}
        : {
            extendedSystems: {
              ...state.extendedSystems,
              wellbeing: {
                ...wellbeing,
                workedHoursToday: workedHoursToday + ownerHours,
              },
            },
          }),
    },
    code: 'OK',
    data: {
      action,
      lotId,
      covered: nextExposure.covered,
      verminControlled: nextExposure.verminControlled,
      costCents,
      ownerHours,
      coverState: nextExposure.covered ? 'covered' : 'uncovered',
      verminControlState: nextExposure.verminControlled
        ? 'controlled'
        : 'uncontrolled',
      coverMultiplier: nextExposure.covered ? 1 : 1.5,
      verminMultiplier: nextExposure.verminControlled ? 1 : 1.4,
    },
  };
}

function chargeGrainStore(
  state: FarmState,
  lotBushels: number,
):
  | {
      readonly ok: true;
      readonly ledger: FarmState['ledger'];
      readonly costCents: number;
      readonly ownerHours: number;
      readonly workedHoursToday: number;
    }
  | { readonly ok: false; readonly result: ToolInvocationResult } {
  const costCents = grainStorageHandlingCostCents(lotBushels);
  if (state.finance.cashCents < costCents) {
    return {
      ok: false,
      result: {
        state,
        code: 'INSUFFICIENT_FUNDS',
        data: {
          enablingTool: 'borrow_operating_line',
          requiredCents: costCents,
          availableCents: state.finance.cashCents,
        },
      },
    };
  }
  const wellbeing = state.extendedSystems?.wellbeing;
  const workedHoursToday = wellbeing?.workedHoursToday ?? 0;
  const ownerHourCeiling = ownerDailyHourCeiling();
  if (
    wellbeing !== undefined &&
    workedHoursToday + GRAIN_STORE_OWNER_HOURS > ownerHourCeiling
  ) {
    return {
      ok: false,
      result: {
        state,
        code: 'OWNER_HOURS_EXCEEDED',
        data: {
          workedHoursToday,
          requestedHours: GRAIN_STORE_OWNER_HOURS,
          limitHours: ownerHourCeiling,
          maxHoursPerDay: ownerHourCeiling,
          enablingTool: 'advance_one_day',
        },
      },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Grain bin handling ${lotBushels} bu`,
    [
      { accountId: 'storage', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return {
    ok: true,
    ledger,
    costCents,
    ownerHours: GRAIN_STORE_OWNER_HOURS,
    workedHoursToday,
  };
}

/** Every action `manage_storage` dispatches; the description and refusal share it. */
const MANAGE_STORAGE_ACTIONS = [
  'estimate',
  'prep_bin',
  'enter_bin',
  'dry',
  'dry_batch',
  'aerate',
  'move',
  'set_drying_temp',
  'build_dryer',
  'sell_dryer',
  'refuel_dryer',
  'repair_dryer',
  'hold_flowers',
  'set_cooler_setpoint',
  'hold_finished_good',
  'hold_eggs',
  'protect_clamp',
  'bait',
  'bait_pile',
  'cover_grain',
  'bin_prep_status',
  'clean_bin',
  'assign_bin_observer',
  'probe_bin',
] as const;

function estimateStorage(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
  context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  if (!MANAGE_STORAGE_ACTIONS.some((candidate) => candidate === action)) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { action, allowed: [...MANAGE_STORAGE_ACTIONS] },
    };
  }
  const bushels = numberArg(input, 'bushels', 0);
  const moisture = numberArg(input, 'moisturePct', 0);
  const cropId = stringArg(input, 'cropId');
  const temperatureC = input['temperatureC'];
  const handlingProfile = context?.catalog?.grainHandling.profiles.find(
    (profile) =>
      profile.crop_id === cropId || profile.crop_id === marketCrop(cropId),
  );
  const explicitMaxMoisture = Object.hasOwn(input, 'maxMoisturePct');
  const profileSafeMoisture = handlingProfile?.safe_storage_moisture_pct;
  const maxMoisture = explicitMaxMoisture
    ? numberArg(input, 'maxMoisturePct', 15)
    : (profileSafeMoisture?.min ?? 15);
  const maxMoistureSource = explicitMaxMoisture
    ? 'caller_supplied'
    : profileSafeMoisture === null || profileSafeMoisture === undefined
      ? 'generic_default'
      : 'user_supplied_provisional_profile_minimum';
  if (
    explicitMaxMoisture &&
    (typeof input['maxMoisturePct'] !== 'number' ||
      !Number.isFinite(input['maxMoisturePct']))
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'maxMoisturePct',
        reason: 'maxMoisturePct must be finite',
      },
    };
  }
  const wetHoldingWindowRequested = Object.hasOwn(input, 'temperatureC');
  if (
    wetHoldingWindowRequested &&
    (cropId.length === 0 ||
      typeof input['moisturePct'] !== 'number' ||
      !Number.isFinite(input['moisturePct']) ||
      typeof temperatureC !== 'number' ||
      !Number.isFinite(temperatureC))
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        reason:
          'cropId, finite moisturePct, and finite temperatureC are required for a wet-holding estimate',
      },
    };
  }
  const grainHandlingProfile =
    handlingProfile === undefined
      ? {
          status: 'unavailable',
          reason: `No supplied grain-handling profile for ${cropId}.`,
        }
      : {
          status: 'user_supplied_provisional',
          provenance:
            context?.catalog?.grainHandling.provenance ?? 'unavailable',
          profile: handlingProfile,
        };
  if (cropId.length > 0 && handlingProfile === undefined) {
    return {
      state,
      code: 'GRAIN_HANDLING_PROFILE_UNAVAILABLE',
      data: { grainHandlingProfile },
    };
  }
  if (
    cropId.length > 0 &&
    handlingProfile !== undefined &&
    handlingProfile.handling_class !== 'grain' &&
    handlingProfile.handling_class !== 'oilseed'
  ) {
    return {
      state,
      code: 'NON_GRAIN_STORAGE_PROFILE',
      data: {
        grainHandlingProfile,
        ...(handlingProfile.handling_class === 'root'
          ? { redirect: ['store_root_crop'] }
          : {}),
      },
    };
  }
  const estimate = estimateDrying(
    bushels,
    moisture,
    maxMoisture,
    dryingRateCentsPerBu(handlingProfile),
  );
  const fuelRateRange =
    handlingProfile?.propane_gal_per_bu_per_moisture_point ?? null;
  const cropFuelGallonsRange =
    fuelRateRange === null
      ? null
      : {
          min:
            estimate.inputQuantityBu *
            estimate.moisturePointsRemoved *
            fuelRateRange.min,
          max:
            estimate.inputQuantityBu *
            estimate.moisturePointsRemoved *
            fuelRateRange.max,
        };
  if (
    cropFuelGallonsRange !== null &&
    (!Number.isFinite(cropFuelGallonsRange.min) ||
      !Number.isFinite(cropFuelGallonsRange.max))
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'crop-specific fuel estimate exceeds finite range' },
    };
  }
  const bushelStorageCapacityBu = state.structures.reduce(
    (total, structure) => {
      if (structure.capacityUnit !== 'bu') return total;
      if (!Number.isFinite(structure.capacity) || structure.capacity < 0) {
        throw new RangeError(
          `structure ${structure.id} has invalid bushel capacity`,
        );
      }
      const capacity = total + structure.capacity;
      if (!Number.isFinite(capacity)) {
        throw new RangeError('bushel storage capacity exceeds finite range');
      }
      return capacity;
    },
    0,
  );
  const storedGrainBu = storedQuantityByUnit(state.inventory, 'bu');
  if (!Number.isFinite(storedGrainBu) || storedGrainBu < 0) {
    throw new RangeError('stored grain quantity is invalid');
  }
  const availableStorageBu = Math.max(
    0,
    bushelStorageCapacityBu - storedGrainBu,
  );
  const capacityShortfallBu = Math.max(
    0,
    estimate.outputQuantityBu - availableStorageBu,
  );
  const fitsStorage = capacityShortfallBu === 0;
  const moistureSafe = safeStorageMoisture(moisture, maxMoisture);
  const safe = moistureSafe && fitsStorage;
  const profileMoistureRange = handlingProfile?.typical_harvest_moisture_pct;
  const holdingHours = handlingProfile?.short_term_holding_hours;
  const holdingTemperature = handlingProfile?.short_term_holding_temperature_c;
  const wetHoldingWindow =
    wetHoldingWindowRequested &&
    handlingProfile !== undefined &&
    (handlingProfile.handling_class === 'grain' ||
      handlingProfile.handling_class === 'oilseed') &&
    holdingHours !== undefined &&
    holdingHours !== null &&
    holdingTemperature !== undefined &&
    holdingTemperature !== null &&
    profileMoistureRange !== undefined &&
    moisture >= profileMoistureRange.min &&
    moisture <= profileMoistureRange.max &&
    typeof temperatureC === 'number' &&
    temperatureC >= holdingTemperature.min &&
    temperatureC <= holdingTemperature.max
      ? {
          status: 'provisional',
          minSafeHours: holdingHours.min,
          maxSafeHours: holdingHours.max,
          temperatureRangeC: holdingTemperature,
          provenance: context?.catalog?.grainHandling.provenance,
        }
      : null;
  const estimatedDryingTempC = effectiveDryingAirTempC(
    asRecord(state.dryer),
    cropId.length > 0 ? cropId : undefined,
  );
  const predictedHeatDamageShare =
    cropId.length > 0
      ? cropHeatDamageShare(
          {
            dryingTempC: estimatedDryingTempC,
            moisturePct: moisture,
            exposureHours: estimate.dryingHours,
          },
          cropId,
        )
      : heatDamageShare({
          dryingTempC: estimatedDryingTempC,
          moisturePct: moisture,
          exposureHours: estimate.dryingHours,
        });
  return {
    state,
    code: safe ? 'OK' : 'UNSAFE_STORAGE',
    data: {
      dryingCostCents: estimate.dryingCostCents,
      fuelCostCents: dryerFuelCostCents(estimate.fuelGallons),
      totalCostCents:
        estimate.dryingCostCents + dryerFuelCostCents(estimate.fuelGallons),
      dryingRateSource: 'catalog-handling-profile',
      maxDryingAirTempC:
        cropId.length > 0
          ? maxDryingAirTempCForCrop(cropId)
          : MAX_DRYING_AIR_TEMP_C,
      dryingAirTemperatureC: estimatedDryingTempC,
      predictedHeatDamageShare,
      ...(input['rateCentsPerBu'] === undefined
        ? {}
        : { ignoredArgs: ['rateCentsPerBu'] }),
      driedBushels: estimate.outputQuantityBu,
      shrinkBushels: estimate.shrinkBushels,
      moisturePointsRemoved: estimate.moisturePointsRemoved,
      targetMoisturePct: estimate.targetMoisturePct,
      targetMoistureSource: maxMoistureSource,
      dryingHours: estimate.dryingHours,
      fuelGallons: estimate.fuelGallons,
      fuelGallonsSource: 'generic_provisional_dryer_baseline',
      fuelRateBand: dryingFuelRateBand(),
      commercialDryingFeeCents: commercialDryingFeeCents(
        estimate.inputQuantityBu,
        estimate.moisturePointsRemoved,
        commercialScheduleFromFeeBand(dryingRateCentsPerBu(handlingProfile), 0),
      ),
      commercialDryingAlternative: 'elevator_or_commercial',
      cropFuelGallonsRange,
      bushelStorageCapacityBu,
      storedGrainBu,
      availableStorageBu,
      capacityShortfallBu,
      moistureSafe,
      fitsStorage,
      safe,
      ...(cropId.length > 0 ? { grainHandlingProfile } : {}),
      ...(wetHoldingWindowRequested
        ? {
            wetHoldingWindow: wetHoldingWindow ?? {
              status: 'unavailable',
              reason:
                'No supplied wet-holding estimate covers this crop, moisture, and temperature.',
            },
          }
        : {}),
    },
  };
}

/**
 * Persists one validated dryer air-temperature setpoint for a crop batch.
 * The engine builder owns the bounds and the crop ceiling; this handler only
 * maps a caller action onto it and reports the applied value.
 */
function setDryingTemp(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
): ToolInvocationResult {
  if (state.dryer === undefined) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        action,
        reason: 'set_drying_temp requires an installed grain dryer',
        enablingTool: 'manage_storage',
        enablingAction: 'build_dryer',
      },
    };
  }
  const cropId = stringArgAny(input, 'cropId', 'crop_id', 'crop') || 'corn';
  const requested = numberArg(
    input,
    'temperatureC',
    numberArg(input, 'airTemperatureC', Number.NaN),
  );
  const allowOverCeiling = input['overCeiling'] === true;
  try {
    const result = setDryingAirTempC(state, cropId, requested, {
      allowOverCeiling,
    });
    return {
      state: result.state,
      code: 'OK',
      data: {
        action,
        cropId,
        dryerId: result.state.dryer?.id ?? null,
        airTemperatureC: result.airTemperatureC,
        maxDryingAirTempC: result.maxDryingAirTempC,
        capped: result.capped,
        created: result.created,
        overCeiling: result.overCeiling,
        predictedHeatDamageShare: result.predictedHeatDamageShare,
        enablingTool: 'manage_storage',
        enablingAction: 'dry',
      },
    };
  } catch (error) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        action,
        cropId,
        temperatureC: requested,
        reason: errorMessage(error),
      },
    };
  }
}

// @lat: [[tool-catalog#Tool catalog#Markets and logistics]]
// @lat: [[compliance-trade#Compliance and trade integrity#Food safety]]
/** Shared storage tool entries constant used across storage calculations. */
export const storageToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 25,
    tool: {
      name: 'manage_storage',
      domain: 'storage',
      action: 'manage',
      actions: MANAGE_STORAGE_ACTIONS,
      phase: 'M/A/E',
      description:
        'Manage grain storage: estimate, prep_bin, enter_bin, dry, dry_batch, aerate, move, set_drying_temp, build_dryer, sell_dryer, refuel_dryer, repair_dryer, hold_flowers, set_cooler_setpoint, hold_finished_good, hold_eggs, protect_clamp, bait, bait_pile, cover_grain, bin_prep_status, clean_bin, assign_bin_observer or probe_bin. Estimates drying/storage, reports crop profiles, refuses unsupported grain calculations, sets the persisted dryer air temperature, pays a priced dust sweep, covers or bait-controls an outdoor grain pile, assigns a hired worker as the standby observer for confined-space bin entry, and measures a bin’s oxygen atmosphere with a priced probe. hold_flowers accepts an optional quantity (positive integer <= lot.quantity) to cool a partial bunch lot when the whole lot exceeds cooler capacity, leaving the remainder unheld. set_cooler_setpoint writes a flower cooler holding temperature (1-8 C) and/or relative humidity (85-98 %) and reports the resulting daily operating cost. hold_finished_good places a processed_* kg lot in a serviceable temperature-controlled structure, extending its effective shelf life through the same holding-temperature multiplier the sale gate and Night pass read.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const action = stringArg(input, 'action') || 'estimate';
        if (action === 'prep_bin') return prepBin(state, input, action);
        if (action === 'cover_grain' || action === 'bait_pile') {
          return manageStagedPile(state, input, action);
        }
        if (action === 'assign_bin_observer') {
          return assignBinObserver(state, input, action);
        }
        if (action === 'bait') {
          const structureId = stringArgAny(
            input,
            'structureId',
            'structure_id',
          );
          const result = baitStoragePests(state, structureId, state.clock);
          return {
            state: result.state,
            code: result.baited ? 'OK' : 'PRECONDITION_FAILED',
            data: {
              action,
              structureId,
              baited: result.baited,
              costCents: result.costCents,
            },
          };
        }
        if (action === 'bin_prep_status') {
          return binPrepStatus(state, input, action);
        }
        if (action === 'clean_bin') {
          return cleanBin(state, input, action);
        }
        if (action === 'probe_bin') {
          return probeBin(state, input, action);
        }
        if (action === 'enter_bin') {
          return enterBin(state, input, action, context?.seed);
        }
        if (action === 'dry_batch' || action === 'dry') {
          return dryBatch(state, input, action, context);
        }
        if (action === 'set_drying_temp') {
          return setDryingTemp(state, input, action);
        }
        if (action === 'build_dryer') {
          return buildDryer(state, action);
        }
        if (action === 'sell_dryer') {
          return sellDryer(state, action);
        }
        if (action === 'aerate') {
          return aerateStorage(state, input, action, context?.seed);
        }
        if (action === 'hold_flowers') {
          return holdFlowers(state, input, action);
        }
        if (action === 'set_cooler_setpoint') {
          return setCoolerSetpoint(state, input, action);
        }
        if (action === 'hold_finished_good') {
          return holdFinishedGood(state, input, action);
        }
        if (action === 'hold_eggs') {
          return holdEggs(state, input, action);
        }
        if (action === 'protect_clamp') {
          return protectClampPaid(state, input, action);
        }
        if (action === 'refuel_dryer') {
          return refuelDryer(state, input, action);
        }
        if (action === 'repair_dryer') {
          return repairDryer(state, action);
        }
        if (action === 'move') {
          return moveStorageLot(state, input, action, context);
        }
        return estimateStorage(state, input, action, context);
      },
    },
  },
  {
    order: 26,
    tool: {
      name: 'store_grain',
      domain: 'storage',
      action: 'store',
      phase: 'M/A/E',
      description:
        'Assign a grain or oilseed inventory lot to an installed bushel-capacity structure.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const lotId = stringArg(input, 'lotId');
        const structureId = stringArg(input, 'structureId');
        const lot = state.inventory.find((candidate) => candidate.id === lotId);
        const structure = state.structures.find(
          (candidate) => candidate.id === structureId,
        );
        if (lot === undefined || structure === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId,
              structureId,
              reason: 'inventory lot and storage structure must exist',
            },
          };
        }
        if (failedStorageSpoilageFactor(state, structureId) > 1) {
          return {
            state,
            code: 'STRUCTURE_FAILED',
            data: {
              lotId,
              structureId,
              reason: 'the structure has a failed grain_bin/silo asset',
              enablingTool: 'repair_infrastructure_asset',
            },
          };
        }

        const handlingProfile = context?.catalog?.grainHandling.profiles.find(
          (profile) =>
            profile.crop_id === lot.productId ||
            profile.crop_id === marketCrop(lot.productId),
        );
        if (handlingProfile === undefined) {
          return {
            state,
            code: 'GRAIN_HANDLING_PROFILE_UNAVAILABLE',
            data: { cropId: lot.productId },
          };
        }
        const oilseedLbPerBu = isGrainWeightLot(lot)
          ? grainWeightLbPerBushel(lot.productId)
          : undefined;
        if (
          (lot.unit !== 'bu' && oilseedLbPerBu === undefined) ||
          (handlingProfile.handling_class !== 'grain' &&
            handlingProfile.handling_class !== 'oilseed')
        ) {
          return {
            state,
            code: 'NON_GRAIN_STORAGE_PROFILE',
            data: {
              cropId: lot.productId,
              unit: lot.unit,
              handlingClass: handlingProfile.handling_class,
            },
          };
        }
        // An oilseed lot is booked in pounds but a bin's capacity is bushels;
        // convert on the catalog test-weight basis so capacity is enforced in
        // one canonical unit.
        const lotBushels =
          oilseedLbPerBu === undefined
            ? lot.quantity
            : lot.quantity / oilseedLbPerBu;
        const bushelOccupancy = (inventory: typeof state.inventory) =>
          binOccupancyBu(inventory, structureId);
        if (structure.capacityUnit !== 'bu') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              structureId,
              reason: 'grain requires a bushel-capacity structure',
            },
          };
        }
        if (!Number.isFinite(structure.capacity) || structure.capacity < 0) {
          throw new RangeError('storage structure capacity is invalid');
        }
        if (!Number.isFinite(lot.quantity) || lot.quantity <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId,
              reason: 'only positive-quantity grain lots can be stored',
            },
          };
        }

        // Persisted storage record for this bin entry: the stored date and
        // handling class ride the lot from here to the Night pass and sale.
        const entryQuality = storageQualityAtBinEntry(
          lot,
          handlingProfile.handling_class,
          state.clock,
        );
        const occupiedBu = bushelOccupancy(state.inventory);
        const availableBu = storageCapacityAvailable(
          occupiedBu,
          structure.capacity,
        );
        if (lot.storageStructureId === structureId) {
          const completedEntryQuality =
            entryQuality === undefined || entryQuality === lot.storageQuality
              ? undefined
              : entryQuality;
          if (
            completedEntryQuality === undefined &&
            lot.stagedExposure === undefined
          ) {
            return {
              state,
              code: 'OK',
              data: {
                lotId,
                structureId,
                storedBushels: lotBushels,
                occupiedBu,
                availableBu,
              },
            };
          }
          return {
            state: {
              ...state,
              inventory: state.inventory.map((candidate) =>
                candidate.id === lotId
                  ? {
                      ...withoutStagedExposure(candidate),
                      ...(completedEntryQuality === undefined
                        ? {}
                        : { storageQuality: completedEntryQuality }),
                    }
                  : candidate,
              ),
            },
            code: 'OK',
            data: {
              lotId,
              structureId,
              storedBushels: lotBushels,
              occupiedBu,
              availableBu,
            },
          };
        }
        if (
          lot.storageStructureId !== undefined &&
          lot.storageStructureId !== structureId
        ) {
          // Stored-lot transfer: re-home the lot when the destination has
          // room, reusing the same destination capacity check as fresh stores.
          const fromStructureId = lot.storageStructureId;
          const transferMixing = transferMixingGate(state, lot, structureId);
          if (transferMixing !== null) {
            return {
              state,
              code: transferMixing.code,
              data: transferMixing.data,
            };
          }
          const transferOccupiedBu = bushelOccupancy(state.inventory);
          const transferAvailableBu = storageCapacityAvailable(
            transferOccupiedBu,
            structure.capacity,
          );
          if (lotBushels > transferAvailableBu) {
            return {
              state,
              code: 'UNSAFE_STORAGE',
              data: {
                lotId,
                structureId,
                movedFrom: fromStructureId,
                quantityBu: lotBushels,
                occupiedBu: transferOccupiedBu,
                availableBu: transferAvailableBu,
                capacityShortfallBu: lotBushels - transferAvailableBu,
                ...storageCapacityWorkOrderBlock(
                  STORAGE_WORK_ORDER_OPERATIONS.store,
                ),
              },
            };
          }
          const moved =
            oilseedLbPerBu === undefined
              ? transferGrainLot(
                  state.inventory,
                  lotId,
                  structureId,
                  structure.capacity,
                )
              : state.inventory.map((candidate) =>
                  candidate.id === lotId
                    ? { ...candidate, storageStructureId: structureId }
                    : candidate,
                );
          // The lot keeps its quality across the move; only the bin
          // membership changes, so stale co-storage stamps clear on both bins
          // and the storage record is completed if it was missing.
          const movedWithQuality = clearCoStorageStamps(
            moved.map((candidate) =>
              candidate.id === lotId
                ? {
                    ...withoutStagedExposure(candidate),
                    ...(entryQuality === undefined
                      ? {}
                      : { storageQuality: entryQuality }),
                  }
                : candidate,
            ),
            [fromStructureId, structureId],
          );
          const transferCharge = chargeGrainStore(state, lotBushels);
          if (!transferCharge.ok) return transferCharge.result;
          const transferWellbeing = state.extendedSystems?.wellbeing;
          return {
            state: {
              ...state,
              inventory: [...movedWithQuality],
              ledger: transferCharge.ledger,
              finance: {
                ...state.finance,
                cashCents: accountBalanceCents(transferCharge.ledger, 'cash'),
              },
              ...(transferWellbeing === undefined
                ? {}
                : {
                    extendedSystems: {
                      ...state.extendedSystems,
                      wellbeing: {
                        ...transferWellbeing,
                        workedHoursToday:
                          transferWellbeing.workedHoursToday +
                          transferCharge.ownerHours,
                      },
                    },
                  }),
            },
            code: 'OK',
            data: {
              lotId,
              structureId,
              movedFrom: fromStructureId,
              storedBushels: lotBushels,
              occupiedBu: occupiedBu + lotBushels,
              remainingCapacityBu: availableBu - lotBushels,
              handlingCostCents: transferCharge.costCents,
              ownerHours: transferCharge.ownerHours,
            },
          };
        }
        if (lotBushels > availableBu) {
          return {
            state,
            code: 'UNSAFE_STORAGE',
            data: {
              lotId,
              structureId,
              quantityBu: lotBushels,
              occupiedBu,
              availableBu,
              capacityShortfallBu: lotBushels - availableBu,
              ...storageCapacityWorkOrderBlock(
                STORAGE_WORK_ORDER_OPERATIONS.store,
              ),
            },
          };
        }

        if (
          lot.moisturePct !== undefined &&
          lot.moisturePct !== null &&
          (!Number.isFinite(lot.moisturePct) ||
            lot.moisturePct < 0 ||
            lot.moisturePct > 100)
        ) {
          throw new RangeError(`inventory lot ${lotId} has invalid moisture`);
        }
        // Wet-into-dry averaging gate: blending across moisture bins rots the
        // bin. Handling class is compared too, from the same persisted records:
        // an oilseed lot cannot quietly share a bin with grain (or vice versa).
        const residents = state.inventory.filter(
          (candidate) =>
            candidate.storageStructureId === structureId &&
            candidate.id !== lotId,
        );
        const residentMoistures = residents.map(
          (candidate) => candidate.moisturePct ?? null,
        );
        const residentHandlingClasses = residents.map(
          (candidate) => candidate.storageQuality?.handlingClass ?? null,
        );
        const incomingHandlingClass =
          entryQuality?.handlingClass ??
          lot.storageQuality?.handlingClass ??
          handlingProfile.handling_class;
        const mixing = binMixingDecision(
          lot.moisturePct ?? null,
          residentMoistures,
          undefined,
          incomingHandlingClass,
          residentHandlingClasses,
        );
        if (!mixing.allowed) {
          return {
            state,
            code: mixing.code ?? 'BIN_MOISTURE_SPREAD',
            data: {
              lotId,
              structureId,
              moisturePct: lot.moisturePct ?? null,
              residentMoistures,
              handlingClass: incomingHandlingClass,
              residentHandlingClasses,
              spreadPct: mixing.spreadPct,
              reason: mixing.detail,
            },
          };
        }
        const safeMoistureMaximum =
          handlingProfile.safe_storage_moisture_pct?.max;
        const holdingHours = handlingProfile.short_term_holding_hours;
        let wetHolding:
          | { readonly status: 'not_required' }
          | { readonly status: 'unavailable'; readonly reason: string }
          | {
              readonly status: 'tracked';
              readonly limitHours: number;
              readonly basis: 'conservative_profile_minimum';
            };
        let wetHoldingClock: {
          wetHoldingHours?: number;
          wetHoldingLimitHours?: number;
        } = {};
        if (typeof lot.moisturePct !== 'number') {
          wetHolding = {
            status: 'unavailable',
            reason: 'lot moisture is not recorded',
          };
        } else if (
          safeMoistureMaximum === undefined ||
          safeMoistureMaximum === null
        ) {
          wetHolding = {
            status: 'unavailable',
            reason: 'profile does not define a safe-storage moisture limit',
          };
        } else if (lot.moisturePct <= safeMoistureMaximum) {
          wetHolding = { status: 'not_required' };
        } else if (
          holdingHours === undefined ||
          holdingHours === null ||
          !Number.isFinite(holdingHours.min) ||
          holdingHours.min <= 0
        ) {
          wetHolding = {
            status: 'unavailable',
            reason: 'profile does not define a positive wet-holding window',
          };
        } else {
          const stamped = wetHoldingClockAtHarvest({
            moisturePct: lot.moisturePct,
            safeStorageMoisturePct: safeMoistureMaximum,
            shortTermHoldingHoursMin: holdingHours.min,
            // Bin entry continues the harvest clock; it must never reset the
            // hours a wet lot already accumulated in the field or wagon.
            initialHours: lot.wetHoldingHours ?? 0,
          });
          if (stamped !== undefined) wetHoldingClock = stamped;
          wetHolding = {
            status: 'tracked',
            limitHours: holdingHours.min,
            basis: 'conservative_profile_minimum',
          };
        }

        const storeCharge = chargeGrainStore(state, lotBushels);
        if (!storeCharge.ok) return storeCharge.result;
        const storeWellbeing = state.extendedSystems?.wellbeing;
        return {
          state: {
            ...state,
            inventory: state.inventory.map((candidate) =>
              candidate.id === lotId
                ? {
                    ...withoutStagedExposure(candidate),
                    storageStructureId: structureId,
                    ...(entryQuality === undefined
                      ? {}
                      : { storageQuality: entryQuality }),
                    ...wetHoldingClock,
                  }
                : candidate,
            ),
            ledger: storeCharge.ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(storeCharge.ledger, 'cash'),
            },
            ...(storeWellbeing === undefined
              ? {}
              : {
                  extendedSystems: {
                    ...state.extendedSystems,
                    wellbeing: {
                      ...storeWellbeing,
                      workedHoursToday:
                        storeWellbeing.workedHoursToday +
                        storeCharge.ownerHours,
                    },
                  },
                }),
          },
          code: 'OK',
          data: {
            lotId,
            structureId,
            storedBushels: lotBushels,
            occupiedBu: occupiedBu + lotBushels,
            remainingCapacityBu: availableBu - lotBushels,
            handlingCostCents: storeCharge.costCents,
            ownerHours: storeCharge.ownerHours,
            wetHolding,
          },
        };
      },
    },
  },
  /**
   * Root-cellar entry uses the shared `authorizeStorageEntry` confined-space
   * gate; temperature/RH and clamp regime are storage-quality inputs, not
   * personnel authorization, and no cellar-only incident effect is invented here.
   */
  {
    order: 26.5,
    tool: {
      name: 'store_root_crop',
      domain: 'storage',
      action: 'store_root_crop',
      phase: 'M/A/E',
      description:
        'Place a potato or sugar-beet lot in a ventilated root-storage structure. Root lots carry curing/storability quality and decay only at Night; capacity is in stored weight units (cwt or short tons). The cellar climate is derived from structure condition, outdoor weather and the ventilation setting, so caller temperatureC/relativeHumidityPct readings are ignored; the Night pass accelerates rot outside the catalog 4-10 C / 90-95% RH holding band and uses the 13-16 C cure band while curing. Optional clampCondition admits only observed warm/wet/frozen states and clampHoldDays (whole days 10-30, defaulting to the catalog holding window) sets the planned hold; a requested protected condition or frostProtection:true is ignored because clamp protection is the paid manage_storage protect_clamp action; an out-of-band hold is refused with INVALID_CLAMP_HOLD_DAYS.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          lotId: { type: 'string' },
          structureId: { type: 'string' },
          temperatureC: { type: 'number' },
          relativeHumidityPct: { type: 'number' },
          ventilationOn: { type: 'boolean' },
          ventilation_on: { type: 'boolean' },
          clampCondition: { type: 'string' },
          clampHoldDays: { type: 'number' },
          frostProtection: { type: 'boolean' },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const lotId = stringArg(input, 'lotId');
        const requestedStructureId = stringArg(input, 'structureId');
        const cellarTemperatureC = numberArg(input, 'temperatureC', NaN);
        const cellarHumidityPct = numberArg(input, 'relativeHumidityPct', NaN);
        const ventilationArg =
          input['ventilationOn'] ?? input['ventilation_on'];
        if (
          ventilationArg !== undefined &&
          typeof ventilationArg !== 'boolean'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { lotId, reason: 'ventilationOn must be a boolean' },
          };
        }
        const ventilationOn =
          typeof ventilationArg === 'boolean' ? ventilationArg : true;
        const hasCellarConditions =
          Number.isFinite(cellarTemperatureC) ||
          Number.isFinite(cellarHumidityPct);
        if (
          hasCellarConditions &&
          (!Number.isFinite(cellarTemperatureC) ||
            !Number.isFinite(cellarHumidityPct) ||
            cellarTemperatureC < -5 ||
            cellarTemperatureC > 40 ||
            cellarHumidityPct < 0 ||
            cellarHumidityPct > 100)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId,
              reason:
                'temperatureC and relativeHumidityPct must be finite physical readings',
            },
          };
        }
        const ignoredClimateArgs = hasCellarConditions
          ? [
              ...(Number.isFinite(cellarTemperatureC) ? ['temperatureC'] : []),
              ...(Number.isFinite(cellarHumidityPct)
                ? ['relativeHumidityPct']
                : []),
            ]
          : [];
        const clampConditionRaw = stringArg(input, 'clampCondition');
        if (
          clampConditionRaw.length > 0 &&
          !['protected', 'warm', 'wet', 'frozen'].includes(clampConditionRaw)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId,
              field: 'clampCondition',
              reason: 'clampCondition must be protected, warm, wet or frozen',
            },
          };
        }
        const frostProtectionRequested = input['frostProtection'] === true;
        const clampProtectionRequested =
          frostProtectionRequested || clampConditionRaw === 'protected';
        const observedClampCondition =
          clampConditionRaw === 'warm' ||
          clampConditionRaw === 'wet' ||
          clampConditionRaw === 'frozen'
            ? clampConditionRaw
            : undefined;
        const lot = state.inventory.find((candidate) => candidate.id === lotId);
        if (lot === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { lotId, reason: 'inventory lot must exist' },
          };
        }
        const profile = context?.catalog?.grainHandling.profiles.find(
          (candidate) => candidate.crop_id === lot.productId,
        );
        const catalogCrop =
          context?.catalog === undefined
            ? undefined
            : findCropDefinition(context.catalog.crops, lot.productId);
        if (
          profile === undefined ||
          profile.handling_class !== 'root' ||
          (catalogCrop !== undefined &&
            !catalogCrop.flags.includes('root_crop'))
        ) {
          return {
            state,
            code: 'NON_ROOT_CROP',
            data: {
              cropId: lot.productId,
              ...(catalogCrop === undefined
                ? {}
                : { rootCropFlag: catalogCrop.flags.includes('root_crop') }),
            },
          };
        }
        if (!isRootWeightUnit(lot.unit)) {
          return {
            state,
            code: 'INVALID_ROOT_UNIT',
            data: {
              lotId,
              unit: lot.unit,
              allowed: ['cwt', 't', 'short_ton'],
            },
          };
        }
        const quality = lot.storageQuality;
        if (
          quality === undefined ||
          quality.storability === undefined ||
          quality.storedYearIndex === undefined ||
          quality.storedDay === undefined
        ) {
          return {
            state,
            code: 'NO_ROOT_QUALITY',
            data: { lotId, reason: 'lot has no curing/storability record' },
          };
        }
        if (
          quality.handlingClass !== undefined &&
          quality.handlingClass !== 'root'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId,
              field: 'handlingClass',
              handlingClass: quality.handlingClass,
              expected: 'root',
              reason:
                'root storage requires the catalog root handling class; an inconsistent handling class is refused',
            },
          };
        }
        const clampCondition = observedClampCondition ?? quality.clampCondition;
        const clampProtectionBasis =
          clampCondition === 'protected'
            ? 'paid'
            : clampProtectionRequested
              ? 'caller-request-ignored'
              : 'unprotected';
        const ignoredClampArgs = [
          ...(frostProtectionRequested ? ['frostProtection'] : []),
          ...(clampConditionRaw === 'protected' ? ['clampCondition'] : []),
        ];
        // BDL-003: a clamp hold is only valid inside the catalog 10-30 day
        // window. The default derives from the published root holding window
        // (not the shorter soil-temperature curing window) so the clamp-hold
        // alert and the root-holding alert agree on the same lot.
        const clampHoldDaysRaw = numberArg(input, 'clampHoldDays', NaN);
        // The published holding window can fall outside the enforced 10-30 day
        // clamp band; only the default is clamped into the band, while an
        // explicit caller value is still refused if out.
        const clampHoldDays = Number.isFinite(clampHoldDaysRaw)
          ? clampHoldDaysRaw
          : Math.min(
              30,
              Math.max(10, Math.round(rootHoldingDays(lot.productId).days)),
            );
        if (
          !Number.isInteger(clampHoldDays) ||
          clampHoldDays < 10 ||
          clampHoldDays > 30
        ) {
          return {
            state,
            code: 'INVALID_CLAMP_HOLD_DAYS',
            data: {
              lotId,
              clampHoldDays,
              allowed: [10, 30],
              reason:
                'clampHoldDays must be a whole number of days from 10 to 30',
            },
          };
        }
        const lotCwt = rootQuantityCwt(lot.quantity, lot.unit);
        const structure = state.structures.find(
          (candidate) => candidate.id === requestedStructureId,
        );
        if (requestedStructureId.length > 0 && structure === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              structureId: requestedStructureId,
              reason: 'storage structure must exist',
              enablingTool: 'build_root_storage',
            },
          };
        }
        const resolved: RootStructureResolution =
          structure === undefined
            ? findOrCreateRootStructure(state, lot.id, lot.unit, lotCwt)
            : {
                ok: true,
                structure,
                state,
                created: false,
                costCents: 0,
              };
        if (!resolved.ok) {
          return { state, code: resolved.code, data: resolved.data };
        }
        const activeStructure = resolved.structure;
        const createdStructure = resolved.created;
        const workingState = resolved.state;
        if (!structureProvidesService(activeStructure)) {
          return {
            state: workingState,
            code: 'STRUCTURE_FAILED',
            data: {
              lotId,
              structureId: activeStructure.id,
              condition: activeStructure.condition,
              failedThresholdPct: STRUCTURE_FAILED_CONDITION_PCT,
              reason:
                'the root cellar is below the serviceable condition threshold',
              enablingTool: 'repair_structure',
            },
          };
        }
        if (activeStructure.capacityUnit !== lot.unit) {
          return {
            state: workingState,
            code: 'INVALID_ROOT_UNIT',
            data: {
              lotId,
              lotUnit: lot.unit,
              structureId: activeStructure.id,
              capacityUnit: activeStructure.capacityUnit,
              enablingTool: 'build_root_storage',
            },
          };
        }
        if (
          !Number.isFinite(activeStructure.capacity) ||
          activeStructure.capacity <= 0 ||
          !isRootWeightUnit(activeStructure.capacityUnit)
        ) {
          return {
            state: workingState,
            code: 'INVALID_ROOT_STRUCTURE',
            data: {
              structureId: activeStructure.id,
              capacityUnit: activeStructure.capacityUnit,
              enablingTool: 'build_root_storage',
            },
          };
        }
        const capacityCwt = rootQuantityCwt(
          activeStructure.capacity,
          activeStructure.capacityUnit,
        );
        const occupiedCwt = rootOccupancyCwt(
          workingState.inventory,
          activeStructure.id,
          lot.id,
        );
        if (occupiedCwt + lotCwt > capacityCwt) {
          return {
            state: workingState,
            code: 'CAPACITY_EXCEEDED',
            data: {
              occupiedCwt,
              quantityCwt: lotCwt,
              capacityCwt,
              capacityShortfallCwt: occupiedCwt + lotCwt - capacityCwt,
              storageOverflowBu: storageOverflowBu(
                rootCwtToBuEquivalent(occupiedCwt + lotCwt),
                rootCwtToBuEquivalent(capacityCwt),
              ),
              overflowBasis: 'derived bushel-equivalent at 60 lb/bu',
              enablingTool: 'build_root_storage',
            },
          };
        }
        const alreadyStored = lot.storageStructureId !== undefined;
        const harvestYearIndex =
          quality.harvestYearIndex ?? quality.storedYearIndex;
        const harvestDay = quality.harvestDay ?? quality.storedDay;
        // The holding/decay clock starts at cellaring, not at harvest: a lot
        // lifted 20 days before storage must not arrive already 20 days into
        // its root holding window.
        const storedYearIndex = alreadyStored
          ? quality.storedYearIndex
          : workingState.clock.yearIndex;
        const storedDay = alreadyStored
          ? quality.storedDay
          : workingState.clock.day;
        const derivedCellar = derivedRootCellarClimateForLot(
          { ...lot, storageQuality: { ...quality, ventilationOn } },
          workingState,
          workingState.clock,
          workingState.structures,
          lot.productId === 'potato' && (quality.curingDays ?? 0) > 0,
        );
        // Loading a root lot is paid work: one handling charge and owner
        // hours per fresh entry, idempotent for a lot already cellared.
        const loadCostCents = alreadyStored
          ? 0
          : rootStorageHandlingCostCents(lotCwt);
        const loadWellbeing = workingState.extendedSystems?.wellbeing;
        const loadWorkedHoursToday = loadWellbeing?.workedHoursToday ?? 0;
        const loadOwnerHourCeiling = ownerDailyHourCeiling();
        if (
          !alreadyStored &&
          loadCostCents > workingState.finance.cashCents
        ) {
          return {
            state: workingState,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              lotId,
              requiredCents: loadCostCents,
              availableCents: workingState.finance.cashCents,
              enablingTool: 'borrow_operating_line',
            },
          };
        }
        if (
          !alreadyStored &&
          loadWellbeing !== undefined &&
          loadWorkedHoursToday + ROOT_STORE_LOAD_OWNER_HOURS >
            loadOwnerHourCeiling
        ) {
          return {
            state: workingState,
            code: 'OWNER_HOURS_EXCEEDED',
            data: {
              lotId,
              workedHoursToday: loadWorkedHoursToday,
              requestedHours: ROOT_STORE_LOAD_OWNER_HOURS,
              limitHours: loadOwnerHourCeiling,
              maxHoursPerDay: loadOwnerHourCeiling,
              enablingTool: 'advance_one_day',
            },
          };
        }
        const loadLedger =
          alreadyStored || loadCostCents <= 0
            ? undefined
            : postLedgerEntry(
                workingState.ledger,
                workingState.clock,
                `Root store load ${lot.id} ${lotCwt} cwt`,
                [
                  {
                    accountId: 'labor',
                    direction: 'debit',
                    amountCents: loadCostCents,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: loadCostCents,
                  },
                ],
              );
        const chargedState =
          loadLedger === undefined
            ? workingState
            : {
                ...workingState,
                ledger: loadLedger,
                finance: {
                  ...workingState.finance,
                  cashCents: accountBalanceCents(loadLedger, 'cash'),
                },
              };
        const staffedState =
          alreadyStored || loadWellbeing === undefined
            ? chargedState
            : {
                ...chargedState,
                extendedSystems: {
                  ...chargedState.extendedSystems,
                  wellbeing: {
                    ...loadWellbeing,
                    workedHoursToday:
                      loadWorkedHoursToday + ROOT_STORE_LOAD_OWNER_HOURS,
                  },
                },
              };
        const potatoHoldingAdvisory = potatoStorageHoldingWindow(lot);
        return {
          state: {
            ...staffedState,
            inventory: workingState.inventory.map((candidate) =>
              candidate.id === lot.id
                ? {
                    ...candidate,
                    storageStructureId: activeStructure.id,
                    storageQuality: {
                      ...quality,
                      storedYearIndex,
                      storedDay,
                      ...(harvestYearIndex === undefined
                        ? {}
                        : { harvestYearIndex }),
                      ...(harvestDay === undefined ? {} : { harvestDay }),
                      ...(observedClampCondition === undefined
                        ? {}
                        : { clampCondition: observedClampCondition }),
                      clampHoldDays,
                      ventilationOn,
                    },
                  }
                : candidate,
            ),
          },
          code: 'OK',
          data: {
            lotId,
            structureId: activeStructure.id,
            createdStructure,
            cropId: lot.productId,
            quantityCwt: lotCwt,
            capacityCwt,
            storability: quality.storability,
            curingDays: quality.curingDays,
            ...(potatoHoldingAdvisory === undefined
              ? {}
              : { potatoHoldingWindow: potatoHoldingAdvisory }),
            storedYearIndex,
            storedDay,
            clampCondition: clampCondition ?? null,
            clampProtectionBasis,
            clampHoldDays,
            ventilationOn,
            loadCostCents,
            ownerHours: alreadyStored ? 0 : ROOT_STORE_LOAD_OWNER_HOURS,
            ...(ignoredClampArgs.length > 0 || ignoredClimateArgs.length > 0
              ? { ignoredArgs: [...ignoredClampArgs, ...ignoredClimateArgs] }
              : {}),
            cellarTemperatureC: derivedCellar.temperatureC,
            cellarHumidityPct: derivedCellar.relativeHumidityPct,
            climateSource: derivedCellar.source,
            storageTemperatureC: profile.safe_storage_temperature_c,
            storageHumidityPct: profile.safe_storage_relative_humidity_pct,
            ...(profile.cure_temperature_c === undefined &&
            profile.cure_relative_humidity_pct === undefined &&
            profile.cure_days === undefined
              ? {}
              : {
                  cure: {
                    temperatureC: profile.cure_temperature_c ?? null,
                    relativeHumidityPct:
                      profile.cure_relative_humidity_pct ?? null,
                    days: profile.cure_days ?? null,
                    curingDays: quality.curingDays ?? null,
                  },
                }),
            handlingNotes: profile.handling_notes,
            deliverySlots: [
              ...new Set(
                context?.catalog?.markets.channels
                  .filter((channel) => channel.crop_ids.includes(lot.productId))
                  .flatMap((channel) => [...channel.delivery_slots]) ?? [],
              ),
            ],
          },
        };
      },
    },
  },
  {
    order: 26.6,
    tool: {
      name: 'hold_produce',
      domain: 'storage',
      action: 'hold_produce',
      phase: 'M/A/E',
      description:
        'Record the actual temperature and relative humidity of a fresh-produce holding lot. The catalog cool window prices rot and chilling injury at Night; caller price or grade claims are ignored.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const lotId = stringArg(input, 'lotId');
        const lot = state.inventory.find((candidate) => candidate.id === lotId);
        if (lot === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { lotId, reason: 'inventory lot must exist' },
          };
        }
        const profile = produceHoldingProfileForCrop(lot.productId);
        if (profile === undefined) {
          return {
            state,
            code: 'NON_PRODUCE_CROP',
            data: { cropId: lot.productId },
          };
        }
        const temperatureC = numberArg(input, 'temperatureC', NaN);
        const humidityPct = numberArg(
          input,
          'relativeHumidityPct',
          numberArg(input, 'humidityPct', NaN),
        );
        if (
          !Number.isFinite(temperatureC) ||
          temperatureC < -30 ||
          temperatureC > 50 ||
          !Number.isFinite(humidityPct) ||
          humidityPct < 0 ||
          humidityPct > 100
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason:
                'temperatureC and relativeHumidityPct must be finite physical readings',
            },
          };
        }
        // A cool hold below ambient air requires an operational cooling asset
        // (a postharvest cooler line or a cold room). Without one the lot sits
        // at ambient weather; a caller cannot declare the catalog optimum free.
        const ambient = ambientProduceHoldingConditions(state, state.clock);
        const hasCoolingAsset =
          (state.extendedSystems?.postharvest?.lines ?? []).some(
            (line) =>
              (line.kind === 'hydro_cooler' ||
                line.kind === 'forced_air_cooler') &&
              line.conditionPct > 20,
          ) ||
          (state.structures ?? []).some(
            (structure) =>
              structure.holdingTempC !== undefined &&
              Number.isFinite(structure.holdingTempC) &&
              structure.condition > 20,
          );
        if (
          ambient !== undefined &&
          temperatureC < ambient.temperatureC - 1 &&
          !hasCoolingAsset
        ) {
          return {
            state,
            code: 'COOLING_REQUIRED',
            data: {
              lotId,
              cropId: lot.productId,
              requestedTemperatureC: temperatureC,
              ambientTemperatureC: Math.round(ambient.temperatureC * 10) / 10,
              reason:
                'a cool hold below ambient requires an operational hydro/forced-air cooler or cold room',
              enablingTool: 'build_postharvest_line',
            },
          };
        }
        const previous = lot.storageQuality;
        const holdingHours =
          previous?.storedYearIndex === undefined ||
          previous.storedDay === undefined
            ? 0
            : (state.clock.yearIndex - previous.storedYearIndex) * 365 +
              (state.clock.day - previous.storedDay);
        const outcome = produceHoldingLoss({
          profile,
          holdingHours: Math.max(0, holdingHours) * 24,
          temperatureC,
          relativeHumidityPct: humidityPct,
        });
        const quality = {
          ...previous,
          cropId: lot.productId,
          handlingClass: 'produce' as const,
          storability: previous?.storability ?? 1,
          storedYearIndex: previous?.storedYearIndex ?? state.clock.yearIndex,
          storedDay: previous?.storedDay ?? state.clock.day,
          holdingTempC: temperatureC,
          holdingRhPct: humidityPct,
          storageLossPct: previous?.storageLossPct ?? 0,
        };
        return {
          state: {
            ...state,
            inventory: state.inventory.map((candidate) =>
              candidate.id === lotId
                ? { ...candidate, storageQuality: quality }
                : candidate,
            ),
          },
          code: 'OK',
          data: {
            lotId,
            cropId: lot.productId,
            holdingTempC: temperatureC,
            holdingRhPct: humidityPct,
            safeTemperatureC: profile.safe_storage_temperature_c,
            safeRelativeHumidityPct: profile.safe_storage_relative_humidity_pct,
            holdingWindowHours: profile.short_term_holding_hours,
            projectedLossPct: outcome.lossPct,
            projectedGrade: outcome.grade,
            basis:
              'catalog produce holding profile; conditions recorded, not caller-priced',
          },
        };
      },
    },
  },
  {
    order: 26.7,
    tool: {
      name: 'configure_root_store',
      domain: 'storage',
      action: 'configure_root_store',
      phase: 'M/A/E',
      description:
        'Set the forced-ventilation state of a stored root lot and report its derived cellar climate. Temperature and humidity are derived from structure condition, weather and the ventilation switch; caller temperatureC/relativeHumidityPct readings are validated but ignored. Caller grades and prices are ignored.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          lotId: { type: 'string' },
          temperatureC: { type: 'number' },
          holdingTempC: { type: 'number' },
          relativeHumidityPct: { type: 'number' },
          humidityPct: { type: 'number' },
          ventilationOn: { type: 'boolean' },
          ventilation_on: { type: 'boolean' },
          clampCondition: { type: 'string' },
          frostProtection: { type: 'boolean' },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const lotId = stringArg(input, 'lotId');
        const lot = state.inventory.find((candidate) => candidate.id === lotId);
        if (lot === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { lotId, reason: 'inventory lot must exist' },
          };
        }
        if (!isRootWeightUnit(lot.unit)) {
          return {
            state,
            code: 'INVALID_ROOT_UNIT',
            data: { lotId, unit: lot.unit, allowed: ['cwt', 't', 'short_ton'] },
          };
        }
        const quality = lot.storageQuality;
        if (quality === undefined || quality.storability === undefined) {
          return {
            state,
            code: 'NO_ROOT_QUALITY',
            data: { lotId, reason: 'lot has no curing/storability record' },
          };
        }
        const profile = context?.catalog?.grainHandling.profiles.find(
          (candidate) =>
            candidate.crop_id === lot.productId &&
            candidate.handling_class === 'root',
        );
        if (profile === undefined) {
          return {
            state,
            code: 'NON_ROOT_CROP',
            data: { cropId: lot.productId },
          };
        }
        const temperatureC = numberArg(
          input,
          'temperatureC',
          numberArg(input, 'holdingTempC', NaN),
        );
        const relativeHumidityPct = numberArg(
          input,
          'relativeHumidityPct',
          numberArg(input, 'humidityPct', NaN),
        );
        if (
          (Number.isFinite(temperatureC) &&
            (temperatureC < -30 || temperatureC > 50)) ||
          (Number.isFinite(relativeHumidityPct) &&
            (relativeHumidityPct < 0 || relativeHumidityPct > 100))
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId,
              reason:
                'temperatureC and relativeHumidityPct must be physical readings',
            },
          };
        }
        const ventilationArg =
          input['ventilationOn'] ?? input['ventilation_on'];
        if (
          ventilationArg !== undefined &&
          typeof ventilationArg !== 'boolean'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { lotId, reason: 'ventilationOn must be a boolean' },
          };
        }
        const ventilationOn =
          typeof ventilationArg === 'boolean'
            ? ventilationArg
            : (quality.ventilationOn ?? true);
        const clampConditionRaw = stringArg(input, 'clampCondition');
        const frostProtectionRequested = input['frostProtection'] === true;
        const ignoredClimateArgs = [
          ...(Number.isFinite(temperatureC) ? ['temperatureC'] : []),
          ...(Number.isFinite(relativeHumidityPct)
            ? ['relativeHumidityPct']
            : []),
        ];
        const ignoredProtectionArgs = [
          ...(frostProtectionRequested ? ['frostProtection'] : []),
          ...(clampConditionRaw.length > 0 ? ['clampCondition'] : []),
        ];
        const safeTemperatureC = profile.safe_storage_temperature_c;
        const safeRelativeHumidityPct =
          profile.safe_storage_relative_humidity_pct;
        // Caller readings are ignored: the effective climate is derived from
        // the structure condition, weather and the ventilation switch.
        const derivedCellar = derivedRootCellarClimateForLot(
          { ...lot, storageQuality: { ...quality, ventilationOn } },
          state,
          state.clock,
          state.structures,
          lot.productId === 'potato' &&
            (quality.cureElapsedDays ?? 0) < (quality.curingDays ?? 0),
        );
        const effectiveTemperatureC = derivedCellar.temperatureC;
        const effectiveRelativeHumidityPct = derivedCellar.relativeHumidityPct;
        const outOfBand =
          (safeTemperatureC !== null &&
            (effectiveTemperatureC < safeTemperatureC.min ||
              effectiveTemperatureC > safeTemperatureC.max)) ||
          (safeRelativeHumidityPct !== null &&
            (effectiveRelativeHumidityPct <
              safeRelativeHumidityPct.min ||
              effectiveRelativeHumidityPct >
                safeRelativeHumidityPct.max)) ||
          !ventilationOn;
        return {
          state: {
            ...state,
            inventory: state.inventory.map((candidate) =>
              candidate.id === lotId
                ? {
                    ...candidate,
                    storageQuality: {
                      ...quality,
                      ventilationOn,
                    },
                  }
                : candidate,
            ),
          },
          code: 'OK',
          data: {
            lotId,
            cropId: lot.productId,
            holdingTempC: effectiveTemperatureC,
            holdingRhPct: effectiveRelativeHumidityPct,
            climateSource: derivedCellar.source,
            ventilationOn,
            safeTemperatureC,
            safeRelativeHumidityPct,
            withinCatalogBand: !outOfBand,
            ...(ignoredProtectionArgs.length > 0 ||
            ignoredClimateArgs.length > 0
              ? {
                  ignoredArgs: [
                    ...ignoredProtectionArgs,
                    ...ignoredClimateArgs,
                  ],
                  enablingTool: 'manage_storage',
                  protectionNote:
                    'clamp protection is the paid manage_storage action=protect_clamp path; temperature and humidity are derived from structure, weather and ventilation',
                }
              : {}),
            ...(outOfBand
              ? {
                  alert: {
                    code: 'ROOT_STORAGE_SETTING_OUT_OF_BAND',
                    severity: 'medium',
                    enablingTool: 'sell_spot',
                  },
                }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 26.8,
    tool: {
      name: 'dispose_refused_lot',
      domain: 'storage',
      action: 'dispose_refused_lot',
      phase: 'M/A/E',
      description:
        'Lawfully dispose of a refused or unsound inventory lot at the published zero-value disposal cost. The single paid path for rotted produce and other UNSOUND_LOT stock when no sale outlet will accept it.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const lotId = stringArg(input, 'lotId');
        const disposed = disposeRefusedLot(state, lotId, state.clock);
        if (!disposed.ok) {
          return {
            state,
            code: disposed.code,
            data: {
              lotId,
              reason:
                disposed.code === 'NO_SUCH_LOT'
                  ? 'inventory lot must exist'
                  : 'only a refused or unsound lot can be disposed here',
            },
          };
        }
        return {
          state: disposed.state,
          code: 'OK',
          data: disposed.data,
        };
      },
    },
  },
];
