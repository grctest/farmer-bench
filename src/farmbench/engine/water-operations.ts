/**
 * Water operations: frost-night arming, stock-water rounds, pivot upkeep and
 * controlled drainage. All state is optional; absent seams are inert.
 */
// @lat: [[land-water#Water operations]]

import { uniqueNoticeId } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { waterFreezeFraction } from './livestock-reserves.ts';
import type { FarmState } from './state/types.ts';
import type { IrrigationEventState } from './state/water-state.ts';
import { frostProtectionOutcome } from './water-rights.ts';
import { dailyWeather } from './weather.ts';

declare module './state/field-state.ts' {
  interface FieldState {
    readonly frostGuardSurvivalFactor?: number;
  }
}

/** Cost of one pivot service call. */
export const PIVOT_SERVICE_COST_CENTS = 6_000;
/** Frost buffer added by an armed protection night, in degrees C. */
export const FROST_GUARD_BUFFER_C = 3;
/** Cost of a frost-protection night (fan/fuel/labour). */
export const FROST_PROTECTION_COST_CENTS = 18_000;
/** Uniformity gain from one service, percentage points. */
export const PIVOT_SERVICE_GAIN = 8;
export const TROUGH_HEATER_COST_CENTS = 3_500;
/** Paid ice-breaking labour when a stock-water round finds a frozen trough. */
export const STOCK_WATER_ICE_BREAKING_CENTS = 600;

/** One armed frost protection for the next night. */
export interface FrostArmRecord {
  readonly id: string;
  readonly fieldId: string;
  readonly armedYearIndex: number;
  readonly armedDay: number;
  readonly targetYearIndex: number;
  readonly targetDay: number;
  readonly resolved: boolean;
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

/**
 * Stamps one completed field water round on the land-water seam.
 * Purpose: gives a foreman `water_round` chore a real, inspectable land-water
 * effect instead of a ticket-only chore. It is an oversight round, so no water
 * right, pumping energy or cash is booked; a pumped application still goes
 * through `applyIrrigateCompletion`.
 * Owner: engine/water-operations.ts. Sync: event id is unique per field/day and
 * the retained history stays bounded like water-rights irrigation events.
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
  if ((water.irrigationEvents ?? []).some((event) => event.id === id)) {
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
        lastIrrigationYearIndex: clock.yearIndex,
        lastIrrigationDay: clock.day,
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

/** Usable farmstead stock water for one herd on one run day. */
export interface WaterSystemStatus {
  readonly supplyL: number;
  readonly condition: number;
  readonly freezeFraction: number;
  readonly heaterEffective: boolean;
  readonly failed: boolean;
}

/**
 * State-derived stock-water status: the farmstead structure gates supply, the
 * paid heater seam disables freeze, and weather supplies the temperature.
 * Purpose: both the watering tool gate and the herd tick must read one source
 * of truth so a failed or frozen system actually stops stock water. Owner:
 * engine/water-operations. Sync: a state without a `water_system` structure
 * keeps the legacy raw-reserve behaviour; condition 0 means no usable supply.
 */
export function waterSystemStatus(
  state: FarmState,
  herd: {
    readonly id: string;
    readonly waterReserveL?: number;
    readonly waterQuality?: { readonly heated?: boolean } | undefined;
    readonly stockWaterClearDay?: number;
  },
  seed: string,
  day: number,
): WaterSystemStatus {
  const structure = state.structures.find((item) => item.id === 'water_system');
  const heaterEffective =
    waterOpsFor(state).heatedTroughs.includes(herd.id) ||
    herd.waterQuality?.heated === true ||
    herd.stockWaterClearDay === day;
  const freezeFraction = waterFreezeFraction(
    dailyWeather(seed, day).tMinC,
    heaterEffective,
  );
  const condition = structure?.condition ?? 100;
  const failed = structure !== undefined && condition <= 0;
  const reserve = Math.max(0, herd.waterReserveL ?? 0);
  const supplyL =
    structure === undefined
      ? reserve
      : failed
        ? 0
        : Math.round(reserve * (1 - freezeFraction) * 100) / 100;
  return { supplyL, condition, freezeFraction, heaterEffective, failed };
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

/** Arms frost protection for the following night (an Evening decision). */
export function armFrostProtection(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): WaterOpsResult {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  const ops = waterOpsFor(state);
  const targetOrdinal = clock.yearIndex * 365 + clock.day;
  if (
    ops.frostArms.some(
      (arm) =>
        arm.fieldId === fieldId &&
        !arm.resolved &&
        arm.targetYearIndex * 365 + arm.targetDay === targetOrdinal,
    )
  ) {
    return { ok: false, state, code: 'ALREADY_CONTAINED' };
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
    targetDay: clock.day,
    resolved: false,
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
      { ...ops, frostArms: [...ops.frostArms, record] },
    ),
    data: { id: record.id, costCents: FROST_PROTECTION_COST_CENTS },
  };
}

/** Night pass: resolves due frost arms against actual temperature. */
export function advanceWaterOpsNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  const ops = waterOpsFor(state);
  const now = clock.yearIndex * 365 + clock.day;
  const due = ops.frostArms.filter(
    (arm) => !arm.resolved && arm.targetYearIndex * 365 + arm.targetDay <= now,
  );
  if (due.length === 0) return state;
  const weather = dailyWeather(seed, clock.day);
  const outcome = frostProtectionOutcome({
    forecastMinC: weather.tMinC,
    protectedCrop: true,
  });
  const notices = due.map((arm) => ({
    id: uniqueNoticeId(`NOTICE-FROST-${arm.id}`, state.notices),
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    code: 'FROST_PROTECTION_RESULT',
    message: `Frost protection on ${arm.fieldId}: survival ${outcome.survivalFactor.toFixed(2)}`,
  }));
  const guarded = new Set(due.map((arm) => arm.fieldId));
  return {
    ...withOps(state, {
      ...ops,
      frostArms: ops.frostArms.map((arm) =>
        due.some((item) => item.id === arm.id)
          ? { ...arm, resolved: true }
          : arm,
      ),
    }),
    fields: state.fields.map((field) =>
      guarded.has(field.id)
        ? {
            ...field,
            frostGuardOrdinal: now,
            frostGuardSurvivalFactor: outcome.survivalFactor,
          }
        : field,
    ),
    notices: [...state.notices, ...notices],
  };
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
  if (ops.heatedTroughs.includes(herdId)) {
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
  return {
    ok: true,
    state: withOps(paid, {
      ...ops,
      heatedTroughs: [...ops.heatedTroughs, herdId],
    }),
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
  const weather = dailyWeather(seed, clock.day);
  const heated = ops.heatedTroughs.includes(herdId);
  const frozen = waterFreezeFraction(weather.tMinC, heated);
  const clear = frozen < 0.25;
  const record: StockWaterRecord = {
    id: `TROUGH-${clock.yearIndex}-${clock.day}-${herdId}`,
    herdId,
    day: clock.day,
    frozenFraction: frozen,
    heated,
    clear,
  };
  const paid =
    clear || state.finance.cashCents < STOCK_WATER_ICE_BREAKING_CENTS
      ? state
      : pay(
          state,
          clock,
          STOCK_WATER_ICE_BREAKING_CENTS,
          `Ice-breaking stock-water round: ${herdId}`,
          'utilities',
        );
  const notices =
    clear || paid === state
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
            message: `${herdId} trough is frozen (${Math.round(frozen * 100)}%); ice-breaking charged, use heat_trough or thaw`,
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
        item.id === herdId && clear
          ? { ...item, stockWaterClearDay: clock.day }
          : item,
      ),
    },
    data: {
      id: record.id,
      costCents: !clear && paid !== state ? STOCK_WATER_ICE_BREAKING_CENTS : 0,
      clear,
      frozenFraction: frozen,
    },
  };
}

/** Pivot service improves uniformity through the existing field factor. */
export function servicePivot(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): WaterOpsResult {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  if (state.finance.cashCents < PIVOT_SERVICE_COST_CENTS) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const current = field.pivotUniformityPct ?? 70;
  if (current >= 100) return { ok: false, state, code: 'ALREADY_CONTAINED' };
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
        item.id === fieldId
          ? {
              ...item,
              pivotUniformityPct: Math.min(100, current + PIVOT_SERVICE_GAIN),
            }
          : item,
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
          ? { ...item, drainage: { ...item.drainage, outletBlocked: blocked } }
          : item,
      ),
    },
    data: { id: fieldId, costCents: 0 },
  };
}

/** Controlled outlets hold a bounded share of drainage after they are set. */
export function controlledDrainageRetention(
  drainage:
    | {
        readonly outletControl?: 'free' | 'controlled';
        readonly outletSetDay?: number;
      }
    | undefined,
  currentDay: number,
): number {
  if (drainage?.outletControl !== 'controlled') return 0;
  const setDay = drainage.outletSetDay ?? currentDay;
  const age = Math.max(0, currentDay - setDay);
  return Math.min(0.6, 0.35 + Math.min(age, 30) / 100);
}

/** Alerts for unresolved frost arms and frozen water. */
export function waterOpsAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  const ops = waterOpsFor(state);
  const nowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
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
    }));
  for (const check of ops.troughChecks.slice(-3)) {
    if (!check.clear) {
      alerts.push({
        id: `waterops:trough:${check.id}`,
        kind: 'event',
        message: `Stock water freezing on ${check.herdId}`,
        severity: 'medium',
      });
    }
  }
  return alerts;
}
