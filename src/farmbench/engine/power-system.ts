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
}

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
  if (!power.autoTransfer || power.generatorKw <= 0 || power.generatorFuelL <= 0) {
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
        },
      },
    },
  };
}

/** Advances an outage one night and burns generator fuel when it carries load. */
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
  const next: PowerState = {
    ...power,
    outageDaysRemaining: remaining,
    gridUp: remaining === 0,
    generatorFuelL: Math.max(0, power.generatorFuelL - (carrying ? 1 : 0)),
  };
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, power: next },
  };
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
      },
    },
  };
}
