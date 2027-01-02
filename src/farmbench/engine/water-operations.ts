/**
 * Water operations: frost-night arming, stock-water rounds, pivot upkeep and
 * controlled drainage. All state is optional; absent seams are inert.
 */

import { uniqueNoticeId } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import {
  applyPlaybookAssetEffect,
  INCIDENT_PLAYBOOKS,
} from './emergency-response.ts';
import { winterRationForHousing } from './grazing.ts';
import { infrastructureKindFactor } from './infrastructure-assets.ts';
import { STRUCTURE_FAILED_CONDITION_PCT } from './infrastructure-service.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from './ledger.ts';
import { waterFreezeFraction } from './livestock-reserves.ts';
import { frostBufferC } from './protected-cultivation.ts';
import type { FarmState, HerdState } from './state/types.ts';
import type { IrrigationEventState } from './state/water-state.ts';
import { setOutletBlocked } from './tile-drainage.ts';
import {
  SPILL_REPORT_THRESHOLD_QUANTITY,
  spillReportable,
} from './waste-system.ts';
import {
  BURST_PIPE_REPAIR_COST_CENTS,
  BURST_REPAIR_WINDOW_DAYS,
  burstActive,
  clearBurstFromField,
  cropDayOrdinal,
  FROST_PROTECTION_COST_CENTS,
  FROST_PROTECTION_FORECAST_BUFFER_C,
  FROST_TENDER_CROPS,
  frostGuardActiveOn,
  frostHardinessForCrop,
  frostProtectionOutcome,
  hasIrrigationSystem,
  LITRES_PER_ACRE_MM,
  PIVOT_MAINTAINED_UNIFORMITY_PCT,
} from './water-rights.ts';
import {
  dailyWeather,
  type FrostHarvestGate,
  fieldWeatherProfileForField,
  frostHardinessForRunDay,
  frostHarvestGate,
  weatherForField,
  weatherForRunDay,
} from './weather.ts';

// @lat: [[land-water#Land, leases, and water#Water operations]]
declare module './state/field-state.ts' {
  interface FieldState {
    /** Last day a frost guard was resolved on the field. */
    readonly frostGuardSurvivalFactor?: number;
    /**
     * Persisted burst-spill markers stamped when a repaired burst is cleared
     * with containment: the released volume, whether it met the reporting
     * threshold, and the crop-year day containment was recorded.
     */
    readonly burstSpillVolumeL?: number;
    readonly burstSpillReportable?: boolean;
    readonly burstSpillContainedYearIndex?: number;
    readonly burstSpillContainedDay?: number;
  }
}

/** Provisional cleanup cost posted when a burst pipe is cleared with containment. */
export const BURST_SPILL_CLEANUP_COST_CENTS = 8_000;

/** Provisional estimated water released by one burst pipe (estimate/low). */
export const BURST_SPILL_VOLUME_L = 2_000;

/** Cost of one pivot service call. */
export const PIVOT_SERVICE_COST_CENTS = 6_000;
/** Frost buffer added by an armed protection night, in degrees C. */
export const FROST_GUARD_BUFFER_C = 3;
/**
 * Cost of a frost-protection night (fan/fuel/labour).
 * Purpose: the arming debit and the advisory outcome must share one price.
 * Owner: engine/water-rights.ts owns and defines it; this module re-exports
 * the authority for its existing callers. Sync: never declare a second literal.
 */
export { FROST_PROTECTION_COST_CENTS };
/** Uniformity gain from one service, percentage points. */
export const PIVOT_SERVICE_GAIN = 8;
export const TROUGH_HEATER_COST_CENTS = 3_500;
/** Nightly pumping energy for one installed trough heater (utilities/cash). */
export const TROUGH_HEATER_NIGHTLY_ENERGY_CENTS = 150;
/** Published per-litre pumping fee charged when a herd water reserve is filled. */
export const STOCK_WATER_PUMPING_CENTS_PER_L = 1;
/** Paid ice-breaking labour when a stock-water round finds a frozen trough. */
export const STOCK_WATER_ICE_BREAKING_CENTS = 600;
export const MAX_FROST_ARMS_PER_NIGHT = 4;
/** Bounded frost-arm records retained on the water-operations seam. */
export const MAX_FROST_ARM_RECORDS = 24;

// @lat: [[catalog-domains#Catalog domains#Water, sensors, and contracts]]
/** One armed frost protection for the next night. */
export interface FrostArmRecord {
  readonly id: string;
  readonly fieldId: string;
  readonly armedYearIndex: number;
  readonly armedDay: number;
  readonly targetYearIndex: number;
  readonly targetDay: number;
  readonly resolved: boolean;
  /**
   * Tender crop the arm protects, when bought through the public tool. Legacy
   * arms without a crop stay eligible so recorded seasons keep their outcome.
   */
  readonly cropId?: string;
  readonly forecastMinC?: number;
}

/** One stock-water check. */
export interface StockWaterRecord {
  readonly id: string;
  readonly herdId: string;
  readonly day: number;
  readonly frozenFraction: number;
  readonly heated: boolean;
  readonly clear: boolean;
}

/** Optional water-operations seam. */
export interface WaterOpsState {
  readonly frostArms: readonly FrostArmRecord[];
  readonly troughChecks: readonly StockWaterRecord[];
  readonly heatedTroughs: readonly string[];
}

/** Augmentation: water ops are optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly waterOps?: WaterOpsState;
  }
}

declare module './state/herd-state.ts' {
  interface HerdState {
    /** Last day a clearing stock-water round made the trough drinkable. */
    readonly stockWaterClearDay?: number;
  }
}

/** Result of a water operation. */
export type WaterOpsResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly id: string;
        readonly costCents: number;
        readonly clear?: boolean;
        readonly frozenFraction?: number;
        readonly targetDay?: number;
        readonly capacityUsed?: number;
        readonly capacity?: number;
        readonly forecastMinC?: number;
        readonly outletBlocked?: boolean;
      };
    }
  | {
      readonly ok: false;
      readonly state: FarmState;
      readonly code: string;
      readonly data?: Record<string, unknown>;
    };

/** Returns the seam, or an empty shape for reads. */
export function waterOpsFor(state: FarmState): WaterOpsState {
  return (
    state.extendedSystems?.waterOps ?? {
      frostArms: [],
      troughChecks: [],
      heatedTroughs: [],
    }
  );
}

/** Inputs to the single effective-heating decision for stock water. */
export interface EffectiveWaterHeatingInput {
  readonly herd: Pick<
    HerdState,
    'id' | 'waterQuality' | 'stockWaterClearDay' | 'paddockId'
  >;
  /** Farm paddocks; only the herd's own `paddockId` can heat its water. */
  readonly paddocks?:
    | readonly { readonly id?: string; readonly waterHeated?: boolean }[]
    | null;
  readonly waterOps?: {
    readonly heatedTroughs?: readonly string[];
  } | null;
  /** Current day, so a same-day thaw stamp expires with the clock. */
  readonly day?: number;
}

/**
 * One heating authority shared by grazing and the live tick: a trough is
 * protected when the herd heater, the herd's own heated paddock, the water-ops
 * heated-trough list or a same-day thaw stamp marks it warm. Purpose: the
 * stock-water round and the herd tick must agree on whether a trough is
 * protected. Owner: engine/water-operations.ts.
 */
export function effectiveWaterHeated(
  input: EffectiveWaterHeatingInput,
): boolean {
  if (input.herd.waterQuality?.heated === true) return true;
  if ((input.waterOps?.heatedTroughs ?? []).includes(input.herd.id)) {
    return true;
  }
  if (input.day !== undefined && input.herd.stockWaterClearDay === input.day) {
    return true;
  }
  const ownPaddockId = input.herd.paddockId;
  if (ownPaddockId === undefined) return false;
  return (input.paddocks ?? []).some(
    (paddock) => paddock.id === ownPaddockId && paddock.waterHeated === true,
  );
}

/**
 * One heater authority for a herd's trough, resolved against farm state.
 * Purpose: the stock-water round and the herd tick must agree on whether a
 * trough is protected. Owner: engine/water-operations.ts.
 */
export function stockWaterHeated(
  state: FarmState,
  herd: {
    readonly id: string;
    readonly waterQuality?: { readonly heated?: boolean } | undefined;
    readonly stockWaterClearDay?: number;
    readonly paddockId?: string;
  },
  day: number,
): boolean {
  return effectiveWaterHeated({
    herd,
    day,
    paddocks: state.paddocks,
    waterOps: waterOpsFor(state),
  });
}

/**
 * Stamps one completed field water round on the land-water seam. It is an oversight
 * round, so no water right, energy or cash books; pumped application still goes
 * through `applyIrrigateCompletion`. It must never stamp `lastIrrigation*`: that
 * pair is the annual allocation reset marker owned by `normalizeWater`.
 */
export function recordWateringRound(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): WaterOpsResult {
  if (!state.fields.some((field) => field.id === fieldId)) {
    return { ok: false, state, code: 'UNKNOWN_FIELD' };
  }
  const water = state.water ?? {
    rights: [],
    wells: [],
    irrigationEvents: [],
  };
  const id = `WATER-ROUND-${clock.yearIndex}-${clock.day}-${fieldId}`;
  if ((water.irrigationEvents ?? []).some((candidate) => candidate.id === id)) {
    return { ok: false, state, code: 'ALREADY_CONTAINED' };
  }
  const event: IrrigationEventState = {
    id,
    fieldId,
    yearIndex: clock.yearIndex,
    day: clock.day,
    volumeMl: 0,
    energyKwh: 0,
    costCents: 0,
  };
  return {
    ok: true,
    state: {
      ...state,
      water: {
        ...water,
        irrigationEvents: [...(water.irrigationEvents ?? []), event].slice(-24),
      },
    },
    data: { id, costCents: 0 },
  };
}

function withOps(state: FarmState, ops: WaterOpsState): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, waterOps: ops },
  };
}

export interface BurstSpillContainmentView {
  readonly fieldId: string;
  readonly contained: boolean;
  readonly volumeL: number | null;
  readonly reportable: boolean | null;
  readonly containedYearIndex: number | null;
  readonly containedDay: number | null;
}

/** Usable farmstead stock water for one herd on one run day. */
export interface WaterSystemStatus {
  readonly supplyL: number;
  readonly condition: number;
  readonly freezeFraction: number;
  readonly heaterEffective: boolean;
  readonly failed: boolean;
  /** Condition-derived water_system structure service; 0 at/below the failure threshold. */
  readonly structureServiceFactor: number;
  /** Condition-derived pump service; 0 when a pump asset has failed. */
  readonly pumpServiceFactor: number;
  /** Condition-derived well service; 0 when a well asset has failed. */
  readonly wellServiceFactor: number;
  /** Failed pump ids that stop stock water from the yard system. */
  readonly failedPumpAssetIds: readonly string[];
  /** Failed well ids that stop stock water (FB-11-07). */
  readonly failedWellAssetIds: readonly string[];
  /** Published structure capacity identity (one farmstead for the opening water_system). */
  readonly capacityFarmsteads: number;
  readonly capacityUnit: string;
  readonly burstSpillContainment?: BurstSpillContainmentView;
}

// @lat: [[land-water#Land, leases, and water#Farm utilities#Irrigation sensing and water delivery]]
/**
 * State-derived stock-water status shared by the watering tool gate and the herd
 * tick: the structure gates supply, a paid heater disables freeze, weather supplies
 * temperature. Condition 0 means no usable supply.
 */
export function waterSystemStatus(
  state: FarmState,
  herd: {
    readonly id: string;
    readonly waterReserveL?: number;
    readonly waterQuality?: { readonly heated?: boolean } | undefined;
    readonly stockWaterClearDay?: number;
    readonly paddockId?: string;
  },
  seed: string,
  day: number,
  fieldId?: string,
): WaterSystemStatus {
  const structure = state.structures.find((item) => item.id === 'water_system');
  const heaterEffective = stockWaterHeated(state, herd, day);
  const freezeFraction = waterFreezeFraction(
    weatherForRunDay({
      seed,
      climate: state.climate,
      yearIndex: state.clock.yearIndex,
      day,
    }).tMinC,
    heaterEffective,
  );
  const condition = structure?.condition ?? 100;
  const pumpServiceFactor = infrastructureKindFactor(state, 'pump');
  const wellServiceFactor = infrastructureKindFactor(state, 'well');
  const serviceFactor = Math.min(pumpServiceFactor, wellServiceFactor);
  const infrastructureAssets =
    state.extendedSystems?.infrastructure?.assets ?? [];
  // A pump or well whose condition has fallen to the shared failure threshold
  // stops the yard supply exactly like a stamped failure, so the notice and
  // enabling tool must name it instead of blaming the water_system structure
  // (`repair_structure`).
  const assetOutOfService = (asset: {
    readonly failed?: boolean;
    readonly conditionPct: number;
  }): boolean =>
    asset.failed === true ||
    asset.conditionPct <= STRUCTURE_FAILED_CONDITION_PCT;
  const failedPumpAssetIds = infrastructureAssets
    .filter((asset) => asset.kind === 'pump' && assetOutOfService(asset))
    .map((asset) => asset.id);
  const failedWellAssetIds = infrastructureAssets
    .filter((asset) => asset.kind === 'well' && assetOutOfService(asset))
    .map((asset) => asset.id);
  const failed =
    (structure !== undefined && condition <= STRUCTURE_FAILED_CONDITION_PCT) ||
    serviceFactor <= 0;
  // Mirror `structureProvidesService`: a water_system at or below the shared
  // failure threshold provides no service, above it provides full service.
  const structureServiceFactor =
    structure === undefined
      ? 0
      : condition <= STRUCTURE_FAILED_CONDITION_PCT
        ? 0
        : 1;
  const reserve = Math.max(0, herd.waterReserveL ?? 0);
  // An absent water system has no supply to draw on: the old raw-reserve
  // fallback silently kept a sold/deleted system pouring water (FB-11-06).
  // A worn structure also derates supply from its persisted condition.
  const supplyL =
    structure === undefined || failed
      ? 0
      : Math.round(
          reserve *
            (1 - freezeFraction) *
            serviceFactor *
            structureServiceFactor *
            100,
        ) / 100;
  return {
    supplyL,
    condition,
    freezeFraction,
    heaterEffective,
    failed,
    structureServiceFactor,
    pumpServiceFactor,
    wellServiceFactor,
    failedPumpAssetIds,
    failedWellAssetIds,
    capacityFarmsteads: structure?.capacity ?? 0,
    capacityUnit: structure?.capacityUnit ?? 'farmstead',
    ...(fieldId === undefined
      ? {}
      : { burstSpillContainment: burstSpillContainmentView(state, fieldId) }),
  };
}

function pay(
  state: FarmState,
  clock: SimClock,
  costCents: number,
  memo: string,
  accountId: string,
): FarmState {
  if (costCents <= 0) return state;
  const ledger = postLedgerEntry(state.ledger, clock, memo, [
    { accountId, direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Absolute crop-day ordinal a frost arm was booked for. */
function frostArmOrdinal(arm: FrostArmRecord): number {
  return arm.targetYearIndex * 365 + arm.targetDay;
}

/** Arms still relevant on the current ordinal; resolved/expired ones are pruned. */
function retainedFrostArms(
  arms: readonly FrostArmRecord[],
  now: number,
): readonly FrostArmRecord[] {
  return arms.filter((arm) => frostArmOrdinal(arm) >= now);
}

/** Arms frost protection for the following night (an Evening decision). */
export function armFrostProtection(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
  cropId?: string,
  options?: {
    readonly targetDay?: number;
    readonly forecastMinC?: number;
  },
): WaterOpsResult {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  const requestedDay = options?.targetDay ?? clock.day;
  if (
    !Number.isInteger(requestedDay) ||
    requestedDay < clock.day ||
    requestedDay > 365
  ) {
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: { fieldId, targetDay: requestedDay },
    };
  }
  const forecastMinC = options?.forecastMinC;
  if (forecastMinC !== undefined && !Number.isFinite(forecastMinC)) {
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: { fieldId, forecastMinC },
    };
  }
  const ops = waterOpsFor(state);
  const now = cropDayOrdinal(clock.yearIndex, clock.day);
  const keptArms = retainedFrostArms(ops.frostArms, now);
  const targetOrdinal = clock.yearIndex * 365 + requestedDay;
  const pendingForNight = keptArms.filter(
    (arm) => !arm.resolved && frostArmOrdinal(arm) === targetOrdinal,
  );
  if (pendingForNight.some((arm) => arm.fieldId === fieldId)) {
    return { ok: false, state, code: 'ALREADY_CONTAINED' };
  }
  if (pendingForNight.length >= MAX_FROST_ARMS_PER_NIGHT) {
    return {
      ok: false,
      state,
      code: 'CAPACITY_EXCEEDED',
      data: {
        fieldId,
        targetDay: requestedDay,
        capacity: MAX_FROST_ARMS_PER_NIGHT,
        pendingArms: pendingForNight.length,
      },
    };
  }
  if (keptArms.length >= MAX_FROST_ARM_RECORDS) {
    return {
      ok: false,
      state,
      code: 'RECORD_CAP_EXCEEDED',
      data: {
        fieldId,
        targetDay: requestedDay,
        capacity: MAX_FROST_ARM_RECORDS,
        retainedArms: keptArms.length,
      },
    };
  }
  if (state.finance.cashCents < FROST_PROTECTION_COST_CENTS) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const record: FrostArmRecord = {
    id: `FROST-${clock.yearIndex}-${clock.day}-${fieldId}`,
    fieldId,
    armedYearIndex: clock.yearIndex,
    armedDay: clock.day,
    targetYearIndex: clock.yearIndex,
    targetDay: requestedDay,
    resolved: false,
    ...(cropId === undefined ? {} : { cropId }),
    ...(forecastMinC === undefined ? {} : { forecastMinC }),
  };
  return {
    ok: true,
    state: withOps(
      pay(
        state,
        clock,
        FROST_PROTECTION_COST_CENTS,
        `Frost protection armed: ${fieldId}`,
        'crop_protection',
      ),
      { ...ops, frostArms: [...keptArms, record] },
    ),
    data: {
      id: record.id,
      costCents: FROST_PROTECTION_COST_CENTS,
      targetDay: requestedDay,
      capacityUsed: pendingForNight.length + 1,
      capacity: MAX_FROST_ARMS_PER_NIGHT,
      ...(forecastMinC === undefined ? {} : { forecastMinC }),
    },
  };
}

// @lat: [[land-water#Land, leases, and water#Irrigation hazards and frost]]
/** Night pass: resolves due frost arms against actual temperature. */
export function advanceWaterOpsNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  const ops = waterOpsFor(state);
  const now = cropDayOrdinal(clock.yearIndex, clock.day);
  const keptArms = retainedFrostArms(ops.frostArms, now);
  const due = keptArms.filter(
    (arm) => !arm.resolved && frostArmOrdinal(arm) === now,
  );
  // Installed trough heaters draw a bounded nightly energy cost, posted once
  // per heater-day through the shared utilities/cash ledger.
  const settleHeaterEnergy = (input: FarmState): FarmState => {
    const current = waterOpsFor(input);
    if (current.heatedTroughs.length === 0) return input;
    let ledger = input.ledger;
    let charged = 0;
    for (const herdId of current.heatedTroughs) {
      const outcome = postOnceKeyedLedgerEntry(
        ledger,
        clock,
        `Trough heater energy: ${herdId}`,
        [
          {
            accountId: 'utilities',
            direction: 'debit',
            amountCents: TROUGH_HEATER_NIGHTLY_ENERGY_CENTS,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: TROUGH_HEATER_NIGHTLY_ENERGY_CENTS,
          },
        ],
        `trough-heater-energy:${herdId}:${clock.yearIndex}:${clock.day}`,
      );
      ledger = outcome.ledger;
      if (outcome.posted) charged += TROUGH_HEATER_NIGHTLY_ENERGY_CENTS;
    }
    if (charged === 0) return input;
    return {
      ...input,
      ledger,
      finance: {
        ...input.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    };
  };
  if (due.length === 0) {
    const pending =
      keptArms.length === ops.frostArms.length
        ? state
        : withOps(state, { ...ops, frostArms: keptArms });
    return settleHeaterEnergy(pending);
  }
  // A guard stamped on the previous crop-year night is still authoritative
  // today; re-resolving an arm cannot overwrite it with a weaker survival
  // factor or re-stamp an older guard as fresh.
  const activeGuards = new Map(
    state.fields
      .filter((field) =>
        frostGuardActiveOn(field.frostGuardOrdinal, clock.yearIndex, clock.day),
      )
      .map((field) => [field.id, field.frostGuardSurvivalFactor ?? 1] as const),
  );
  const weatherFor = (arm: FrostArmRecord) => {
    const day = Math.max(1, Math.min(365, Math.round(arm.targetDay)));
    const field = state.fields.find((item) => item.id === arm.fieldId);
    // Resolve the arm's own field microclimate so the night verdict agrees
    // with the forecast the agent bought against (FR-04).
    return field === undefined
      ? dailyWeather(seed, day)
      : weatherForField({
          seed,
          ...(state.climate === undefined ? {} : { climate: state.climate }),
          yearIndex: arm.targetYearIndex,
          day,
          fieldId: field.id,
          profile: fieldWeatherProfileForField(field),
        });
  };
  // An arm bought through the tool names its tender crop; a non-tender crop
  // cannot earn a survival guard even if a stale arm was stamped by a caller.
  const protectedCropFor = (arm: FrostArmRecord): boolean =>
    arm.cropId === undefined || FROST_TENDER_CROPS.includes(arm.cropId);
  const guarded = new Map<string, number>();
  const notices = due.map((arm) => {
    const outcome = frostProtectionOutcome({
      forecastMinC: weatherFor(arm).tMinC,
      protectedCrop: protectedCropFor(arm),
    });
    if (!protectedCropFor(arm)) return undefined;
    guarded.set(arm.fieldId, outcome.survivalFactor);
    return {
      id: uniqueNoticeId(`NOTICE-FROST-${arm.id}`, state.notices),
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'FROST_PROTECTION_RESULT',
      message: `Frost protection on ${arm.fieldId}: survival ${outcome.survivalFactor.toFixed(2)}`,
    };
  });
  const publishedNotices = notices.filter(
    (notice): notice is NonNullable<typeof notice> => notice !== undefined,
  );
  const resolved: FarmState = {
    ...withOps(state, {
      ...ops,
      frostArms: keptArms.map((arm) =>
        due.some((item) => item.id === arm.id)
          ? { ...arm, resolved: true }
          : arm,
      ),
    }),
    fields: state.fields.map((field) => {
      const survivalFactor = guarded.get(field.id);
      const activeFactor = activeGuards.get(field.id);
      if (
        survivalFactor === undefined ||
        (activeFactor !== undefined && activeFactor >= survivalFactor)
      ) {
        return field;
      }
      return {
        ...field,
        frostGuardOrdinal: now,
        frostGuardSurvivalFactor: survivalFactor,
      };
    }),
    notices: [...state.notices, ...publishedNotices],
  };
  return settleHeaterEnergy(resolved);
}

/** Installs a trough heater so freeze risk is mitigated, not random. */
export function installTroughHeater(
  state: FarmState,
  herdId: string,
  clock: SimClock,
): WaterOpsResult {
  const herd = state.livestock.find((item) => item.id === herdId);
  if (herd === undefined) return { ok: false, state, code: 'UNKNOWN_HERD' };
  const ops = waterOpsFor(state);
  if (
    herd.waterQuality?.heated === true ||
    ops.heatedTroughs.includes(herdId)
  ) {
    return { ok: false, state, code: 'ALREADY_CONTAINED' };
  }
  if (ops.heatedTroughs.length >= 16) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (state.finance.cashCents < TROUGH_HEATER_COST_CENTS) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const paid = pay(
    state,
    clock,
    TROUGH_HEATER_COST_CENTS,
    `Trough heater: ${herdId}`,
    'repairs',
  );
  const withHeater = withOps(paid, {
    ...ops,
    heatedTroughs: [...ops.heatedTroughs, herdId],
  });
  return {
    ok: true,
    state: {
      ...withHeater,
      livestock: withHeater.livestock.map((item) =>
        item.id === herdId
          ? {
              ...item,
              waterQuality: {
                ...(item.waterQuality ?? {
                  qualityScore: 1,
                  frozenFraction: 0,
                }),
                qualityScore: item.waterQuality?.qualityScore ?? 1,
                heated: true,
                frozenFraction: 0,
              },
              stockWaterClearDay: clock.day,
            }
          : item,
      ),
    },
    data: { id: herdId, costCents: TROUGH_HEATER_COST_CENTS },
  };
}

/** Stock-water round: records freeze exposure on one herd. */
export function checkStockWater(
  state: FarmState,
  herdId: string,
  clock: SimClock,
  seed: string,
): WaterOpsResult {
  const herd = state.livestock.find((item) => item.id === herdId);
  if (herd === undefined) return { ok: false, state, code: 'UNKNOWN_HERD' };
  const ops = waterOpsFor(state);
  const weather = weatherForRunDay({
    seed,
    climate: state.climate,
    yearIndex: clock.yearIndex,
    day: clock.day,
  });
  const heated = stockWaterHeated(state, herd, clock.day);
  const frozen = waterFreezeFraction(weather.tMinC, heated);
  const clear = frozen < 0.25;
  // The winter-ration ice-breaking hours are the billed labour quantity, so
  // the published readout and the stock-water round agree on the cost.
  const iceHours = clear
    ? 0
    : winterRationForHousing({
        speciesId: herd.speciesId,
        housing: herd.housing ?? 'confined',
        cropYearDay: clock.day,
        tMinC: weather.tMinC,
        waterHeated: heated,
      }).iceBreakingHoursPerDay;
  const iceCostCents = STOCK_WATER_ICE_BREAKING_CENTS * Math.max(1, iceHours);
  const paid =
    clear || state.finance.cashCents < iceCostCents
      ? state
      : pay(
          state,
          clock,
          iceCostCents,
          `Ice-breaking stock-water round: ${herdId}`,
          'utilities',
        );
  const iceBreakingCharged = !clear && paid !== state;
  // A paid ice-breaking round actually breaks the ice: stamp the same-day
  // clear marker the heater authority reads so the trough is drinkable today.
  const thawed = clear || iceBreakingCharged;
  const record: StockWaterRecord = {
    id: `TROUGH-${clock.yearIndex}-${clock.day}-${herdId}`,
    herdId,
    day: clock.day,
    frozenFraction: frozen,
    heated,
    clear: thawed,
  };
  // A frozen trough is always disclosed, even when ice-breaking could not be
  // charged, so short cash never turns a freeze into a silent OK.
  const notices = clear
    ? state.notices
    : [
        ...state.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-STOCK-WATER-FROZEN-${clock.yearIndex}-${clock.day}-${herdId}`,
            state.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'STOCK_WATER_FROZEN',
          message: iceBreakingCharged
            ? `${herdId} trough is frozen (${Math.round(frozen * 100)}%); ice-breaking charged and the trough is drinkable today; use manage_water_ops action:heater or manage_livestock action:thaw`
            : `${herdId} trough is frozen (${Math.round(frozen * 100)}%); ice-breaking NOT charged (insufficient cash), use manage_water_ops action:heater or manage_livestock action:thaw`,
          enablingTool: 'manage_water_ops',
        },
      ];
  return {
    ok: true,
    state: {
      ...withOps(paid, {
        ...ops,
        troughChecks: [...ops.troughChecks, record].slice(-24),
      }),
      notices,
      livestock: paid.livestock.map((item) =>
        item.id === herdId && thawed
          ? { ...item, stockWaterClearDay: clock.day }
          : item,
      ),
    },
    data: {
      id: record.id,
      costCents: iceBreakingCharged ? iceCostCents : 0,
      clear,
      frozenFraction: frozen,
    },
  };
}

/**
 * Uniformity one service restores on an unmetered pivot: the maintained band
 * where `pivotUniformityFactor` delivers the full pass, never a fabricated
 * below-threshold baseline.
 */
/** Pivot service improves uniformity up to the maintained band, never beyond it. */
export function servicePivot(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): WaterOpsResult {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  // Servicing a dryland field would manufacture irrigation state: a pivot
  // marker makes `hasIrrigationSystem` true and exposes the field to the
  // winterisation/burst liability it never had. Require a real system first.
  const hasSystem = hasIrrigationSystem({
    ...(state.water === undefined ? {} : { water: state.water }),
    fieldId,
    ...(field.pivotUniformityPct === undefined
      ? {}
      : { pivotUniformityPct: field.pivotUniformityPct }),
    ...(field.parcelFeatures === undefined
      ? {}
      : { parcelFeatures: field.parcelFeatures }),
  });
  if (!hasSystem) {
    return {
      ok: false,
      state,
      code: 'NO_IRRIGATION_SYSTEM',
      data: {
        fieldId,
        reason: 'field has no irrigation system to service',
        enablingTool: 'buy_water_right',
      },
    };
  }
  if (state.finance.cashCents < PIVOT_SERVICE_COST_CENTS) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const current = field.pivotUniformityPct;
  if (current !== undefined && current >= PIVOT_MAINTAINED_UNIFORMITY_PCT) {
    return { ok: false, state, code: 'PIVOT_ALREADY_UNIFORM' };
  }
  // A pivot service restores the maintained band (85%): a clogged pivot gains
  // PIVOT_SERVICE_GAIN points toward that band, and an unmetered pivot is
  // serviced straight to it. Tuning above the band requires an installed
  // irrigation_controller, which is the controller's distinct benefit.
  const serviced =
    current === undefined
      ? PIVOT_MAINTAINED_UNIFORMITY_PCT
      : Math.min(PIVOT_MAINTAINED_UNIFORMITY_PCT, current + PIVOT_SERVICE_GAIN);
  const paid = pay(
    state,
    clock,
    PIVOT_SERVICE_COST_CENTS,
    `Pivot service: ${fieldId}`,
    'repairs',
  );
  return {
    ok: true,
    state: {
      ...paid,
      fields: paid.fields.map((item) =>
        item.id === fieldId ? { ...item, pivotUniformityPct: serviced } : item,
      ),
    },
    data: { id: fieldId, costCents: PIVOT_SERVICE_COST_CENTS },
  };
}

/** Controlled drainage holds water in dry periods and releases in wet ones. */
export function setDrainageOutlet(
  state: FarmState,
  fieldId: string,
  mode: 'free' | 'controlled',
): WaterOpsResult {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  if (field.drainage === undefined)
    return {
      ok: false,
      state,
      code: 'NOT_FOUND',
      data: {
        fieldId,
        reason: 'tile drainage must be installed before setting an outlet',
        enablingTool: 'install_tile',
      },
    };
  return {
    ok: true,
    state: {
      ...state,
      fields: state.fields.map((item) =>
        item.id === fieldId
          ? {
              ...item,
              drainage: {
                ...(item.drainage as NonNullable<typeof item.drainage>),
                outletControl: mode,
                outletSetDay: state.clock.day,
              },
            }
          : item,
      ),
    },
    data: { id: fieldId, costCents: 0 },
  };
}

/** Blocks or clears a tile outlet through the water-operations seam. */
export function setDrainageBlocked(
  state: FarmState,
  fieldId: string,
  blocked: boolean,
): WaterOpsResult {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  if (field.drainage === undefined)
    return {
      ok: false,
      state,
      code: 'NOT_FOUND',
      data: {
        fieldId,
        reason: 'tile drainage must be installed before blocking an outlet',
        enablingTool: 'install_tile',
      },
    };
  return {
    ok: true,
    state: {
      ...state,
      fields: state.fields.map((item) =>
        item.id === fieldId && item.drainage !== undefined
          ? {
              ...item,
              drainage: setOutletBlocked(
                item.drainage,
                blocked,
                state.clock.day,
              ),
            }
          : item,
      ),
    },
    data: { id: fieldId, costCents: 0, outletBlocked: blocked },
  };
}

/** Published controlled-outlet retention bounds: floor at set, cap after 30 days. */
export const CONTROLLED_RETENTION_FLOOR = 0.35;
export const CONTROLLED_RETENTION_MAX = 0.6;
/** Days of aging needed for the retention curve to reach the published cap. */
export const CONTROLLED_RETENTION_GROWTH_DAYS = 30;
/** Share of field capacity above which retained water releases completely. */
export const CONTROLLED_RETENTION_RELEASE_SPAN_FRACTION = 0.2;
/** Retention above which the observation alerts the agent to review the outlet. */
export const CONTROLLED_RETENTION_ALERT_THRESHOLD = 0.5;

// @lat: [[weather#Weather and climate#Field weather#Per-field weather and soil settlement#Tile drainage, soil water, and pollination]]
/**
 * Controlled outlets hold a bounded share of drainage after they are set. The
 * share floors at [[CONTROLLED_RETENTION_FLOOR]], grows one point per day to
 * [[CONTROLLED_RETENTION_MAX]] after [[CONTROLLED_RETENTION_GROWTH_DAYS]],
 * and releases gradually once water rises above field capacity instead of
 * zeroing instantly at the threshold.
 */
export function controlledDrainageRetention(
  drainage:
    | {
        readonly outletControl?: 'free' | 'controlled';
        readonly outletSetDay?: number;
      }
    | undefined,
  currentDay: number,
  wetness?: {
    readonly waterMm: number;
    readonly fieldCapacityMm: number;
  },
): number {
  if (drainage?.outletControl !== 'controlled') return 0;
  const setDay = drainage.outletSetDay ?? currentDay;
  const age = Math.max(0, currentDay - setDay);
  let retention = Math.min(
    CONTROLLED_RETENTION_MAX,
    CONTROLLED_RETENTION_FLOOR +
      Math.min(age, CONTROLLED_RETENTION_GROWTH_DAYS) / 100,
  );
  if (
    wetness !== undefined &&
    wetness.fieldCapacityMm > 0 &&
    Number.isFinite(wetness.waterMm)
  ) {
    const releaseSpan =
      wetness.fieldCapacityMm * CONTROLLED_RETENTION_RELEASE_SPAN_FRACTION;
    const excessMm = Math.max(0, wetness.waterMm - wetness.fieldCapacityMm);
    const release = releaseSpan > 0 ? Math.min(1, excessMm / releaseSpan) : 0;
    retention *= 1 - release;
  }
  return retention;
}

// @lat: [[crops#Crops and soil#Orchard and perennial husbandry#Frost, cooler, and lot settlement]]
/**
 * The canonical block/stand frost-harvest gate. Purpose: a perennial block has
 * no annual `cropStand`, so the whole-field gate call site cannot see it. Every
 * block-harvest path must resolve this helper on the target field before
 * committing a pick, using a forecast minimum derived from run weather; a
 * caller-supplied `override` must be echoed as ignored unless separately
 * authorized. Owner: water operations; Sync: delegates to `weather.ts`'s
 * `frostHarvestGate`; there is no forked threshold here.
 */
export function frostHarvestGateForField(
  field: FarmState['fields'][number],
  forecastMinC?: number,
  override?: boolean,
  runDay?: number,
): FrostHarvestGate {
  // A dedicated perennial block has no annual cropStand, but its crop id is
  // still a hardiness-table entry (apple/grape/peach/cherry/strawberry). Read
  // the same frost verdict for blocks so a pure block field is gated exactly
  // like an annual stand of the same crop, using the season-scoped hardiness so
  // a dormant block is not graded at its bloom threshold.
  const cropId = field.cropStand?.cropId ?? field.perennialBlock?.cropId;
  if (cropId === undefined) {
    return {
      gated: false,
      requiresOverride: false,
      qualityRisk: 0,
      warnings: [],
    };
  }
  const protectedBufferC = frostBufferC(field);
  const hardinessC =
    field.perennialBlock !== undefined && runDay !== undefined
      ? frostHardinessForRunDay(field.perennialBlock.cropId, runDay)
      : undefined;
  return frostHarvestGate({
    cropId,
    ...(forecastMinC === undefined ? {} : { forecastMinC }),
    ...(override === undefined ? {} : { override }),
    ...(hardinessC === undefined ? {} : { hardinessC }),
    protectedBufferC,
  });
}

export function applyReplantFieldCompletion(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): FarmState {
  const field = state.fields.find((item) => item.id === fieldId);
  const replantable =
    field?.cropStand !== undefined &&
    (field.cropStand.stage === 'failed' ||
      field.cropStand.replantRecommended === true);
  if (!replantable) return state;
  return applyPlaybookAssetEffect(
    state,
    'replant_squeeze',
    'replant_field',
    clock,
    [fieldId],
  );
}

export function replantFieldWorkOrderAlias(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): WaterOpsResult {
  const field = state.fields.find((item) => item.id === fieldId);
  const replantable =
    field?.cropStand !== undefined &&
    (field.cropStand.stage === 'failed' ||
      field.cropStand.replantRecommended === true);
  if (!replantable) {
    return { ok: false, state, code: 'NO_FAILED_STAND', data: { fieldId } };
  }
  const next = applyReplantFieldCompletion(state, fieldId, clock);
  const replanted =
    next.fields.find(
      (item) => item.id === fieldId && item.cropStand?.stage === 'planted',
    ) !== undefined;
  if (!replanted) {
    return {
      ok: false,
      state: next,
      code: 'REPLANT_SEED_REQUIRED',
      data: { fieldId },
    };
  }
  const costCents =
    INCIDENT_PLAYBOOKS.replant_squeeze.actions.find(
      (entry) => entry.id === 'replant_field',
    )?.costCents ?? 0;
  const onceKey = `settlement:replant-work-order:${fieldId}:${clock.yearIndex}:${clock.day}`;
  const alreadyPosted = state.ledger.postings.some(
    (posting) => posting.onceKey === onceKey,
  );
  if (!alreadyPosted && costCents > 0) {
    if (state.finance.cashCents < costCents) {
      return {
        ok: false,
        state,
        code: 'INSUFFICIENT_FUNDS',
        data: { fieldId, costCents },
      };
    }
    const ledger = postLedgerEntry(
      next.ledger,
      clock,
      `Replant work order: ${fieldId}`,
      [
        {
          accountId: 'repairs',
          direction: 'debit',
          amountCents: costCents,
        },
        { accountId: 'cash', direction: 'credit', amountCents: costCents },
      ],
      onceKey,
    );
    return {
      ok: true,
      state: {
        ...next,
        ledger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      },
      data: { id: fieldId, costCents },
    };
  }
  return {
    ok: true,
    state: next,
    data: { id: fieldId, costCents: 0 },
  };
}

/** Structured burst-spill outcome exchanged between water-operations callers. */
export interface BurstSpillOutcome {
  readonly volumeL: number;
  readonly reportable: boolean;
  readonly cleanupCostCents: number;
  readonly soilWaterMm: number;
}

/** Deterministic burst-spill waste record id: one release per field and day. */
export function burstSpillRecordId(fieldId: string, clock: SimClock): string {
  return `BURST-SP-${fieldId}-${clock.yearIndex}-${clock.day}`;
}

/**
 * Pure burst-spill outcome for a cleared burst: the released volume, whether
 * it meets the published reporting threshold, the one-shot cleanup cost, and
 * the bounded soil-water credit the release leaves behind.
 */
export function burstSpillOutcome(input: {
  readonly acres: number;
  readonly fieldCapacityMm: number;
  readonly soilWaterMm: number;
  readonly volumeL?: number;
}): BurstSpillOutcome {
  if (!Number.isFinite(input.acres) || input.acres <= 0) {
    throw new RangeError('field acres must be finite and positive');
  }
  const volumeL =
    input.volumeL === undefined ? BURST_SPILL_VOLUME_L : input.volumeL;
  if (!Number.isFinite(volumeL) || volumeL < 0) {
    throw new RangeError('burst spill volume must be finite and non-negative');
  }
  const soilWaterMm = Math.max(
    0,
    Math.min(
      Math.max(0, input.fieldCapacityMm),
      volumeL / (input.acres * LITRES_PER_ACRE_MM),
    ),
  );
  return {
    volumeL,
    reportable: spillReportable(volumeL, SPILL_REPORT_THRESHOLD_QUANTITY),
    cleanupCostCents: BURST_SPILL_CLEANUP_COST_CENTS,
    soilWaterMm: Math.round(soilWaterMm * 1000) / 1000,
  };
}

export function burstSpillContainmentView(
  state: FarmState,
  fieldId: string,
): BurstSpillContainmentView {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return {
      fieldId,
      contained: false,
      volumeL: null,
      reportable: null,
      containedYearIndex: null,
      containedDay: null,
    };
  }
  const volumeL = field.burstSpillVolumeL ?? null;
  const reportable = field.burstSpillReportable ?? null;
  const containedYearIndex = field.burstSpillContainedYearIndex ?? null;
  const containedDay = field.burstSpillContainedDay ?? null;
  return {
    fieldId,
    contained:
      volumeL !== null ||
      reportable !== null ||
      containedYearIndex !== null ||
      containedDay !== null,
    volumeL,
    reportable,
    containedYearIndex,
    containedDay,
  };
}

/**
 * Clears a burst stamp with spill containment, cleanup cost and soil/water
 * persistence. Clearing runs through `clearBurstFromField`, so stamp, cost marker
 * and spill record share one repair authority and a replay cannot charge twice.
 */
export function clearBurstWithSpillContainment(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): WaterOpsResult {
  const fieldIndex = state.fields.findIndex((item) => item.id === fieldId);
  const field = state.fields[fieldIndex];
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  const stamped =
    (field as { readonly burstUntilDay?: number }).burstUntilDay !== undefined;
  const spillId = burstSpillRecordId(fieldId, clock);
  const spills = state.extendedSystems?.waste?.spills ?? [];
  const existing = spills.find((candidate) => candidate.id === spillId);
  // Idempotency: a replay of an already-recorded containment clears nothing
  // new and charges nothing new.
  if (existing !== undefined) {
    if (!stamped) return { ok: false, state, code: 'ALREADY_CONTAINED' };
    const cleared = [...state.fields];
    cleared[fieldIndex] = clearBurstFromField(
      cleared[fieldIndex] as Parameters<typeof clearBurstFromField>[0],
    );
    return {
      ok: true,
      state: { ...state, fields: cleared },
      data: { id: spillId, costCents: 0 },
    };
  }
  if (!stamped) {
    return { ok: false, state, code: 'NO_BURST_TO_CLEAR', data: { fieldId } };
  }
  const outcome = burstSpillOutcome({
    acres: field.acres,
    fieldCapacityMm: field.soil.fieldCapacityMm,
    soilWaterMm: field.soil.waterMm,
  });
  if (state.finance.cashCents < outcome.cleanupCostCents) {
    return {
      ok: false,
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: { fieldId, cleanupCostCents: outcome.cleanupCostCents },
    };
  }
  const record = {
    id: spillId,
    material: 'water',
    quantity: outcome.volumeL,
    unit: 'L',
    fieldId,
    recordedAt: { ...clock },
    containedAt: { ...clock },
    reportingThresholdStatus: 'unconfigured' as const,
  };
  const withSpill: FarmState = {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      waste: {
        ...state.extendedSystems?.waste,
        spills: [...spills, record],
      },
    },
  };
  const paid = pay(
    withSpill,
    clock,
    outcome.cleanupCostCents,
    `Burst pipe spill cleanup: ${fieldId}`,
    'repairs',
  );
  const fields = [...paid.fields];
  const cleared = clearBurstFromField(
    fields[fieldIndex] as Parameters<typeof clearBurstFromField>[0],
  );
  fields[fieldIndex] = {
    ...cleared,
    soil: {
      ...cleared.soil,
      waterMm: Math.min(
        cleared.soil.fieldCapacityMm,
        cleared.soil.waterMm + outcome.soilWaterMm,
      ),
    },
    burstSpillVolumeL: outcome.volumeL,
    burstSpillReportable: outcome.reportable,
    burstSpillContainedYearIndex: clock.yearIndex,
    burstSpillContainedDay: clock.day,
  };
  const withField: FarmState = { ...paid, fields };
  const noticed =
    !outcome.reportable ||
    withField.notices.some((entry) => entry.id === `NOTICE-${spillId}`)
      ? withField
      : {
          ...withField,
          notices: [
            ...withField.notices,
            {
              id: uniqueNoticeId(`NOTICE-${spillId}`, withField.notices),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'SPILL_REPORTABLE',
              message:
                `Burst spill on ${fieldId} released ${outcome.volumeL} L ` +
                'and meets the reporting threshold; containment recorded',
            },
          ],
        };
  return {
    ok: true,
    state: noticed,
    data: { id: spillId, costCents: outcome.cleanupCostCents },
  };
}

export function applyBurstSpillContainmentIfEnabled(
  state: FarmState,
  fieldId: string,
  enabled: boolean,
): WaterOpsResult {
  if (!enabled) {
    return { ok: false, state, code: 'SPILL_CONTAINMENT_DISABLED' };
  }
  return clearBurstWithSpillContainment(state, fieldId, state.clock);
}

/** Alerts for unresolved frost arms and frozen water. */
export function waterOpsAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
  readonly deadlineDay?: number;
}[] {
  const ops = waterOpsFor(state);
  const seed = state.runConfig?.weatherSeed ?? 'farmbench';
  const nowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    enablingTool: string;
    deadlineDay?: number;
  }[] = ops.frostArms
    .filter(
      (arm) =>
        !arm.resolved &&
        arm.targetYearIndex * 365 + arm.targetDay <= nowOrdinal,
    )
    .map((arm) => ({
      id: `waterops:frost:${arm.id}`,
      kind: 'event' as const,
      message: `Frost protection due on ${arm.fieldId}`,
      severity: 'high' as const,
      enablingTool: 'manage_water_ops action:frost',
      deadlineDay: arm.targetDay,
    }));
  // Pre-freeze forecast alert: point the agent at the paid frost arm before
  // the freeze arrives instead of only after an arm is already due.
  const armedTonight = new Set(
    ops.frostArms
      .filter(
        (arm) =>
          !arm.resolved &&
          arm.targetYearIndex === state.clock.yearIndex &&
          arm.targetDay === state.clock.day,
      )
      .map((arm) => arm.fieldId),
  );
  for (const field of state.fields) {
    const cropId = field.cropStand?.cropId ?? field.perennialBlock?.cropId;
    if (cropId === undefined || !FROST_TENDER_CROPS.includes(cropId)) continue;
    if (armedTonight.has(field.id)) continue;
    const forecast = weatherForField({
      seed,
      ...(state.climate === undefined ? {} : { climate: state.climate }),
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      fieldId: field.id,
      profile: fieldWeatherProfileForField(field),
    });
    const thresholdC = frostHardinessForCrop(cropId);
    const forecastAlertC = thresholdC + FROST_PROTECTION_FORECAST_BUFFER_C;
    if (forecast.tMinC <= forecastAlertC) {
      alerts.push({
        id: `waterops:forecast:frost:${field.id}`,
        kind: 'event',
        message:
          `Frost forecast on ${field.id}: ${forecast.tMinC.toFixed(1)}°C ` +
          `(hardiness ${thresholdC}°C); arm frost protection before tonight`,
        severity: forecast.tMinC <= thresholdC ? 'high' : 'medium',
        enablingTool: 'manage_water_ops action:frost',
        deadlineDay: state.clock.day,
      });
    }
  }
  // Live freeze status first: a herd with a standing reserve and a real
  // freeze fraction is warned the same day, even without a manual trough check.
  const liveAlertHerdIds = new Set<string>();
  for (const herd of state.livestock ?? []) {
    const status = waterSystemStatus(state, herd, seed, state.clock.day);
    if (
      (herd.waterReserveL ?? 0) > 0 &&
      status.freezeFraction > 0 &&
      !status.heaterEffective
    ) {
      liveAlertHerdIds.add(herd.id);
      alerts.push({
        id: `waterops:live:${herd.id}`,
        kind: 'event',
        message: `Stock water freezing on ${herd.id}: ${Math.round(status.freezeFraction * 100)}% frozen; install a trough heater or thaw`,
        severity: status.freezeFraction >= 0.5 ? 'high' : 'medium',
        enablingTool: 'manage_water_ops action:heater',
      });
    }
  }
  // Same-day trough checks remain a record of an unresolved frozen round; an
  // older check expires with its day and is replaced by the live status above.
  const latestByHerd = new Map<string, StockWaterRecord>();
  for (const check of ops.troughChecks) latestByHerd.set(check.herdId, check);
  for (const check of latestByHerd.values()) {
    if (check.clear || check.day !== state.clock.day) continue;
    if (liveAlertHerdIds.has(check.herdId)) continue;
    alerts.push({
      id: `waterops:trough:${check.id}`,
      kind: 'event',
      message: `Stock water freezing on ${check.herdId}`,
      severity: 'medium',
      enablingTool: 'manage_water_ops action:heater',
    });
  }
  // A blocked tile outlet throttles drainage and late-reopens the field; point
  // the agent straight at the unblock action.
  for (const field of state.fields) {
    if (field.drainage?.outletBlocked !== true) continue;
    alerts.push({
      id: `waterops:outlet_blocked:${field.id}`,
      kind: 'event',
      message: `${field.id} has a blocked tile outlet: drainage is throttled; call manage_water_ops action:unblock`,
      severity: 'medium',
      enablingTool: 'manage_water_ops action:unblock',
    });
  }
  // A winter burst leaves the field's system out of service for the repair
  // window; surface it in the shared alert feed so an agent that reads only
  // `buildObservation().alerts` still sees the enabling repair tool.
  for (const field of state.fields) {
    if (!burstActive(field, state.clock)) continue;
    const burstUntilDay = (
      field as typeof field & { readonly burstUntilDay?: number }
    ).burstUntilDay;
    alerts.push({
      id: `waterops:burst:${field.id}`,
      kind: 'event',
      message:
        `${field.id} irrigation pipe burst: out of service for up to ` +
        `${BURST_REPAIR_WINDOW_DAYS} days; repair costs ` +
        `${BURST_PIPE_REPAIR_COST_CENTS}c and clears the outage`,
      severity: 'high',
      enablingTool: 'repair_burst_pipe',
      ...(burstUntilDay === undefined ? {} : { deadlineDay: burstUntilDay }),
    });
  }
  // Installed trough heaters carry a published nightly energy line; surface
  // the ongoing draw so the agent can see the recurring operating cost.
  for (const herdId of ops.heatedTroughs) {
    alerts.push({
      id: `waterops:heater_energy:${herdId}`,
      kind: 'event',
      message: `Trough heater for ${herdId} draws ${TROUGH_HEATER_NIGHTLY_ENERGY_CENTS}c/night in utilities`,
      severity: 'low',
      enablingTool: 'manage_water_ops action:heater',
    });
  }
  return alerts;
}
