/**
 * Farm power seam: grid state, backup generation and automation dependency.
 *
 * Optional and additive. With no power seam (the default), all power-dependent
 * systems are treated as supplied, preserving legacy behaviour.
 */
import { uniqueNoticeId } from '../core/ids.ts';
import {
  AUTOMATION_ASSET_PROFILES,
  AUTOMATION_POWER_KW,
} from './automation-profiles.ts';
import type { SimClock } from './clock.ts';
import { fuelDeliveryCostCents } from './fuel-pricing.ts';
import { STRUCTURE_FAILED_CONDITION_PCT } from './infrastructure-service.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postLedgerEntry,
} from './ledger.ts';
import { powerAvailabilityBucketEnabled } from './run-config.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[land-water#Land, leases, and water#Farm utilities#Infrastructure inventory and power]]
/**
 * Rated kW draw by automation asset kind, derived from asset profiles.
 * Purpose: keeps the power seam's published surface while the profile table
 * remains the only source of truth for backup-load sizing.
 * Owner: automation asset profiles. Sync: never mirror literal kW values here.
 */
export { AUTOMATION_POWER_KW };

/** Current power availability. */
export interface PowerState {
  readonly gridUp: boolean;
  readonly generatorKw: number;
  readonly generatorFuelL: number;
  readonly autoTransfer: boolean;
  /** Causal source when a legacy/restored seam grants transfer without a switch asset. */
  readonly autoTransferSource?: 'installed_generator';
  readonly outageDaysRemaining: number;
  /** Opt-in, engine-derived NAV continuity factor in 0..1; absent is neutral. */
  readonly availabilityFactor?: number;
  /** Causal event id for a storm/derecho outage; `unspecified` for the baseline roll. */
  readonly cause?: string;
  /** State-metered kWh waiting to be settled as a grid export. */
  readonly exportMeterKwh?: number;
  /** kWh already settled as grid exports. */
  readonly exportedKwh?: number;
  /** Credit paid by the last export settlement. */
  readonly exportCreditCents?: number;
  /** Cumulative export credit paid. */
  readonly exportCreditTotalCents?: number;
  /** Year/day stamp preventing a second export settlement for the same term. */
  readonly lastExportYearIndex?: number;
  readonly lastExportDay?: number;
  /** Monotonic count of meter credits, so a fresh same-year credit settles. */
  readonly exportCreditSequence?: number;
  /** Credit sequence consumed by the last export settlement. */
  readonly lastExportSequence?: number;
  /** Nights elapsed in the current outage, for the restoration receipt. */
  readonly outageNights?: number;
  /** Generator litres burned so far in the current outage. */
  readonly outageFuelUsedL?: number;
  /** Fuel delivery cost posted so far in the current outage. */
  readonly outageFuelCostCents?: number;
  /** Receipt for the most recently restored outage. */
  readonly lastOutage?: {
    readonly cause: string;
    readonly nights: number;
    readonly generatorFuelUsedL: number;
    readonly fuelCostCents: number;
    readonly endedYearIndex: number;
    readonly endedDay: number;
  };
  /** Reported outage days consumed in the current crop year (annual budget). */
  readonly outageDaysUsedYear?: number;
  /** Total outage nights elapsed in the current crop year. */
  readonly outageDaysTotalYear?: number;
  /** Outage nights in the current crop year where automation load was unserved. */
  readonly outageDaysUnservedYear?: number;
  /** Crop-year stamp for the yearly outage counters; a stale stamp resets them. */
  readonly outageYearIndex?: number;
  /** True when the outage cause was operator-supplied rather than event-driven. */
  readonly simulated?: boolean;
}

/** Published engine-derived net-metering tariff (cents per exported kWh). */
export const POWER_EXPORT_CENTS_PER_KWH = 8;

/**
 * Buyer-side value of the contracted on-farm share of generated energy
 * (cents per kWh). This is an energy-valuation figure used by
 * `settleEnergyContracts`, not the farm's pumping purchase tariff: irrigation
 * energy is priced at `DEFAULT_ELECTRICITY_CENTS_PER_KWH` (12) or the water
 * right's catalog `energyCostCentsPerKwh`, published by `get_water_status`.
 */
export const POWER_BUY_CENTS_PER_KWH = 8;

/** Catalog-backed power prices; absent fields fall back to published values. */
export interface PowerPriceCatalog {
  readonly buyCentsPerKwh?: number;
  readonly exportCentsPerKwh?: number;
}

/** Resolves buy/export prices from catalog state, never from a sale caller. */
export function catalogPowerPrices(prices?: PowerPriceCatalog): {
  readonly buyCentsPerKwh: number;
  readonly exportCentsPerKwh: number;
} {
  const buy = prices?.buyCentsPerKwh;
  const exportPrice = prices?.exportCentsPerKwh;
  return {
    buyCentsPerKwh:
      typeof buy === 'number' && Number.isFinite(buy) && buy >= 0
        ? buy
        : POWER_BUY_CENTS_PER_KWH,
    exportCentsPerKwh:
      typeof exportPrice === 'number' &&
      Number.isFinite(exportPrice) &&
      exportPrice >= 0
        ? exportPrice
        : POWER_EXPORT_CENTS_PER_KWH,
  };
}

/** Generator litres burned per kW of installed capacity each carried outage night. */
const GENERATOR_BURN_L_PER_KW_NIGHT = 0.05;

/** Extended-systems augmentation (additive and optional). */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly power?: PowerState;
  }
}

/** Minimum nights of generator autonomy below which a reserve alert is published. */
export const GENERATOR_LOW_RESERVE_NIGHTS = 2;

/** Fraction of the installed reserve that triggers the low-reserve alert. */
export const GENERATOR_LOW_RESERVE_FRACTION = 0.1;

/** Capacity and fuel reserve installed by registering one generator asset. */
export const GENERATOR_REGISTRATION_KW = 20;
export const GENERATOR_REGISTRATION_FUEL_L = 100;

/**
 * Condition at or below which a registered generator asset cannot carry load.
 * Purpose: the power seam must not treat a failed physical generator as live
 * backup just because its fuel record survives. Owner: power-system; sync:
 * mirrors the infrastructure fixed-structure failure threshold without adding
 * an import edge from the power seam into the machinery/infrastructure chain.
 */
export const GENERATOR_FAILED_CONDITION_PCT = 20;

/** Ledger cost-centre for the farm-wide generator/power budget. */
export const SHARED_POWER_ENTERPRISE_ID = 'shared:power';

/** Upper bound on a single reported outage. */
export const MAX_OUTAGE_DAYS = 30;

/** Published annual cap on reported outage days; resets at each year rollover. */
export const MAX_OUTAGE_DAYS_PER_YEAR = 60;

/**
 * Condition-derived service factor of a registered infrastructure generator.
 * Purpose: a failed `generator` asset must disable backup power even when the
 * power seam still carries a fuel/auto-transfer record. Owner: power-system.
 * Sync: 1 without a registered asset preserves legacy farms; a failed asset
 * derates `generatorUsable` and the capacity checked by `powerAvailable`.
 */
export function generatorInfrastructureFactor(state: FarmState): number {
  const generators = (
    state.extendedSystems?.infrastructure?.assets ?? []
  ).filter((asset) => asset.kind === 'generator');
  if (generators.length === 0) return 1;
  // A failed unit contributes nothing. A serviceable unit contributes capacity
  // in proportion to its condition above the failure floor, so condition
  // 21-100 derates the power seam instead of acting as a hard switch; the best
  // independent source wins (GAT-04).
  const best = generators.reduce((factor, asset) => {
    if (asset.failed === true) return factor;
    if (asset.conditionPct <= GENERATOR_FAILED_CONDITION_PCT) return factor;
    const conditionFactor =
      (asset.conditionPct - GENERATOR_FAILED_CONDITION_PCT) /
      (100 - GENERATOR_FAILED_CONDITION_PCT);
    return Math.max(factor, conditionFactor);
  }, 0);
  return Math.round(best * 1000) / 1000;
}

/** True when at least one registered infrastructure generator is serviceable. */
function hasHealthyGeneratorAsset(state: FarmState): boolean {
  return (state.extendedSystems?.infrastructure?.assets ?? []).some(
    (asset) =>
      asset.kind === 'generator' &&
      asset.failed !== true &&
      asset.conditionPct > GENERATOR_FAILED_CONDITION_PCT,
  );
}

export function generatorUsable(state: FarmState): boolean {
  const power = state.extendedSystems?.power;
  if (power === undefined) return false;
  if (
    !power.autoTransfer ||
    power.generatorKw <= 0 ||
    power.generatorFuelL <= 0 ||
    generatorInfrastructureFactor(state) <= 0
  ) {
    return false;
  }
  const assets = state.extendedSystems?.automationAssets?.assets;
  if (assets === undefined) {
    // No automation seam: backup is only valid when an explicit persisted
    // source records that the installed generator itself supplies transfer.
    return power.autoTransferSource === 'installed_generator';
  }
  const switches = assets.filter(
    (asset) => asset.kind === 'generator_auto_transfer',
  );
  if (switches.length === 0) {
    // A populated automation seam with no transfer switch is not a usable
    // backup path (MEX-01) unless a healthy infrastructure generator supplies
    // the same seam (GAT-04).
    return hasHealthyGeneratorAsset(state);
  }
  const switchHealthy = switches.some((asset) => asset.conditionPct > 0);
  // A worn transfer switch does not disable a healthy infrastructure generator
  // that already supplies the same power seam (GAT-04).
  return switchHealthy || hasHealthyGeneratorAsset(state);
}

/** Rated draw of serviced automation assets; zero when none are installed. */
export function installedAutomationLoadKw(state: FarmState): number {
  return (state.extendedSystems?.automationAssets?.assets ?? [])
    .filter((asset) => asset.conditionPct > 0)
    .reduce(
      (total, asset) => total + (AUTOMATION_POWER_KW[asset.kind] ?? 0),
      0,
    );
}

/**
 * Generator reserve in hours at the generator's own capacity burn, the same
 * authority the low-reserve alert uses (GAT-07). A zero-load farm still
 * publishes a real reserve instead of zero hours contradicting its alert.
 */
export function generatorReserveHoursForState(state: FarmState): number {
  const power = state.extendedSystems?.power;
  if (power === undefined) return 0;
  const burn = generatorBurnForNight(power.generatorKw);
  if (burn <= 0) return 0;
  return (Math.max(0, power.generatorFuelL) / burn) * 24;
}

/** Neutral factor: the consumer reads a missing bucket as full availability. */
export const POWER_AVAILABILITY_NEUTRAL = 1;

/** Precision of the derived bucket (three decimals, no new RNG). */
const POWER_AVAILABILITY_PRECISION = 1000;

/** Event ids whose severity can take the grid down. */
const STORM_OUTAGE_EVENT_IDS = [
  'storm',
  'derecho',
  'hail',
  'blizzard',
  'winter_storm',
] as const;

/** Active storm event whose window covers the current tick, if any. */
export function activeStormOutageEvent(
  state: FarmState,
): { readonly eventId: string; readonly id: string } | undefined {
  const now = state.clock.ticks;
  return [...state.events]
    .reverse()
    .find(
      (event) =>
        (STORM_OUTAGE_EVENT_IDS as readonly string[]).includes(event.eventId) &&
        event.startTick <= now &&
        now < event.expiresAtTick,
    );
}

/** True while an open or escalated power-outage incident exists. */
export function openPowerOutageIncident(state: FarmState): boolean {
  return (state.extendedSystems?.incidents ?? []).some(
    (incident) =>
      incident.kind === 'power_outage' &&
      (incident.status === 'open' || incident.status === 'escalated'),
  );
}

/**
 * True when `report_grid_outage extend` is justified by an active storm event
 * or an open power-outage incident; a caller cannot extend an outage forever on
 * a healthy, storm-free grid.
 */
export function outageExtendBacked(state: FarmState): boolean {
  return (
    activeStormOutageEvent(state) !== undefined ||
    openPowerOutageIncident(state)
  );
}

/** Yearly availability ratio from the current-year outage counters, if any. */
function yearlyAvailabilityRatio(
  power: PowerState,
  yearIndex: number,
): number | undefined {
  if (power.outageYearIndex !== yearIndex) return undefined;
  const total = power.outageDaysTotalYear ?? 0;
  const unserved = power.outageDaysUnservedYear ?? 0;
  if (total <= 0) return undefined;
  return Math.max(0, Math.min(1, 1 - unserved / total));
}

/** Current-tick power availability: grid, generator coverage and endurance. */
function currentPowerAvailabilityFactor(state: FarmState): number {
  const power = state.extendedSystems?.power;
  if (power === undefined || power.gridUp) return POWER_AVAILABILITY_NEUTRAL;
  if (!generatorUsable(state)) return 0;
  const effectiveKw = power.generatorKw * generatorInfrastructureFactor(state);
  const loadKw = installedAutomationLoadKw(state);
  const coverage = loadKw <= 0 ? 1 : Math.min(1, effectiveKw / loadKw);
  if (coverage <= 0) return 0;
  const burn = generatorNightFuelLitres(
    power.generatorKw,
    power.generatorFuelL,
  );
  const nightsCovered = burn > 0 ? power.generatorFuelL / burn : 0;
  const nightsNeeded = Math.max(1, power.outageDaysRemaining);
  const endurance = Math.min(1, nightsCovered / nightsNeeded);
  return Math.max(0, Math.min(1, coverage * endurance));
}

// @lat: [[spatial-realism#Spatial realism#Grid truth]]
/**
 * Derives the NAV availability bucket from real power state: the current-tick
 * grid/generator factor, capped by the crop-year served share so an earlier
 * unhandled outage still leaves a terminal mark after the grid recovers.
 */
export function derivePowerAvailabilityFactor(state: FarmState): number {
  const power = state.extendedSystems?.power;
  if (power === undefined) return POWER_AVAILABILITY_NEUTRAL;
  const current = currentPowerAvailabilityFactor(state);
  const yearly = yearlyAvailabilityRatio(power, state.clock.yearIndex);
  const factor = yearly === undefined ? current : Math.min(current, yearly);
  return (
    Math.round(factor * POWER_AVAILABILITY_PRECISION) /
    POWER_AVAILABILITY_PRECISION
  );
}

/** Published annual power-continuity summary for status tools and observations. */
export function powerContinuitySummary(state: FarmState): {
  readonly availabilityFactor: number;
  readonly outageDaysUsedYear: number;
  readonly outageDaysTotalYear: number;
  readonly outageDaysUnservedYear: number;
  readonly maxOutageDaysPerYear: number;
} {
  const power = state.extendedSystems?.power;
  const sameYear = power?.outageYearIndex === state.clock.yearIndex;
  return {
    availabilityFactor: derivePowerAvailabilityFactor(state),
    outageDaysUsedYear: sameYear ? (power?.outageDaysUsedYear ?? 0) : 0,
    outageDaysTotalYear: sameYear ? (power?.outageDaysTotalYear ?? 0) : 0,
    outageDaysUnservedYear: sameYear ? (power?.outageDaysUnservedYear ?? 0) : 0,
    maxOutageDaysPerYear: MAX_OUTAGE_DAYS_PER_YEAR,
  };
}

// @lat: [[scoring#Scoring and benchmark#NAV and outcomes#Optional NAV buckets and settlement posting#Bucket producers and basis labels]]
/** Adds the derived bucket only on the opt-in path; other fields are untouched. */
export function applyPowerAvailabilityBucket(state: FarmState): FarmState {
  if (!powerAvailabilityBucketEnabled(state.runConfig)) return state;
  const power = state.extendedSystems?.power;
  if (power === undefined) return state;
  const availabilityFactor = derivePowerAvailabilityFactor(state);
  if (power.availabilityFactor === availabilityFactor) return state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      power: { ...power, availabilityFactor },
    },
  };
}

/** Rated draw of one active protected-climate loop (greenhouse/high tunnel). */
export const PROTECTED_CLIMATE_LOAD_KW = 2;

/** Rated draw of one serviceable flower cooler. */
export const FLOWER_COOLER_LOAD_KW = 1.5;

/** Total protected-climate load drawing from the shared power budget. */
export function protectedClimateLoadKw(state: FarmState): number {
  return (
    state.fields.filter(
      (field) =>
        field.greenhouseClimate !== undefined &&
        (field.protectedStructure === undefined ||
          field.protectedStructure.conditionPct === undefined ||
          field.protectedStructure.conditionPct >
            STRUCTURE_FAILED_CONDITION_PCT),
    ).length * PROTECTED_CLIMATE_LOAD_KW
  );
}

/** Total flower-cooler load drawing from the shared power budget. */
export function flowerCoolerLoadKw(state: FarmState): number {
  return (
    state.structures.filter(
      (structure) => structure.coldStore === true && structure.condition > 0,
    ).length * FLOWER_COOLER_LOAD_KW
  );
}

/** Power load shared by automation plus protected climate and coolers. */
export function sharedFacilityLoadKw(state: FarmState): number {
  return protectedClimateLoadKw(state) + flowerCoolerLoadKw(state);
}

/** True when power reaches automated equipment at the installed load. */
export function powerAvailable(state: FarmState): boolean {
  const power = state.extendedSystems?.power;
  if (power === undefined) return true;
  if (power.gridUp) return true;
  const loadKw = installedAutomationLoadKw(state) + sharedFacilityLoadKw(state);
  return (
    generatorUsable(state) &&
    power.generatorKw * generatorInfrastructureFactor(state) >= loadKw
  );
}

/**
 * Actual blocker preventing backup power and the tool that clears it.
 * Purpose: keep Night notices and status reads aligned with the power seam
 * instead of naming a refuel when the switch, capacity or generator is missing.
 * Owner: power system; Sync: `powerAvailable` consumes the same seam fields.
 */
export interface PowerUnavailableReason {
  readonly reason:
    | 'no_generator'
    | 'generator_failed'
    | 'fuel_empty'
    | 'switch_worn'
    | 'load_exceeds_capacity'
    | 'unknown';
  readonly enablingTool:
    | 'buy_automation'
    | 'repair_infrastructure_asset'
    | 'refuel_generator'
    | 'service_automation'
    | 'get_power_status';
  /** Failed registered generator asset ids when `reason` is `generator_failed`. */
  readonly failedGeneratorAssetIds?: readonly string[];
}

/** Derives the concrete backup-power blocker and its recovery tool. */
export function powerUnavailableReason(
  state: FarmState,
): PowerUnavailableReason {
  const power = state.extendedSystems?.power;
  if (power === undefined) {
    return { reason: 'unknown', enablingTool: 'get_power_status' };
  }
  // A failed physical generator is the root blocker: refuelling or buying a
  // transfer switch cannot carry load while the unit is down, so name the
  // repair path and the failed asset ids instead of `refuel_generator`.
  const generators = (
    state.extendedSystems?.infrastructure?.assets ?? []
  ).filter((asset) => asset.kind === 'generator');
  if (generators.length > 0 && generatorInfrastructureFactor(state) <= 0) {
    const failedGeneratorAssetIds = generators
      .filter(
        (asset) =>
          asset.failed === true ||
          asset.conditionPct <= GENERATOR_FAILED_CONDITION_PCT,
      )
      .map((asset) => asset.id)
      .sort();
    return {
      reason: 'generator_failed',
      enablingTool: 'repair_infrastructure_asset',
      ...(failedGeneratorAssetIds.length === 0
        ? {}
        : { failedGeneratorAssetIds }),
    };
  }
  if (power.generatorKw <= 0 || !power.autoTransfer) {
    return { reason: 'no_generator', enablingTool: 'buy_automation' };
  }
  if (power.generatorFuelL <= 0) {
    return { reason: 'fuel_empty', enablingTool: 'refuel_generator' };
  }
  const switches = (
    state.extendedSystems?.automationAssets?.assets ?? []
  ).filter((asset) => asset.kind === 'generator_auto_transfer');
  if (
    switches.length > 0 &&
    !switches.some((asset) => asset.conditionPct > 0) &&
    !hasHealthyGeneratorAsset(state)
  ) {
    return { reason: 'switch_worn', enablingTool: 'service_automation' };
  }
  if (
    power.generatorKw * generatorInfrastructureFactor(state) <
    installedAutomationLoadKw(state) + sharedFacilityLoadKw(state)
  ) {
    return {
      reason: 'load_exceeds_capacity',
      enablingTool: 'buy_automation',
    };
  }
  return { reason: 'unknown', enablingTool: 'get_power_status' };
}

/** Next tool that can clear an unavailable power gate. */
export function powerRecoveryToolForState(state: FarmState): string {
  return powerUnavailableReason(state).enablingTool;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Automation and energy entities]]
/** Marks the grid down for a bounded number of nights. */
export function reportGridOutage(
  state: FarmState,
  days: number,
  cause = 'unspecified',
  extend = false,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly cause: string;
        readonly outageDaysRemaining: number;
      };
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data: {
        readonly cause: string;
        readonly outageDaysRemaining: number;
      };
    } {
  if (!Number.isSafeInteger(days) || days < 1 || days > MAX_OUTAGE_DAYS) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      data: { cause: 'unspecified', outageDaysRemaining: 0 },
    };
  }
  const prior = state.extendedSystems?.power;
  const priorRemaining = prior?.outageDaysRemaining ?? 0;
  if (prior !== undefined && !prior.gridUp && !extend) {
    return {
      ok: false,
      code: 'ALREADY_OUT',
      data: {
        cause: prior.cause ?? 'unspecified',
        outageDaysRemaining: priorRemaining,
      },
    };
  }
  const stormEvent = activeStormOutageEvent(state);
  if (extend && stormEvent === undefined && !openPowerOutageIncident(state)) {
    return {
      ok: false,
      code: 'NO_ACTIVE_STORM',
      data: {
        cause: prior?.cause ?? 'unspecified',
        outageDaysRemaining: priorRemaining,
      },
    };
  }
  const knownCauses = new Set<string>([
    ...STORM_OUTAGE_EVENT_IDS,
    'power_outage',
    'unspecified',
    'unclassified',
  ]);
  const normalizedCause =
    typeof cause === 'string' && knownCauses.has(cause)
      ? cause
      : 'unclassified';
  const callerSimulated =
    cause !== undefined && cause !== 'unspecified' && stormEvent === undefined;
  const causeToStore =
    stormEvent !== undefined
      ? stormEvent.eventId
      : extend && prior?.cause !== undefined
        ? knownCauses.has(prior.cause)
          ? prior.cause
          : 'unclassified'
        : normalizedCause;
  const simulatedToStore =
    stormEvent !== undefined
      ? false
      : extend && prior?.simulated !== undefined
        ? prior.simulated
        : callerSimulated;
  const outageDaysRemaining = extend
    ? Math.min(MAX_OUTAGE_DAYS, Math.max(priorRemaining, days))
    : days;
  const sameYear = prior?.outageYearIndex === state.clock.yearIndex;
  const usedYear = sameYear ? (prior?.outageDaysUsedYear ?? 0) : 0;
  const additionalDays = extend
    ? Math.max(0, outageDaysRemaining - priorRemaining)
    : outageDaysRemaining;
  if (usedYear + additionalDays > MAX_OUTAGE_DAYS_PER_YEAR) {
    return {
      ok: false,
      code: 'ANNUAL_OUTAGE_LIMIT',
      data: {
        cause: causeToStore,
        outageDaysRemaining: priorRemaining,
      },
    };
  }
  return {
    ok: true,
    state: applyPowerAvailabilityBucket({
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        power: {
          ...prior,
          gridUp: false,
          generatorKw: prior?.generatorKw ?? 0,
          generatorFuelL: prior?.generatorFuelL ?? 0,
          autoTransfer: prior?.autoTransfer ?? false,
          outageDaysRemaining,
          cause: causeToStore,
          simulated: simulatedToStore,
          outageYearIndex: state.clock.yearIndex,
          outageDaysUsedYear: usedYear + additionalDays,
          outageDaysTotalYear: sameYear ? (prior?.outageDaysTotalYear ?? 0) : 0,
          outageDaysUnservedYear: sameYear
            ? (prior?.outageDaysUnservedYear ?? 0)
            : 0,
          // A fresh report starts a new outage receipt window; an extend keeps
          // the running night/fuel counters.
          ...(!extend
            ? {
                outageNights: 0,
                outageFuelUsedL: 0,
                outageFuelCostCents: 0,
              }
            : {}),
        },
      },
    }),
    data: { cause: causeToStore, outageDaysRemaining },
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
 * Whole litres actually burned (and priced) on a carried outage night.
 *
 * Both the nightly ledger posting and the reserve alert derive their litre
 * count here, so a generator can never be charged at a different rate than the
 * one it reports to the agent.
 */
export function generatorNightFuelLitres(
  generatorKw: number,
  fuelL: number,
): number {
  const burn = generatorBurnForNight(generatorKw);
  if (burn <= 0 || !Number.isFinite(fuelL) || fuelL <= 0) return 0;
  return Math.max(1, Math.ceil(Math.min(burn, fuelL)));
}

/** Each carried outage night wears the transfer switch by its profile wear rate (GAT-05). */
function wearGeneratorSwitch(state: FarmState): FarmState {
  const assets = state.extendedSystems?.automationAssets?.assets;
  if (assets === undefined) return state;
  let changed = false;
  const worn = assets.map((asset) => {
    if (asset.kind !== 'generator_auto_transfer' || asset.conditionPct <= 0) {
      return asset;
    }
    const wear = AUTOMATION_ASSET_PROFILES[asset.kind]?.wearPerNight ?? 0;
    if (wear <= 0) return asset;
    changed = true;
    return {
      ...asset,
      conditionPct: Math.max(0, asset.conditionPct - wear),
    };
  });
  if (!changed) return state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      automationAssets: { assets: worn },
    },
  };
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
    return applyPowerAvailabilityBucket(state);
  }
  const remaining = Math.max(0, power.outageDaysRemaining - 1);
  const carrying = !power.gridUp && generatorUsable(state);
  const { cause: _clearedCause, ...withoutCause } = power;
  const litres = carrying
    ? generatorNightFuelLitres(power.generatorKw, power.generatorFuelL)
    : 0;
  const costCents = litres > 0 ? fuelDeliveryCostCents(litres) : 0;
  const ledger =
    costCents > 0
      ? postLedgerEntry(
          state.ledger,
          state.clock,
          'Generator fuel: outage night',
          [
            {
              accountId: 'utilities',
              direction: 'debit',
              amountCents: costCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: costCents },
          ],
          undefined,
          undefined,
          SHARED_POWER_ENTERPRISE_ID,
        )
      : state.ledger;
  const nextNightCount = (power.outageNights ?? 0) + 1;
  const fuelUsedTotal =
    Math.round(((power.outageFuelUsedL ?? 0) + litres) * 100) / 100;
  const fuelCostTotal = (power.outageFuelCostCents ?? 0) + costCents;
  const sameYear = power.outageYearIndex === state.clock.yearIndex;
  const outageDaysTotalYear =
    (sameYear ? (power.outageDaysTotalYear ?? 0) : 0) + 1;
  const outageDaysUnservedYear =
    (sameYear ? (power.outageDaysUnservedYear ?? 0) : 0) +
    (powerAvailable(state) ? 0 : 1);
  const next: PowerState = {
    ...(remaining === 0 ? withoutCause : power),
    outageDaysRemaining: remaining,
    gridUp: remaining === 0,
    generatorFuelL: Math.max(
      0,
      Math.round((power.generatorFuelL - litres) * 100) / 100,
    ),
    outageYearIndex: state.clock.yearIndex,
    outageDaysTotalYear,
    outageDaysUnservedYear,
    ...(remaining === 0
      ? {
          lastOutage: {
            cause: power.cause ?? 'unspecified',
            nights: nextNightCount,
            generatorFuelUsedL: fuelUsedTotal,
            fuelCostCents: fuelCostTotal,
            endedYearIndex: state.clock.yearIndex,
            endedDay: state.clock.day,
          },
          outageNights: 0,
          outageFuelUsedL: 0,
          outageFuelCostCents: 0,
        }
      : {
          outageNights: nextNightCount,
          outageFuelUsedL: fuelUsedTotal,
          outageFuelCostCents: fuelCostTotal,
        }),
  };
  const fuelExhausted =
    !next.gridUp &&
    next.generatorKw > 0 &&
    next.autoTransfer &&
    next.generatorFuelL <= 0;
  const notices = fuelExhausted
    ? [
        ...state.notices,
        {
          id: uniqueNoticeId(
            `OUTAGE-FUEL-EXHAUSTED-${state.clock.yearIndex}-${state.clock.day}`,
            state.notices,
          ),
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          phase: state.clock.phase,
          code: 'OUTAGE_FUEL_EXHAUSTED',
          message:
            'Grid outage continues with no generator fuel; call refuel_generator to restore backup power',
          enablingTool: 'refuel_generator',
        },
      ]
    : state.notices;
  const switchWorn = carrying ? wearGeneratorSwitch(state) : state;
  return applyPowerAvailabilityBucket({
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    notices,
    extendedSystems: { ...switchWorn.extendedSystems, power: next },
  });
}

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

// @lat: [[environmental-systems#Environmental systems#Environmental readiness integration]]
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

// @lat: [[scheduler#Work scheduling#Capital automation]]
/**
 * Adds generator capacity and fuel. `grantAutoTransfer: false` installs
 * hardware only: a transfer switch that already exists is preserved, but the
 * call never creates one.
 */
export function installGenerator(
  state: FarmState,
  kw: number,
  fuelL: number,
  options: { readonly grantAutoTransfer?: boolean } = {},
): FarmState {
  const prior = state.extendedSystems?.power;
  const grant = options.grantAutoTransfer !== false;
  const autoTransfer = grant ? true : (prior?.autoTransfer ?? false);
  const hasSwitch = (
    state.extendedSystems?.automationAssets?.assets ?? []
  ).some((asset) => asset.kind === 'generator_auto_transfer');
  const autoTransferSource = grant
    ? hasSwitch
      ? undefined
      : ('installed_generator' as const)
    : prior?.autoTransferSource;
  return applyPowerAvailabilityBucket({
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      power: {
        // Preserve the running outage receipt and yearly counters; an install
        // mid-outage must not erase what already happened.
        ...prior,
        gridUp: prior?.gridUp ?? true,
        generatorKw: (prior?.generatorKw ?? 0) + Math.max(0, kw),
        generatorFuelL: (prior?.generatorFuelL ?? 0) + Math.max(0, fuelL),
        autoTransfer,
        ...(autoTransferSource === undefined ? {} : { autoTransferSource }),
        outageDaysRemaining: prior?.outageDaysRemaining ?? 0,
      },
    },
  });
}

/** Adds metered on-farm generation to the state-owned grid-export meter. */
export function creditPowerExportMeter(
  state: FarmState,
  kwh: number,
): FarmState {
  const power = state.extendedSystems?.power;
  if (!Number.isFinite(kwh) || kwh <= 0) return state;
  // Metering is storage, not payment: a downed grid strands the export cash
  // (settlePowerExport still refuses GRID_DOWN) but the kWh stay on the meter
  // so they can be claimed once the grid returns instead of evaporating.
  const metered = Math.round(kwh);
  return applyPowerAvailabilityBucket({
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      power: {
        ...power,
        gridUp: power?.gridUp ?? true,
        generatorKw: power?.generatorKw ?? 0,
        generatorFuelL: power?.generatorFuelL ?? 0,
        autoTransfer: power?.autoTransfer ?? false,
        outageDaysRemaining: power?.outageDaysRemaining ?? 0,
        exportMeterKwh: (power?.exportMeterKwh ?? 0) + metered,
        exportCreditSequence: (power?.exportCreditSequence ?? 0) + 1,
      },
    },
  });
}

/** Standalone surplus path: metered kWh bounded by installed generation. */
export function standalonePowerSurplusKwh(
  state: FarmState,
  generatedKwh: number,
): number {
  const power = state.extendedSystems?.power;
  if (
    power === undefined ||
    !power.gridUp ||
    !Number.isFinite(generatedKwh) ||
    generatedKwh <= 0
  ) {
    return 0;
  }
  const capacityKw =
    power.generatorKw * generatorInfrastructureFactor(state) +
    installedAutomationLoadKw(state);
  const capKwh = capacityKw * 24;
  return Math.max(0, Math.round(Math.min(generatedKwh, capKwh)));
}

/** Credits a validated standalone surplus onto the state export meter. */
export function creditStandalonePowerSurplus(
  state: FarmState,
  generatedKwh: number,
): FarmState {
  const surplusKwh = standalonePowerSurplusKwh(state, generatedKwh);
  return surplusKwh > 0 ? creditPowerExportMeter(state, surplusKwh) : state;
}

/** Engine-derived quote for the state-metered exportable kWh. */
export function powerExportQuoteCents(
  state: FarmState,
  prices?: PowerPriceCatalog,
): {
  readonly exportableKwh: number;
  readonly tariffCentsPerKwh: number;
  readonly buyCentsPerKwh: number;
  readonly gridDown: boolean;
  readonly creditCents: number;
} {
  const exportableKwh = Math.max(
    0,
    Math.round(state.extendedSystems?.power?.exportMeterKwh ?? 0),
  );
  const tariff = catalogPowerPrices(prices);
  // A grid-down outage strands the meter: the kWh stay visible but no payable
  // credit can be quoted, matching settlePowerExport's GRID_DOWN refusal.
  const gridDown = state.extendedSystems?.power?.gridUp === false;
  return {
    exportableKwh,
    tariffCentsPerKwh: tariff.exportCentsPerKwh,
    buyCentsPerKwh: tariff.buyCentsPerKwh,
    gridDown,
    creditCents: gridDown
      ? 0
      : Math.round(exportableKwh * tariff.exportCentsPerKwh),
  };
}

/**
 * State-only receivable for the metered export balance: the tariff value of
 * the meter regardless of whether the grid is currently up. An outage strands
 * the cash (settlePowerExport refuses GRID_DOWN) but the meter stays intact,
 * so NAV must keep carrying the receivable until it is cashed.
 */
export function powerExportReceivableCents(
  state: FarmState,
  prices?: PowerPriceCatalog,
): number {
  const exportableKwh = Math.max(
    0,
    Math.round(state.extendedSystems?.power?.exportMeterKwh ?? 0),
  );
  if (exportableKwh <= 0) return 0;
  const tariff = catalogPowerPrices(prices);
  return Math.round(exportableKwh * tariff.exportCentsPerKwh);
}

/** Ledger once key binding one metered export settlement to one meter credit. */
export function powerExportSettlementOnceKey(
  yearIndex: number,
  creditSequence: number,
): string {
  return `power-export-settlement:${yearIndex}:${creditSequence}`;
}

/**
 * Settles state-metered grid exports; no caller price or kWh is accepted. The
 * ledger once key (year, meter credit sequence) makes a replay a no-op.
 */
export function settlePowerExport(
  state: FarmState,
  clock: SimClock = state.clock,
  prices?: PowerPriceCatalog,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly exportKwh: number;
        readonly tariffCentsPerKwh: number;
        readonly creditCents: number;
        readonly accumulatedExportKwh: number;
        readonly lastExportYearIndex: number;
        readonly lastExportDay: number;
      };
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data: Record<string, unknown>;
    } {
  const power = state.extendedSystems?.power;
  const quote = powerExportQuoteCents(state, prices);
  // An export needs a live grid: an outage leaves the meter balance intact and
  // names the status tool that discloses the outage instead of posting cash.
  // A usable generator restores farm load, never an islanded grid connection.
  if (power !== undefined && !power.gridUp) {
    return {
      ok: false,
      code: 'GRID_DOWN',
      data: {
        enablingTool: 'get_power_status',
        reason: 'grid_down',
        exportMeterKwh: quote.exportableKwh,
      },
    };
  }
  const creditSequence = power?.exportCreditSequence ?? 0;
  const lastSequence = power?.lastExportSequence;
  const onceKey = powerExportSettlementOnceKey(clock.yearIndex, creditSequence);
  // The once key is tested before the balance: a settlement zeroes the meter,
  // so a replay of an already-paid credit sequence must read ALREADY_SETTLED
  // rather than masquerading as an empty meter (NO_POWER_EXPORT).
  if (
    hasLedgerOnceKey(state.ledger, onceKey) ||
    (power?.lastExportYearIndex === clock.yearIndex &&
      (lastSequence === undefined
        ? creditSequence === 0
        : lastSequence >= creditSequence))
  ) {
    return {
      ok: false,
      code: 'ALREADY_SETTLED',
      data: {
        enablingTool: 'get_power_status',
        exportMeterKwh: quote.exportableKwh,
        lastExportYearIndex: power?.lastExportYearIndex,
        lastExportSequence: lastSequence ?? 0,
        exportCreditSequence: creditSequence,
      },
    };
  }
  if (quote.exportableKwh <= 0 || quote.creditCents <= 0) {
    return {
      ok: false,
      code: 'NO_POWER_EXPORT',
      data: {
        enablingTool: 'settle_energy_contracts',
        exportMeterKwh: quote.exportableKwh,
      },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    'Net-metered power export',
    [
      { accountId: 'cash', direction: 'debit', amountCents: quote.creditCents },
      {
        accountId: 'other_income',
        direction: 'credit',
        amountCents: quote.creditCents,
      },
    ],
    onceKey,
  );
  const accumulatedExportKwh = (power?.exportedKwh ?? 0) + quote.exportableKwh;
  return {
    ok: true,
    state: applyPowerAvailabilityBucket({
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        power: {
          ...power,
          gridUp: power?.gridUp ?? true,
          generatorKw: power?.generatorKw ?? 0,
          generatorFuelL: power?.generatorFuelL ?? 0,
          autoTransfer: power?.autoTransfer ?? false,
          outageDaysRemaining: power?.outageDaysRemaining ?? 0,
          exportMeterKwh: 0,
          exportedKwh: accumulatedExportKwh,
          exportCreditCents: quote.creditCents,
          exportCreditTotalCents:
            (power?.exportCreditTotalCents ?? 0) + quote.creditCents,
          lastExportYearIndex: clock.yearIndex,
          lastExportDay: clock.day,
          lastExportSequence: creditSequence,
          exportCreditSequence: creditSequence,
        },
      },
    }),
    data: {
      exportKwh: quote.exportableKwh,
      tariffCentsPerKwh: quote.tariffCentsPerKwh,
      creditCents: quote.creditCents,
      accumulatedExportKwh,
      lastExportYearIndex: clock.yearIndex,
      lastExportDay: clock.day,
    },
  };
}

/**
 * Published load-shedding mode for grid outages: no per-order shedding, so an
 * outage stops automation through `powerAvailable` and energy shortfalls settle at
 * the contracted floor. A future policy must replace this constant.
 */
export const POWER_LOAD_SHEDDING_MODE = 'skip_all' as const;

/**
 * Load-shedding order documentation hook: order and status callers cite one
 * authority for what an outage does. Document-only, behavior is skip-all.
 */
export function powerLoadSheddingPolicy(state: FarmState): {
  readonly mode: typeof POWER_LOAD_SHEDDING_MODE;
  readonly powerAvailable: boolean;
  readonly automatedLoadKw: number;
  readonly outageDaysRemaining: number;
  readonly enablingTools: readonly string[];
} {
  const power = state.extendedSystems?.power;
  const recoveryTool = powerAvailable(state)
    ? 'get_power_status'
    : powerUnavailableReason(state).enablingTool;
  return {
    mode: POWER_LOAD_SHEDDING_MODE,
    powerAvailable: powerAvailable(state),
    automatedLoadKw: installedAutomationLoadKw(state),
    outageDaysRemaining: power?.outageDaysRemaining ?? 0,
    enablingTools:
      recoveryTool === 'get_power_status'
        ? ['get_power_status']
        : ['get_power_status', recoveryTool],
  };
}

/** Alert describing a generator that cannot carry its configured reserve. */
export interface GeneratorReserveAlert {
  readonly code: 'GENERATOR_LOW_RESERVE';
  readonly id: string;
  readonly message: string;
  readonly enablingTool: 'refuel_generator';
  readonly fuelL: number;
  readonly nightsRemaining: number;
  readonly runsOutDay: number;
}

/** Installed fuel capacity from transfer generators and infrastructure units. */
export function generatorReserveCapacityL(state: FarmState): number {
  if (state.extendedSystems?.power === undefined) return 0;
  const transferCapacity = (
    state.extendedSystems?.automationAssets?.assets ?? []
  )
    .filter((asset) => asset.kind === 'generator_auto_transfer')
    .reduce(
      (total) =>
        total +
        (AUTOMATION_ASSET_PROFILES.generator_auto_transfer.fuelReserveL ?? 0),
      0,
    );
  const infrastructureCount = (
    state.extendedSystems?.infrastructure?.assets ?? []
  ).filter((asset) => asset.kind === 'generator').length;
  const infrastructureCapacity =
    infrastructureCount * GENERATOR_REGISTRATION_FUEL_L;
  const installed = transferCapacity + infrastructureCapacity;
  return installed > 0
    ? installed
    : (AUTOMATION_ASSET_PROFILES.generator_auto_transfer.fuelReserveL ?? 0);
}

/** Low-reserve threshold in outage nights, scaled to the installed reserve. */
export function generatorReserveAlertNights(state: FarmState): number {
  const power = state.extendedSystems?.power;
  if (power === undefined) return GENERATOR_LOW_RESERVE_NIGHTS;
  const burn = generatorBurnForNight(power.generatorKw);
  if (burn <= 0) return GENERATOR_LOW_RESERVE_NIGHTS;
  const reserveNights = generatorReserveCapacityL(state) / burn;
  return Math.max(
    GENERATOR_LOW_RESERVE_NIGHTS,
    Math.ceil(reserveNights * GENERATOR_LOW_RESERVE_FRACTION),
  );
}

/**
 * Published low-reserve alert with the tool that resolves it.
 *
 * A generator with no fuel is already reported as a `generator_refuel`
 * deadline, so this alert covers the positive-but-insufficient case. The
 * threshold is a fraction of the installed reserve, measured in whole outage
 * nights at the installed capacity burn.
 */
export function lowGeneratorReserveAlert(
  state: FarmState,
  yearIndex: number = state.clock.yearIndex,
  day: number = state.clock.day,
): GeneratorReserveAlert | undefined {
  const power = state.extendedSystems?.power;
  if (power === undefined) return undefined;
  const litres = generatorNightFuelLitres(
    power.generatorKw,
    power.generatorFuelL,
  );
  if (litres <= 0 || power.generatorFuelL <= 0) return undefined;
  const thresholdNights = generatorReserveAlertNights(state);
  const nightsRemaining = power.generatorFuelL / litres;
  if (nightsRemaining > thresholdNights) return undefined;
  return {
    code: 'GENERATOR_LOW_RESERVE',
    id: `power:low_reserve:${yearIndex}:${day}`,
    message: `Generator fuel covers ${nightsRemaining.toFixed(1)} outage night(s); refuel_generator to restore a ${thresholdNights}-night reserve`,
    enablingTool: 'refuel_generator',
    fuelL: power.generatorFuelL,
    nightsRemaining,
    runsOutDay: day + Math.floor(nightsRemaining),
  };
}
