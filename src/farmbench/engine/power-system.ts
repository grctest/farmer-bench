/**
 * Farm power seam: grid state, backup generation and automation dependency.
 *
 * Optional and additive. With no power seam (the default), all power-dependent
 * systems are treated as supplied, preserving legacy behaviour.
 */
import type { FarmState } from './state/types.ts';

/** Current power availability. */
export interface PowerState {
  readonly gridUp: boolean;
  readonly generatorKw: number;
  readonly generatorFuelL: number;
  readonly autoTransfer: boolean;
  readonly outageDaysRemaining: number;
  /** Causal event id for a storm/derecho outage; `unspecified` for the baseline roll. */
  readonly cause?: string;
}

/** Generator litres burned per kW of installed capacity each carried outage night. */
const GENERATOR_BURN_L_PER_KW_NIGHT = 0.05;

/** Extended-systems augmentation (additive and optional). */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly power?: PowerState;
  }
}

/** Upper bound on a single reported outage. */
export const MAX_OUTAGE_DAYS = 30;

export function generatorUsable(state: FarmState): boolean {
  const power = state.extendedSystems?.power;
  if (power === undefined) return false;
  if (
    !power.autoTransfer ||
    power.generatorKw <= 0 ||
    power.generatorFuelL <= 0
  ) {
    return false;
  }
  const assets = state.extendedSystems?.automationAssets?.assets;
  if (assets === undefined) return true;
  return assets.some(
    (asset) =>
      asset.kind === 'generator_auto_transfer' && asset.conditionPct > 0,
  );
}

/** True when power reaches automated equipment. */
export function powerAvailable(state: FarmState): boolean {
  const power = state.extendedSystems?.power;
  if (power === undefined) return true;
  if (power.gridUp) return true;
  return generatorUsable(state);
}

/** Marks the grid down for a bounded number of nights. */
export function reportGridOutage(
  state: FarmState,
  days: number,
  cause = 'unspecified',
):
  | { readonly ok: true; readonly state: FarmState }
  | { readonly ok: false; readonly code: string } {
  if (!Number.isSafeInteger(days) || days < 1 || days > MAX_OUTAGE_DAYS) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const prior = state.extendedSystems?.power;
  return {
    ok: true,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: prior?.generatorKw ?? 0,
          generatorFuelL: prior?.generatorFuelL ?? 0,
          autoTransfer: prior?.autoTransfer ?? false,
          outageDaysRemaining: days,
          cause,
        },
      },
    },
  };
}

/**
 * Litres burned carrying one outage night. The flat 1 L legacy reserve is
 * replaced by a load-based draw from the installed generator capacity, with a
 * one-litre floor so a tiny unit still consumes fuel.
 */
export function generatorBurnForNight(generatorKw: number): number {
  if (!Number.isFinite(generatorKw) || generatorKw <= 0) return 0;
  return Math.max(
    1,
    Math.round(generatorKw * GENERATOR_BURN_L_PER_KW_NIGHT * 100) / 100,
  );
}

/**
 * Advances an outage one night and burns generator fuel when it carries load.
 * Call this after rule evaluation so the reported `outageDaysRemaining` nights
 * are all seen as `gridUp:false` by consumers (no off-by-one skip).
 */
export function advancePowerNight(state: FarmState): FarmState {
  const power = state.extendedSystems?.power;
  if (
    power === undefined ||
    (power.gridUp && power.outageDaysRemaining === 0)
  ) {
    return state;
  }
  const remaining = Math.max(0, power.outageDaysRemaining - 1);
  const carrying = !power.gridUp && generatorUsable(state);
  const burn = carrying ? generatorBurnForNight(power.generatorKw) : 0;
  const { cause: _clearedCause, ...withoutCause } = power;
  const next: PowerState = {
    ...(remaining === 0 ? withoutCause : power),
    outageDaysRemaining: remaining,
    gridUp: remaining === 0,
    generatorFuelL: Math.max(
      0,
      Math.round((power.generatorFuelL - burn) * 100) / 100,
    ),
  };
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, power: next },
  };
}

/** Event ids whose severity can take the grid down. */
const STORM_OUTAGE_EVENT_IDS = [
  'storm',
  'derecho',
  'hail',
  'blizzard',
  'winter_storm',
] as const;

/** Bounded outage length from a storm's severity; null for a non-storm event. */
export function stormOutageDays(eventId: string, severity = 1): number | null {
  if (!(STORM_OUTAGE_EVENT_IDS as readonly string[]).includes(eventId)) {
    return null;
  }
  const bounded = Math.max(
    0,
    Math.min(1, Number.isFinite(severity) ? severity : 1),
  );
  return Math.min(MAX_OUTAGE_DAYS, Math.max(1, Math.ceil(bounded * 4)));
}

/**
 * Storm-driven grid outage entry point for the event system. The event id is
 * persisted as the cause so perception can distinguish a storm outage from the
 * seeded background roll.
 */
export function reportStormGridOutage(
  state: FarmState,
  eventId: string,
  severity = 1,
):
  | { readonly ok: true; readonly state: FarmState }
  | { readonly ok: false; readonly code: string } {
  const days = stormOutageDays(eventId, severity);
  if (days === null) return { ok: false, code: 'NOT_A_STORM' };
  return reportGridOutage(state, days, eventId);
}

/** Adds generator capacity and fuel from an installed automatic-transfer asset. */
export function installGenerator(
  state: FarmState,
  kw: number,
  fuelL: number,
): FarmState {
  const prior = state.extendedSystems?.power;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      power: {
        gridUp: prior?.gridUp ?? true,
        generatorKw: (prior?.generatorKw ?? 0) + Math.max(0, kw),
        generatorFuelL: (prior?.generatorFuelL ?? 0) + Math.max(0, fuelL),
        autoTransfer: true,
        outageDaysRemaining: prior?.outageDaysRemaining ?? 0,
        ...(prior?.cause === undefined ? {} : { cause: prior.cause }),
      },
    },
  };
}
