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

/** Result of a water operation. */
export type WaterOpsResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly id: string; readonly costCents: number };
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

function withOps(state: FarmState, ops: WaterOpsState): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, waterOps: ops },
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
  const record: StockWaterRecord = {
    id: `TROUGH-${clock.yearIndex}-${clock.day}-${herdId}`,
    herdId,
    day: clock.day,
    frozenFraction: frozen,
    heated,
    clear: frozen < 0.25,
  };
  return {
    ok: true,
    state: withOps(state, {
      ...ops,
      troughChecks: [...ops.troughChecks, record].slice(-24),
    }),
    data: { id: record.id, costCents: 0 },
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
