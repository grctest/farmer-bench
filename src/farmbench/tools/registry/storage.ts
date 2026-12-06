/** Defines agent tools for grain storage, drying, and inventory handling. */
import { findCropDefinition } from '../../catalog/crops.ts';
import { ToolInputError } from '../../core/errors.ts';
import { performBinEntry } from '../../engine/bin-entry.ts';
import {
  grainGradeAfterDrying,
  grainMoistureBandsForCrop,
  isOilseedWeightLot,
  oilseedLbPerBushel,
  potatoHoldingProfile,
  produceHoldingLoss,
  produceHoldingProfileForCrop,
  protectClampLot,
} from '../../engine/crop-quality.ts';
import {
  aerateGrainLot,
  CO_STORAGE_ISOLATION_COST_CENTS,
  coStorageIsolationOnceKey,
  type DryerState,
  dryGrainLot,
  dryingHeatDamageApplies,
  effectiveDryingAirTempC,
  estimateDrying,
  MAX_DRYING_AIR_TEMP_C,
  PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR,
  planDryerBatch,
  safeStorageMoisture,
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
import { haulReservedQuantity } from '../../engine/market-sale-paths.ts';
import { fuelDeliveryCostCents } from '../../engine/fuel-pricing.ts';
import {
  failedStorageSpoilageFactor,
  flowerCoolerCapacityGate,
  flowerCoolerLoadBunches,
  flowerCoolingGate,
} from '../../engine/infrastructure-assets.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from '../../engine/ledger.ts';
import { marketCrop } from '../../engine/markets.ts';
import { ORG_OWNER_ID } from '../../engine/delegation.ts';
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
  fundRootStore,
  isRootWeightUnit,
  nextRootStructureId,
  ROOT_STORE_BUILD_OWNER_HOURS,
  rootCwtToBuEquivalent,
  rootOccupancyCwt,
  rootQuantityCwt,
  rootQuantityFromCwt,
  rootStoreBuildQuoteCents,
  storageAirForDay,
  storageCapacityAvailable,
  storageOverflowBu,
  storagePestExposure,
  storedQuantityByUnit,
  storedQuantityInStructure,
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
import { assertBinEntryInput, dryingHeatShare } from './infrastructure.ts';
import { haulDistanceKm, rankHaulDestinations } from './logistics.ts';

/** Provisional single-shift dryer operating window (hours) per dry_batch call. */
const PROVISIONAL_DRYER_AVAILABLE_HOURS = 10;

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

export function potatoStorageHoldingWindow(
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

const AERATION_FAN_COST_CENTS_PER_HOUR = 120;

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
    return { state, code: 'VALIDATION_ERROR', data: { lotId, reason: 'inventory lot must exist' } };
  }
  const quality = lot.storageQuality;
  if (quality === undefined || quality.storability === undefined) {
    return { state, code: 'NO_ROOT_QUALITY', data: { lotId, reason: 'lot has no curing/storability record' } };
  }
  if (quality.clampCondition === 'protected') {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: { lotId, reason: 'clamp already protected', enablingTool: 'configure_root_store' },
    };
  }
  const costCents = Math.max(1, Math.min(10_000, Math.round(PROTECT_CLAMP_COST_CENTS)));
  if (!Number.isSafeInteger(costCents) || costCents <= 0) {
    return { state, code: 'VALIDATION_ERROR', data: { lotId, costCents } };
  }
  if (state.finance.cashCents < costCents) {
    return { state, code: 'INSUFFICIENT_FUNDS', data: { lotId, requiredCents: costCents } };
  }
  const protectedLot = protectClampLot(lot);
  const ledger = postLedgerEntry(state.ledger, state.clock, `Protect clamp ${lotId}`, [
    { accountId: 'storage', direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  return {
    state: {
      ...state,
      inventory: state.inventory.map((candidate) =>
        candidate.id === lotId ? protectedLot : candidate,
      ),
      ledger,
      finance: { ...state.finance, cashCents: accountBalanceCents(ledger, 'cash') },
    },
    code: 'OK',
    data: {
      action,
      lotId,
      costCents,
      storability: protectedLot.storageQuality?.storability ?? null,
      clampCondition: 'protected',
    },
  };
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
      readonly code:
        | 'INSUFFICIENT_CASH'
        | 'NO_OPERATOR'
        | 'VALIDATION_ERROR';
      readonly data: Record<string, unknown>;
    };

/** Finds a root-capacity structure with room, or funds one from catalog truth. */
function findOrCreateRootStructure(
  state: FarmState,
  lotId: string,
  lotUnit: string,
  lotCwt: number,
): RootStructureResolution {
  const existing = state.structures.find((structure) => {
    if (structure.capacityUnit !== lotUnit) return false;
    if (!Number.isFinite(structure.capacity) || structure.capacity <= 0) {
      return false;
    }
    return (
      rootOccupancyCwt(state.inventory, structure.id, lotId) + lotCwt <=
      rootQuantityCwt(structure.capacity, structure.capacityUnit)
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
  const capacityCwt = Math.max(1_000, Math.ceil(lotCwt * 2));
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
  if (
    wellbeing !== undefined &&
    workedHoursToday + ROOT_STORE_BUILD_OWNER_HOURS > 16
  ) {
    return {
      ok: false,
      code: 'NO_OPERATOR',
      data: {
        lotId,
        workedHoursToday,
        requestedHours: ROOT_STORE_BUILD_OWNER_HOURS,
        limitHours: 16,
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
const PROVISIONAL_DRYER_FUEL_LITRES_PER_BU = 0.02;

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

/** Litres in one US gallon, used only to price a metered propane burn. */
const LITRES_PER_US_GALLON = 3.785411784;

/** Prices a metered dryer fuel burn with the shared delivered-fuel authority. */
function dryerFuelCostCents(fuelGallons: number): number {
  const litres = Math.round(fuelGallons * LITRES_PER_US_GALLON);
  return litres > 0 ? fuelDeliveryCostCents(litres) : 0;
}

/** True when a persisted dryer is serviced and able to run a batch. */
function dryerIsServiced(dryer: FarmState['dryer']): boolean {
  if (dryer === undefined) return true;
  return (
    dryer.outOfService !== true &&
    (dryer.conditionPct === undefined || dryer.conditionPct > 0)
  );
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
  if (
    structure.lastBinPrepYearIndex === state.clock.yearIndex &&
    structure.lastBinPrepDay !== undefined &&
    Number.isSafeInteger(structure.lastBinPrepDay)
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
        baited: structure.binBaited ?? true,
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
  const occupiedBu = storedQuantityInStructure(state.inventory, structureId);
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
  if (input['baited'] !== undefined && typeof input['baited'] !== 'boolean') {
    throw new ToolInputError('baited must be a boolean');
  }
  const baited = typeof input['baited'] === 'boolean' ? input['baited'] : true;
  if (state.finance.cashCents < BIN_PREP_COST_CENTS) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        requiredCents: BIN_PREP_COST_CENTS,
        availableCents: state.finance.cashCents,
      },
    };
  }
  const wellbeing = state.extendedSystems?.wellbeing;
  const workedHoursToday = wellbeing?.workedHoursToday ?? 0;
  if (wellbeing !== undefined && workedHoursToday + BIN_PREP_OWNER_HOURS > 16) {
    return {
      state,
      code: 'NO_OPERATOR',
      data: {
        workedHoursToday,
        requestedHours: BIN_PREP_OWNER_HOURS,
        limitHours: 16,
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
        cashCents: state.finance.cashCents - BIN_PREP_COST_CENTS,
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
  const safety = assertBinEntryInput(state, input);
  const air = storageAirForDay({}, storageWeather(state, seed));
  const result = performBinEntry(state, input, air, state.clock, safety);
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
        enablingTool: 'activate_work_order or cancel_work_order',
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
        enablingTool: 'repair_dryer',
        reason: 'the persisted dryer is out of service or at zero condition',
      },
    };
  }
  const targetMoisturePct = Object.hasOwn(input, 'targetMoisturePct')
    ? numberArg(input, 'targetMoisturePct', 15)
    : (cropHandlingProfile?.safe_storage_moisture_pct?.min ?? 15);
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
  const dryingTempC = effectiveDryingAirTempC(asRecord(persistedDryer));
  const plan = planDryerBatch(
    lot.quantity,
    moisturePct,
    targetMoisturePct,
    dryer,
    availableHours,
  );
  const heatShare = dryingHeatDamageApplies(
    moisturePct - targetMoisturePct,
    moisturePct,
    lot.heatDamageApplied,
  )
    ? dryingHeatShare(moisturePct, plan.dryingHours, dryingTempC)
    : 0;
  // Optional destination gate: drying into a named bin cannot overfill it or
  // leave the lot above the profile's safe storage moisture.
  const structureId =
    typeof input['structureId'] === 'string' ? input['structureId'] : undefined;
  if (structureId !== undefined) {
    const destination = state.structures.find(
      (structure) => structure.id === structureId,
    );
    const used = storedQuantityInStructure(state.inventory, structureId);
    const own = lot.storageStructureId === structureId ? lot.quantity : 0;
    const available = storageCapacityAvailable(
      used - own,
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
    const dried = dryGrainLot(lot, targetMoisturePct, rateCentsPerBu);
    // Whole-bushel accounting: state quantities must stay safe
    // integers, so the dried lot rounds to the nearest bushel with
    // value re-priced at the lot's pre-dry unit price.
    const dryUnitPrice = lot.quantity > 0 ? lot.valueCents / lot.quantity : 0;
    const driedQuantity = Math.round(dried.lot.quantity);
    const driedLot = {
      ...dried.lot,
      quantity: driedQuantity,
      valueCents: Math.round(dryUnitPrice * driedQuantity),
      grade: grainGradeAfterDrying(
        lot.grade,
        dried.lot.moisturePct ?? targetMoisturePct,
        lot.productId === 'sorghum'
          ? grainMoistureBandsForCrop(lot.productId).safeMaxPct
          : undefined,
      ),
    };
    const gradedLot =
      heatShare > 0
        ? {
            ...driedLot,
            valueCents: Math.round(driedLot.valueCents * (1 - heatShare)),
            grade: 'heat_damaged',
            heatDamageShare: heatShare,
            heatDamageApplied: {
              tempC: dryingTempC,
              share: heatShare,
              moisturePct,
            },
          }
        : driedLot;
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
          enablingTool: 'refuel_generator',
        },
      };
    }
    const fuelCostCents =
      persistedDryer === undefined ? 0 : dryerFuelCostCents(fuelGallons);
    const totalCents = dried.costCents + fuelCostCents;
    if (totalCents > 0 && state.finance.cashCents < totalCents) {
      return {
        state,
        code: 'INSUFFICIENT_FUNDS',
        data: {
          requiredCents: totalCents,
          availableCents: state.finance.cashCents,
        },
      };
    }
    let ledger = state.ledger;
    if (dried.costCents > 0) {
      ledger = postLedgerEntry(ledger, state.clock, `Dry grain lot ${lotId}`, [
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
      ]);
    }
    if (fuelCostCents > 0) {
      ledger = postLedgerEntry(
        ledger,
        state.clock,
        `Dry grain fuel ${lotId}`,
        dryerFuelLedgerLines(fuelCostCents),
      );
    }
    return {
      state: {
        ...state,
        inventory: state.inventory.map((candidate) =>
          candidate.id === lotId ? gradedLot : candidate,
        ),
        finance: {
          ...state.finance,
          cashCents: state.finance.cashCents - totalCents,
        },
        ledger,
      },
      code: 'OK',
      data: {
        action,
        lotId,
        costCents: dried.costCents,
        ...dried.estimate,
        quantityBu: driedQuantity,
        requestedBu: plan.requestedBu,
        acceptedBu: plan.acceptedBu,
        overflowBu: plan.overflowBu,
        capacityBuPerHour: dryer.capacityBuPerHour,
        availableHours: plan.availableHours,
        dryingTempC,
        maxDryingAirTempC: MAX_DRYING_AIR_TEMP_C,
        dryingTempSource: 'persisted_dryer_state',
        heatDamageShare: heatShare,
        fuelGallons,
        fuelCostCents,
        fuelRateSource: 'calibrated_drying_band',
        rateSource: 'catalog-handling-profile',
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
        enablingTool: 'refuel_generator',
      },
    };
  }
  const fuelCostCents =
    persistedDryer === undefined ? 0 : dryerFuelCostCents(fuelGallons);
  const totalCents = partial.costCents + fuelCostCents;
  if (totalCents > 0 && state.finance.cashCents < totalCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        requiredCents: totalCents,
        availableCents: state.finance.cashCents,
      },
    };
  }
  let cappedLedger = state.ledger;
  if (partial.costCents > 0) {
    cappedLedger = postLedgerEntry(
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
    );
  }
  if (fuelCostCents > 0) {
    cappedLedger = postLedgerEntry(
      cappedLedger,
      state.clock,
      `Dry grain fuel ${lotId}`,
      dryerFuelLedgerLines(fuelCostCents),
    );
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
                plan.acceptedBu * Math.max(0, 1 - heatShare)),
          )
        : Math.round(unitPrice * mergedQuantity),
    grade: grainGradeAfterDrying(
      lot.grade,
      mergedMoisturePct,
      lot.productId === 'sorghum'
        ? grainMoistureBandsForCrop(lot.productId).safeMaxPct
        : undefined,
    ),
  };
  const heatMergedLot =
    heatShare > 0
      ? {
          ...mergedLot,
          grade: 'heat_damaged',
          heatDamageShare: heatShare,
          heatDamageApplied: {
            tempC: dryingTempC,
            share: heatShare,
            moisturePct,
          },
        }
      : mergedLot;
  return {
    state: {
      ...state,
      inventory: state.inventory.map((candidate) =>
        candidate.id === lotId ? heatMergedLot : candidate,
      ),
      finance: {
        ...state.finance,
        cashCents: state.finance.cashCents - totalCents,
      },
      ledger: cappedLedger,
    },
    code: 'CAPACITY_EXCEEDED',
    data: {
      action,
      lotId,
      costCents: partial.costCents,
      ...partial.estimate,
      requestedBu: plan.requestedBu,
      acceptedBu: plan.acceptedBu,
      overflowBu: plan.overflowBu,
      driedAcceptedBu: partial.estimate.outputQuantityBu,
      mergedQuantityBu: mergedQuantity,
      capacityBuPerHour: dryer.capacityBuPerHour,
      availableHours: plan.availableHours,
      dryingTempC,
      maxDryingAirTempC: MAX_DRYING_AIR_TEMP_C,
      dryingTempSource: 'persisted_dryer_state',
      heatDamageShare: heatShare,
      fuelGallons,
      fuelCostCents,
      fuelRateSource: 'calibrated_drying_band',
      rateSource: 'catalog-handling-profile',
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
  const air = storageAirForDay(input, storageWeather(state, seed));
  const result = aerateGrainLot(
    state,
    {
      lotId: stringArg(input, 'lotId'),
      airTemperatureC: air.airTemperatureC,
      airflowHours: numberArg(input, 'airflowHours', 24),
      exchangeRatePerHour: numberArg(input, 'exchangeRatePerHour', 0.1),
      fanCostCentsPerHour: AERATION_FAN_COST_CENTS_PER_HOUR,
      relativeHumidityPct: air.relativeHumidityPct,
    },
    state.clock,
  );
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
          ...([
            'airTemperatureC',
            'grainTemperatureC',
            'relativeHumidityPct',
          ].filter((key) => input[key] !== undefined).length > 0
            ? {
                ignoredArgs: [
                  'airTemperatureC',
                  'grainTemperatureC',
                  'relativeHumidityPct',
                ].filter((key) => input[key] !== undefined),
              }
            : {}),
        },
      }
    : { state, code: result.code, data: {} };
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
        enablingTool: 'hold_flowers',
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
  const cooling = flowerCoolingGate(state);
  if (!cooling.ok) {
    return {
      state,
      code: cooling.code,
      data: { lotId, ...cooling.data, enablingTool: 'hold_flowers' },
    };
  }
  const alreadyHeld = lot.storageStructureId === cooling.structureId;
  const capacity = alreadyHeld
    ? null
    : flowerCoolerCapacityGate(state, lot.quantity, cooling.structureId);
  if (capacity !== null && !capacity.ok) {
    return { state, code: capacity.code, data: { lotId, ...capacity.data } };
  }
  const heldBunches =
    capacity === null
      ? flowerCoolerLoadBunches(state, cooling.structureId)
      : capacity.heldBunches + capacity.acceptedBunches;
  const remainingBunches = Math.max(0, cooling.capacityBunches - heldBunches);
  const holdingTempC = cooling.holdingTempC;
  const holdingRhPct = cooling.holdingRhPct;
  const ignoredArgs = [
    'holdingTempC',
    'temperatureC',
    'holdingRhPct',
    'relativeHumidityPct',
    'grade',
    'priceCents',
  ].filter((key) => input[key] !== undefined);
  const quality: InventoryStorageQualityState = lot.storageQuality ?? {};
  return {
    state: {
      ...state,
      inventory: state.inventory.map((candidate) =>
        candidate.id === lotId
          ? {
              ...candidate,
              storageStructureId: cooling.structureId,
              storageQuality: {
                ...quality,
                cropId: quality.cropId ?? lot.productId,
                handlingClass: FLOWER_HANDLING_CLASS,
                holdingTempC,
                holdingRhPct,
                ...(quality.storedYearIndex === undefined
                  ? { storedYearIndex: state.clock.yearIndex }
                  : {}),
                ...(quality.storedDay === undefined
                  ? { storedDay: state.clock.day }
                  : {}),
              },
            }
          : candidate,
      ),
    },
    code: 'OK',
    data: {
      action,
      lotId,
      unit: lot.unit,
      handlingClass: FLOWER_HANDLING_CLASS,
      structureId: cooling.structureId,
      bunchCapacity: cooling.capacityBunches,
      heldBunches,
      remainingBunches,
      holdingTempC,
      holdingRhPct,
      holdingSource: 'cooler',
      flowerGrade: quality.flowerQuality?.grade ?? lot.grade ?? null,
      enablingTool: 'get_storage_status',
      ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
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
  if (moveLot.storageStructureId === toStructureId) {
    const occupiedBu = storedQuantityInStructure(
      state.inventory,
      toStructureId,
    );
    return {
      state,
      code: 'OK',
      data: {
        action,
        lotId: moveLotId,
        structureId: toStructureId,
        moved: false,
        storedBushels: moveLot.quantity,
        occupiedBu,
        availableBu: storageCapacityAvailable(occupiedBu, destination.capacity),
      },
    };
  }
  const fromStructureId = moveLot.storageStructureId ?? null;
  const occupiedBu = storedQuantityInStructure(state.inventory, toStructureId);
  const availableBu = storageCapacityAvailable(
    occupiedBu,
    destination.capacity,
  );
  if (moveLot.quantity > availableBu) {
    // Overflow/hauling completion: the bin refuses the lot, and the
    // refusal carries the haul plan for the overflow — truckloads,
    // freight and the best ranked buyer — instead of a dead end.
    const overflowBu = moveLot.quantity - availableBu;
    const overflowLoads = truckLoadsForBushels(overflowBu);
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
        quantityBu: moveLot.quantity,
        occupiedBu,
        availableBu,
        capacityShortfallBu: moveLot.quantity - availableBu,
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
  const moved = transferGrainLot(
    state.inventory,
    moveLotId,
    toStructureId,
    destination.capacity,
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
      storedBushels: moveLot.quantity,
      occupiedBu: occupiedBu + moveLot.quantity,
      remainingCapacityBu: availableBu - moveLot.quantity,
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

function estimateStorage(
  state: FarmState,
  input: Record<string, unknown>,
  action: string,
  context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const allowedActions = [
    'estimate',
    'prep_bin',
    'enter_bin',
    'dry',
    'dry_batch',
    'aerate',
    'move',
  ] as const;
  if (!allowedActions.some((candidate) => candidate === action)) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { action, allowed: [...allowedActions] },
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
    throw new ToolInputError('maxMoisturePct must be finite');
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
    throw new ToolInputError(
      'cropId, finite moisturePct, and finite temperatureC are required for a wet-holding estimate',
    );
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
    throw new RangeError('crop-specific fuel estimate exceeds finite range');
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
  return {
    state,
    code: safe ? 'OK' : 'UNSAFE_STORAGE',
    data: {
      dryingCostCents: estimate.dryingCostCents,
      dryingRateSource: 'catalog-handling-profile',
      maxDryingAirTempC: MAX_DRYING_AIR_TEMP_C,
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

// @lat: [[tool-catalog#Tool catalog#Markets and logistics]]
/** Shared storage tool entries constant used across storage calculations. */
export const storageToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 25,
    tool: {
      name: 'manage_storage',
      domain: 'storage',
      action: 'manage',
      phase: 'M/A/E',
      description:
        'Estimate grain drying and storage, report crop profiles or refuse unsupported grain calculations, and assign an available hired worker as the named standby observer for confined-space bin entry.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const action = stringArg(input, 'action') || 'estimate';
        if (action === 'prep_bin') return prepBin(state, input, action);
        if (action === 'assign_bin_observer') {
          return assignBinObserver(state, input, action);
        }
        if (action === 'bait') {
          const structureId = stringArgAny(input, 'structureId', 'structure_id');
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
        if (action === 'enter_bin') {
          return enterBin(state, input, action, context?.seed);
        }
        if (action === 'dry_batch' || action === 'dry') {
          return dryBatch(state, input, action, context);
        }
        if (action === 'aerate') {
          return aerateStorage(state, input, action, context?.seed);
        }
        if (action === 'hold_flowers') {
          return holdFlowers(state, input, action);
        }
        if (action === 'protect_clamp') {
          return protectClampPaid(state, input, action);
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
        const oilseedLbPerBu = isOilseedWeightLot(lot)
          ? oilseedLbPerBushel(lot.productId)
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
          inventory.reduce((total, candidate) => {
            if (candidate.storageStructureId !== structureId) return total;
            const basis =
              isOilseedWeightLot(candidate) && candidate.id !== lotId
                ? oilseedLbPerBushel(candidate.productId)
                : undefined;
            return (
              total +
              (basis === undefined
                ? candidate.quantity
                : candidate.quantity / basis)
            );
          }, 0);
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

        const occupiedBu = bushelOccupancy(state.inventory);
        const availableBu = storageCapacityAvailable(
          occupiedBu,
          structure.capacity,
        );
        if (lot.storageStructureId === structureId) {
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
        if (
          lot.storageStructureId !== undefined &&
          lot.storageStructureId !== structureId
        ) {
          // Stored-lot transfer: re-home the lot when the destination has
          // room, reusing the same destination capacity check as fresh stores.
          const fromStructureId = lot.storageStructureId;
          const occupiedBu = bushelOccupancy(state.inventory);
          const availableBu = storageCapacityAvailable(
            occupiedBu,
            structure.capacity,
          );
          if (lotBushels > availableBu) {
            return {
              state,
              code: 'UNSAFE_STORAGE',
              data: {
                lotId,
                structureId,
                movedFrom: fromStructureId,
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
          return {
            state: {
              ...state,
              inventory: [...moved],
            },
            code: 'OK',
            data: {
              lotId,
              structureId,
              movedFrom: fromStructureId,
              storedBushels: lotBushels,
              occupiedBu: occupiedBu + lotBushels,
              remainingCapacityBu: availableBu - lotBushels,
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
        // Wet-into-dry averaging gate: blending across moisture bins rots the bin.
        const residentMoistures = state.inventory
          .filter(
            (candidate) =>
              candidate.storageStructureId === structureId &&
              candidate.id !== lotId,
          )
          .map((candidate) => candidate.moisturePct ?? null);
        const mixing = binMixingDecision(
          lot.moisturePct ?? null,
          residentMoistures,
        );
        if (!mixing.allowed) {
          return {
            state,
            code: 'BIN_MOISTURE_SPREAD',
            data: {
              lotId,
              structureId,
              moisturePct: lot.moisturePct ?? null,
              residentMoistures,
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
          });
          if (stamped !== undefined) wetHoldingClock = stamped;
          wetHolding = {
            status: 'tracked',
            limitHours: holdingHours.min,
            basis: 'conservative_profile_minimum',
          };
        }

        return {
          state: {
            ...state,
            inventory: state.inventory.map((candidate) =>
              candidate.id === lotId
                ? {
                    ...candidate,
                    storageStructureId: structureId,
                    ...wetHoldingClock,
                  }
                : candidate,
            ),
          },
          code: 'OK',
          data: {
            lotId,
            structureId,
            storedBushels: lotBushels,
            occupiedBu: occupiedBu + lotBushels,
            remainingCapacityBu: availableBu - lotBushels,
            wetHolding,
          },
        };
      },
    },
  },
  /**
   * F-08-02 scope-out: `authorizeStorageEntry` in infrastructure-assets is the
   * shared confined-space personnel gate (oxygen, crusted load, harness,
   * standby observer and dust). Root-cellar entry uses that same gate and has
   * no cellar-specific incident writer or live caller here; temperature/RH and
   * clamp regime are storage-quality inputs, not personnel authorization. A
   * bounded cellar-only incident effect would need a live entry-action caller,
   * so none is invented in this tool.
   */
  {
    order: 26.5,
    tool: {
      name: 'store_root_crop',
      domain: 'storage',
      action: 'store_root_crop',
      phase: 'M/A/E',
      description:
        'Place a potato or sugar-beet lot in a ventilated root-storage structure. Root lots carry curing/storability quality and decay only at Night; capacity is in stored weight units (cwt or short tons). Optional temperatureC and relativeHumidityPct record the actual cellar conditions; the Night pass accelerates potato rot outside the catalog 4-10 C / 90-95% RH band. Optional clampCondition (or frostProtection:true) and clampHoldDays (whole days 10-30, defaulting to the lot curing window) set the persisted clamp regime; an out-of-band hold is refused with INVALID_CLAMP_HOLD_DAYS.',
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
        const clampConditionRaw = stringArg(input, 'clampCondition');
        const clampCondition: 'protected' | 'warm' | 'wet' | 'frozen' =
          input['frostProtection'] === true
            ? 'protected'
            : clampConditionRaw.length === 0
              ? 'protected'
              : (clampConditionRaw as 'protected' | 'warm' | 'wet' | 'frozen');
        if (!['protected', 'warm', 'wet', 'frozen'].includes(clampCondition)) {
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
        // BDL-003: a clamp hold is only valid inside the catalog 10-30 day
        // window. The default is the catalog curing window already stamped on
        // the lot; a caller cannot book a shorter or longer hold silently.
        const clampHoldDaysRaw = numberArg(input, 'clampHoldDays', NaN);
        const clampHoldDays = Number.isFinite(clampHoldDaysRaw)
          ? clampHoldDaysRaw
          : (quality.curingDays ?? 14);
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
        const storedYearIndex = quality.storedYearIndex;
        const storedDay = quality.storedDay;
        const potatoHoldingAdvisory = potatoStorageHoldingWindow(lot);
        return {
          state: {
            ...workingState,
            inventory: workingState.inventory.map((candidate) =>
              candidate.id === lot.id
                ? {
                    ...candidate,
                    storageStructureId: activeStructure.id,
                    storageQuality: {
                      ...quality,
                      storedYearIndex,
                      storedDay,
                      clampCondition,
                      clampHoldDays,
                      ventilationOn,
                      ...(hasCellarConditions
                        ? {
                            holdingTempC: cellarTemperatureC,
                            holdingRhPct: cellarHumidityPct,
                          }
                        : {}),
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
            clampCondition,
            clampHoldDays,
            ventilationOn,
            ...(hasCellarConditions
              ? {
                  cellarTemperatureC,
                  cellarHumidityPct,
                }
              : {}),
            storageTemperatureC: profile.safe_storage_temperature_c,
            storageHumidityPct: profile.safe_storage_relative_humidity_pct,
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
          throw new ToolInputError(
            'temperatureC and relativeHumidityPct must be finite physical readings',
          );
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
        'Correct the recorded temperature, relative humidity and forced-ventilation state of a stored root lot. Readings come from the agent but are validated against the catalog holding band and priced by the authoritative Night decay path; caller grades and prices are ignored.',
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
          !Number.isFinite(temperatureC) ||
          temperatureC < -30 ||
          temperatureC > 50 ||
          !Number.isFinite(relativeHumidityPct) ||
          relativeHumidityPct < 0 ||
          relativeHumidityPct > 100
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
        const safeTemperatureC = profile.safe_storage_temperature_c;
        const safeRelativeHumidityPct =
          profile.safe_storage_relative_humidity_pct;
        const outOfBand =
          (safeTemperatureC !== null &&
            (temperatureC < safeTemperatureC.min ||
              temperatureC > safeTemperatureC.max)) ||
          (safeRelativeHumidityPct !== null &&
            (relativeHumidityPct < safeRelativeHumidityPct.min ||
              relativeHumidityPct > safeRelativeHumidityPct.max)) ||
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
                      holdingTempC: temperatureC,
                      holdingRhPct: relativeHumidityPct,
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
            holdingTempC: temperatureC,
            holdingRhPct: relativeHumidityPct,
            ventilationOn,
            safeTemperatureC,
            safeRelativeHumidityPct,
            withinCatalogBand: !outOfBand,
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
];
