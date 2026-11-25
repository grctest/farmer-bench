/** Calculates machine operation, fuel use, wear, repair, and condition changes. */

export {
  axleLimitLb,
  CALIBRATED_MACHINERY,
  dryingFuelGalPerBuPerPoint,
  loadedWageCentsPerHour,
  springFrostRestrictionsActive,
} from './calibrated-livestock.ts';

// @lat: [[machinery-labor#Machinery, labor, and stores#Fuel and logistics]]
import {
  DIESEL_PRICE_CENTS_PER_L,
  FUEL_BULK_DISCOUNT_TIERS,
  FUEL_DELIVERY_FEE_CENTS_PER_L,
  fuelBulkDiscountRate,
  fuelDeliveryCostCents,
} from './fuel-pricing.ts';

export {
  DIESEL_PRICE_CENTS_PER_L,
  FUEL_BULK_DISCOUNT_TIERS,
  FUEL_DELIVERY_FEE_CENTS_PER_L,
  fuelBulkDiscountRate,
  fuelDeliveryCostCents,
};

import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  commodityReferenceMovePct,
  macroAdjustedUnitPriceCents,
} from './input-market.ts';
import type {
  FarmState,
  MachineState,
  SupplyShockState,
} from './state/types.ts';
import {
  activeSupplyShocks,
  supplyShockPriceMultiplier,
} from './supply-shocks.ts';
import { appraisalResaleCents } from './transaction-friction.ts';
import { neglectUpliftPct } from './upkeep.ts';

declare module './state/land-state.ts' {
  interface MachineState {
    readonly mudWorkHours?: number;
    readonly weatherWearDeltaPct?: number;
    readonly coldStartRiskPct?: number;
    readonly layUpRequested?: boolean;
    readonly lastColdExposureYearIndex?: number;
    readonly lastColdExposureDay?: number;
    readonly coldExposureCount?: number;
  }
}

/**
 * Weather/soil context available to wear and fuel at the point of work. Every
 * field is optional so a caller without a soil or weather seam stays neutral.
 */
export interface MachineWeatherContext {
  /** Plant-available water fraction (waterMm / fieldCapacityMm), 0..1. */
  readonly waterFraction?: number;
  /** Field soil temperature in Celsius. */
  readonly temperatureC?: number;
  /** Trafficability reason from the soil seam. */
  readonly trafficabilityReason?: string;
  /** Explicit freezing flag; derived from temperature when omitted. */
  readonly freezing?: boolean;
  /** True when an operator deliberately works ground marked untrafficable. */
  readonly trafficOverride?: boolean;
}

/** Water fraction above which working a field counts as mud. */
const MUD_WEAR_WATER_FRACTION = 0.85;
/** Soil temperature below which working a field counts as frozen-ground work. */
const FROZEN_WORK_TEMPERATURE_C = 2;
/** Wear multiplier applied to work on saturated ground. */
const MUD_WEAR_MULTIPLIER = 2.5;
/** Wear multiplier applied to work on frozen ground. */
const FROZEN_WEAR_MULTIPLIER = 1.6;
/** Extra wear multiplier applied to cold-season work. */
export const COLD_WEAR_MULTIPLIER = 2;
/** Fuel-burn uplift share for saturated-ground work. */
const MUD_FUEL_UPLIFT = 0.15;
/** Fuel-burn uplift share for frozen-ground work. */
const FROZEN_FUEL_UPLIFT = 0.05;
/** Extra wear multiplier when an operator forces work on untrafficable ground. */
const FORCED_WORK_WEAR_MULTIPLIER = 1.5;
/** Extra fuel uplift when an operator forces work on untrafficable ground. */
const FORCED_WORK_FUEL_UPLIFT = 0.1;

// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
/** Bounded wear multiplier from the soil/weather conditions of the worked field. */
export function weatherWearMultiplier(
  context: MachineWeatherContext | undefined,
): number {
  if (context === undefined) return 1;
  const water = context.waterFraction;
  const temperature = context.temperatureC;
  const frozen =
    context.freezing === true ||
    (typeof temperature === 'number' &&
      Number.isFinite(temperature) &&
      temperature < FROZEN_WORK_TEMPERATURE_C);
  const muddy =
    typeof water === 'number' &&
    Number.isFinite(water) &&
    water >= MUD_WEAR_WATER_FRACTION;
  const base = muddy
    ? MUD_WEAR_MULTIPLIER
    : frozen
      ? FROZEN_WEAR_MULTIPLIER
      : 1;
  const multiplier =
    base * (context.trafficOverride === true ? FORCED_WORK_WEAR_MULTIPLIER : 1);
  return Math.round(multiplier * 10_000) / 10_000;
}

/** Bounded fuel uplift share from the soil/conditions of the worked field. */
export function terrainFuelUplift(
  context: MachineWeatherContext | undefined,
): number {
  if (context === undefined) return 0;
  const water = context.waterFraction;
  const temperature = context.temperatureC;
  const frozen =
    context.freezing === true ||
    (typeof temperature === 'number' &&
      Number.isFinite(temperature) &&
      temperature < FROZEN_WORK_TEMPERATURE_C);
  const muddy =
    typeof water === 'number' &&
    Number.isFinite(water) &&
    water >= MUD_WEAR_WATER_FRACTION;
  const base = muddy ? MUD_FUEL_UPLIFT : frozen ? FROZEN_FUEL_UPLIFT : 0;
  const uplift =
    base + (context.trafficOverride === true ? FORCED_WORK_FUEL_UPLIFT : 0);
  return Math.round(uplift * 10_000) / 10_000;
}

/** Structured machine wear input exchanged between machinery callers. */
export interface MachineWearInput {
  readonly hours: number;
  readonly wearFactor: number;
  readonly weather?: MachineWeatherContext;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
/** Shared machine service interval hours constant used across machinery calculations. */
export const MACHINE_SERVICE_INTERVAL_HOURS = 100;
const PROVISIONAL_SERVICE_PARTS_RATE = 0.02;
const PROVISIONAL_SERVICE_FEE_CENTS = 12_000;

/** Returns the remaining operating hours before routine service is due. */
export function machineHoursUntilService(machine: MachineState): number {
  const engineHours = machine.engineHours ?? 0;
  const lastServiceEngineHours = machine.lastServiceEngineHours ?? engineHours;
  return Math.max(
    0,
    MACHINE_SERVICE_INTERVAL_HOURS - (engineHours - lastServiceEngineHours),
  );
}

/** Estimates parts and service-fee costs for routine machine maintenance. */
export function machineMaintenanceCostCents(machine: MachineState): number {
  const machineValue = machine.purchaseCostCents ?? machine.resaleValueCents;
  return (
    Math.round(machineValue * PROVISIONAL_SERVICE_PARTS_RATE) +
    PROVISIONAL_SERVICE_FEE_CENTS
  );
}

/** Applies distance/time-based wear to a machine. */
export function applyMachineWear(
  machine: MachineState,
  input: MachineWearInput,
): MachineState {
  const hours = Math.max(0, input.hours);
  const weatherMultiplier = weatherWearMultiplier(input.weather);
  const baseWear = hours * input.wearFactor * 0.1;
  const wearPoints = Math.min(5, baseWear * weatherMultiplier);
  const condition = Math.max(0, machine.condition - wearPoints);
  const engineHours =
    machine.engineHours === null ? hours : machine.engineHours + hours;
  return {
    ...withRecomputedResale(machine, condition),
    engineHours,
    ...(weatherMultiplier > 1
      ? {
          mudWorkHours:
            Math.round(((machine.mudWorkHours ?? 0) + hours) * 100) / 100,
          weatherWearDeltaPct:
            Math.round((wearPoints - baseWear) * 10_000) / 10_000,
        }
      : {}),
  };
}

/** Returns breakdown probability for the supplied operating hours. */
export function breakdownHazard(machine: MachineState, hours: number): number {
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError(
      'operating hours must be a non-negative finite number',
    );
  }
  if (hours === 0) return 0;
  const conditionFactor = (100 - machine.condition) / 100;
  const hoursFactor = Math.min(1, hours / 10);
  return Math.min(0.25, 0.01 + 0.15 * conditionFactor * hoursFactor);
}

/** Returns the work-rate modifier for a machine's condition band. */
export function machineWorkRateFactor(condition: number): number {
  if (!Number.isFinite(condition) || condition < 0 || condition > 100) {
    throw new RangeError('machine condition must be between 0 and 100');
  }
  if (condition >= 70) return 1;
  const bandCondition = Math.max(40, condition);
  return 0.8 + ((bandCondition - 40) / 30) * 0.1;
}

/** Rolls whether a machine breaks down during a work window. */
export function rollBreakdown(
  seed: string,
  day: number,
  phase: string,
  machineId: string,
  probability: number,
  yearIndex = 0,
): boolean {
  return (
    uniform(
      seed,
      'machinery',
      day,
      rngPhaseCoordinate(yearIndex, phase, 'machine', machineId),
      0,
    ) < probability
  );
}

/** Repairs a machine, restoring condition and recording cost. */
export function repairMachine(
  machine: MachineState,
  conditionGain: number,
  costCents: number,
): { machine: MachineState; costCents: number } {
  return {
    machine: withRecomputedResale(machine, machine.condition + conditionGain),
    costCents: Math.max(0, Math.round(costCents)),
  };
}

/** Returns the stable full-condition value basis for a machine. */
export function fullConditionValueCents(machine: MachineState): number {
  if (machine.fullConditionValueCents !== undefined) {
    return machine.fullConditionValueCents;
  }
  return machine.condition > 0
    ? (machine.resaleValueCents * 100) / machine.condition
    : machine.resaleValueCents;
}

/** Estimates machinery resale value after accounting for its current condition. */
export function resaleValueAtCondition(
  machine: MachineState,
  condition: number,
): number {
  return Math.max(
    0,
    Math.round(
      (fullConditionValueCents(machine) *
        Math.max(0, Math.min(100, condition))) /
        100,
    ),
  );
}

/**
 * Canonical condition-write site: stamp a machine's condition and recompute its
 * resale from the stable full-condition basis in the same write. Every caller
 * that changes condition (wear, repair, shop jobs, event damage, calibration)
 * routes through here so a value can never be left stale at the old condition.
 */
export function withRecomputedResale(
  machine: MachineState,
  condition: number,
): MachineState {
  const bounded = Math.max(0, Math.min(100, condition));
  const fullCondition = fullConditionValueCents(machine);
  return {
    ...machine,
    condition: bounded,
    fullConditionValueCents: fullCondition,
    resaleValueCents: realisticResaleValueCents(machine, bounded),
  };
}

/**
 * Realistic cash resale basis: condition once, then hours/age depreciation and
 * the published resale haircut. NAV and sale quote share this basis so a paper
 * value can never exceed what the machine actually fetches.
 */
export function realisticResaleValueCents(
  machine: MachineState,
  condition: number,
): number {
  return appraisalResaleCents({
    appraisalCents: resaleValueAtCondition(machine, condition),
    engineHours: Math.max(0, machine.engineHours ?? 0),
    ageYears: machineAgeYears(machine.engineHours),
    haircutPct: USED_MACHINE_SALE_HAIRCUT_PCT,
  });
}

/** Refuels a tank without exceeding capacity. */
export function refuelTank(
  currentLitres: number,
  amountLitres: number,
  capacityLitres: number,
): number {
  return Math.max(0, Math.min(capacityLitres, currentLitres + amountLitres));
}

/* ------------------------------------------------------------------ */
/* 09 machinery gaps: acquisition lead times, used market, configure, */
/* repair-as-time, fuel logistics, combine setup, auction economics. */
/* ------------------------------------------------------------------ */

/** Condition below which a machine is grounded until serviced. */
export const GROUNDED_CONDITION = 40;

/** Condition a used-market machine arrives in. */
export const USED_MACHINE_CONDITION = 58;

/** Service interval for road distance. */
export const MACHINE_SERVICE_DISTANCE_KM = 500;

/** Fallback lead times (days) when the catalog carries no lead_time_days. */
export const FALLBACK_LEAD_TIME_DAYS: Readonly<Record<string, number>> = {
  specialist: 28,
  T3: 28,
  T2: 14,
};

/** Lead time in days for a new unit of the given equipment. */
export function equipmentLeadTimeDays(equipment: {
  readonly lead_time_days?: number | null;
  readonly kind?: string;
  readonly tier?: string;
}): number {
  if (
    typeof equipment.lead_time_days === 'number' &&
    Number.isSafeInteger(equipment.lead_time_days) &&
    equipment.lead_time_days >= 0
  ) {
    return equipment.lead_time_days;
  }
  if (equipment.kind === 'specialist')
    return FALLBACK_LEAD_TIME_DAYS['specialist'] ?? 28;
  if (equipment.tier === 'T3') return FALLBACK_LEAD_TIME_DAYS['T3'] ?? 28;
  if (equipment.tier === 'T2') return FALLBACK_LEAD_TIME_DAYS['T2'] ?? 14;
  return 0;
}

/** Calendar ordinal for a crop-year day (1-based day within a 365-day year). */
export function dayOrdinal(yearIndex: number, day: number): number {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('year index must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(day) || day < 1 || day > 365) {
    throw new RangeError('day must be between 1 and 365');
  }
  return yearIndex * 365 + day;
}

/** Delivery ordinal for an ordered machine, or null when yard-immediate. */
export function machineAvailableOrdinal(machine: MachineState): number | null {
  if (
    machine.availableYearIndex === undefined ||
    machine.availableDay === undefined
  ) {
    return null;
  }
  return dayOrdinal(machine.availableYearIndex, machine.availableDay);
}

/** Whether a machine has been delivered and may be bound to work. */
export function machineDelivered(
  machine: MachineState,
  yearIndex: number,
  day: number,
): boolean {
  const available = machineAvailableOrdinal(machine);
  if (available === null) return true;
  return dayOrdinal(yearIndex, day) >= available;
}

/** Whether a machine is grounded until serviced (condition < 40). */
export function machineGrounded(machine: MachineState): boolean {
  return machine.condition < GROUNDED_CONDITION;
}

/** Whether routine service is overdue on hours (500 km element is tracked by trucks). */
export function machineServiceOverdue(machine: MachineState): boolean {
  return machineHoursUntilService(machine) <= 0;
}

/**
 * Upkeep hook for machinery: overdue service plus deferred-upkeep debt lift
 * the breakdown probability. Debt points are proxied from overdue hours
 * (10 points per 100 overdue hours, capped) so the hook bites without a
 * second ledger; the notice cites the neglected `machinery` upkeep class.
 */
export function machineryNeglectUpliftPct(machine: MachineState): number {
  const overdueHours = Math.max(
    0,
    (machine.engineHours ?? 0) -
      (machine.lastServiceEngineHours ?? 0) -
      MACHINE_SERVICE_INTERVAL_HOURS,
  );
  const debtPoints = Math.min(40, Math.floor(overdueHours / 10));
  const uplift = neglectUpliftPct(debtPoints, 'breakdown');
  return Math.round((uplift + (overdueHours > 0 ? 0.02 : 0)) * 10_000) / 10_000;
}

/* ---------------- configure / attach / headers ------------------ */

/** Hours lost switching an attachment or header at the field edge. */
export const ATTACH_SWITCH_HOURS = 0.5;
/** Shared header switch hours constant used across machinery calculations. */
export const HEADER_SWITCH_HOURS = 1;

/** Travel speed assumed for the field-edge switch trip (km/h). */
export const SWITCH_TRAVEL_KMH = 8;

/** Named configure code variant used across machinery. */
export type ConfigureCode =
  | 'IMPLEMENT_INCOMPATIBLE'
  | 'UNKNOWN_IMPLEMENT'
  | 'UNKNOWN_HEADER';

/** Named configure check variant used across machinery. */
export type ConfigureCheck =
  | {
      readonly ok: true;
      readonly switchHours: number;
      readonly switchKm: number;
      readonly attachChanged: boolean;
      readonly headerChanged: boolean;
    }
  | {
      readonly ok: false;
      readonly code: ConfigureCode;
      readonly reason: string;
    };

/**
 * Validates binding an implement and/or header to a power unit.
 * Crop-scope header checks run at activation (the crop is known there).
 */
export function checkMachineConfigure(input: {
  readonly powerHp: number | null;
  readonly requiredPowerHp?: number | null | undefined;
  readonly implementCapabilities?: readonly string[] | undefined;
  readonly operation?: string | undefined;
  readonly currentAttachmentId?: string | undefined;
  readonly currentHeaderId?: string | undefined;
  readonly nextAttachmentId?: string | undefined;
  readonly nextHeaderId?: string | undefined;
}): ConfigureCheck {
  const {
    powerHp,
    requiredPowerHp,
    implementCapabilities,
    operation,
    currentAttachmentId,
    currentHeaderId,
    nextAttachmentId,
    nextHeaderId,
  } = input;
  if (
    nextAttachmentId !== undefined &&
    requiredPowerHp !== undefined &&
    requiredPowerHp !== null
  ) {
    if (powerHp === null || powerHp < requiredPowerHp) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        reason:
          `implement needs ${requiredPowerHp} hp but the power unit offers ` +
          `${powerHp ?? 'unknown'} hp`,
      };
    }
  }
  if (
    nextAttachmentId !== undefined &&
    operation !== undefined &&
    implementCapabilities !== undefined &&
    !implementCapabilities.includes(operation)
  ) {
    return {
      ok: false,
      code: 'IMPLEMENT_INCOMPATIBLE',
      reason: `implement cannot perform ${operation}`,
    };
  }
  const attachChanged =
    nextAttachmentId !== undefined && nextAttachmentId !== currentAttachmentId;
  const headerChanged =
    nextHeaderId !== undefined && nextHeaderId !== currentHeaderId;
  const switchHours =
    (attachChanged ? ATTACH_SWITCH_HOURS : 0) +
    (headerChanged ? HEADER_SWITCH_HOURS : 0);
  return {
    ok: true,
    switchHours,
    switchKm: Math.round(switchHours * SWITCH_TRAVEL_KMH * 100) / 100,
    attachChanged,
    headerChanged,
  };
}

/** Whether a header's crop scope covers the harvested crop. */
export function headerCoversCrop(
  cropScope: readonly string[],
  cropId: string,
): boolean {
  return cropScope.includes(cropId);
}

/* ---------------- repair as time, not just cash ----------------- */

/** Express repair price multiplier. */
export const REPAIR_EXPRESS_MULTIPLIER = 1.5;

/** Dealer parts delay in days: stocked is same-repair, ordered takes days. */
export function repairPartsDelayDays(
  partsInStock: boolean,
  peakSeason: boolean,
): number {
  if (partsInStock) return 0;
  return peakSeason ? 5 : 2;
}

/** Peak-season repair window: planting (days 110–150) and harvest (270–310). */
export function isPeakRepairSeason(day: number): boolean {
  return (day >= 110 && day <= 150) || (day >= 270 && day <= 310);
}

/** Calendar downtime in days for a repair job. */
export function repairDowntimeDays(input: {
  readonly conditionGain: number;
  readonly express: boolean;
  readonly partsInStock: boolean;
  readonly peakSeason: boolean;
  /** Yard repairs run a day shorter (crew labour); dealer queue runs longer. */
  readonly vendor?: 'yard' | 'dealer';
}): number {
  const {
    conditionGain,
    express,
    partsInStock,
    peakSeason,
    vendor = 'dealer',
  } = input;
  if (!Number.isFinite(conditionGain) || conditionGain <= 0) {
    throw new RangeError('condition gain must be finite and positive');
  }
  if (vendor !== 'yard' && vendor !== 'dealer') {
    throw new RangeError('repair vendor must be yard or dealer');
  }
  const base = conditionGain <= 20 ? 2 : 4;
  const downtime =
    base +
    repairPartsDelayDays(partsInStock, peakSeason) -
    (express ? 1 : 0) -
    (vendor === 'yard' ? 1 : 0);
  return Math.max(1, downtime);
}

/** Cost of a repair job, with the express premium applied. */
export function repairQuoteCents(
  resaleValueCents: number,
  conditionGainApplied: number,
  express: boolean,
): number {
  const base = Math.max(
    1,
    Math.round((resaleValueCents * conditionGainApplied) / 100),
  );
  return express
    ? Math.max(1, Math.round(base * REPAIR_EXPRESS_MULTIPLIER))
    : base;
}

/**
 * Dealer repair quote against the machine's current NAV (resale) basis rather
 * than the full-condition basis, so the cash charge and the asset's carrying
 * value use the same published scale. The published quote helper remains the
 * single source of the parts/fee and express maths.
 */
export function dealerRepairQuoteCents(
  machine: MachineState,
  conditionGainApplied: number,
  express: boolean,
): number {
  return repairQuoteCents(
    resaleValueAtCondition(machine, machine.condition),
    conditionGainApplied,
    express,
  );
}

/** Increase in machinery NAV when a repair restores condition. */
export function repairValueGainCents(
  machine: MachineState,
  conditionGainApplied: number,
): number {
  const restoredCondition = Math.min(
    100,
    machine.condition + conditionGainApplied,
  );
  return Math.max(
    0,
    resaleValueAtCondition(machine, restoredCondition) -
      resaleValueAtCondition(machine, machine.condition),
  );
}

/** NAV change after a repair's asset uplift and cash charge are both booked. */
export function repairNetNavCents(
  machine: MachineState,
  conditionGainApplied: number,
  costCents: number,
): number {
  return (
    repairValueGainCents(machine, conditionGainApplied) - Math.max(0, costCents)
  );
}

/** Ready tick for downtime measured in whole days (4 phases per day). */
export function readyTickAfterDays(currentTick: number, days: number): number {
  if (!Number.isSafeInteger(currentTick) || currentTick < 0) {
    throw new RangeError('current tick must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(days) || days < 0) {
    throw new RangeError('downtime days must be a non-negative safe integer');
  }
  return currentTick + days * 4;
}

/* ---------------- factory options -------------------- */

/**
 * Factory options for `configure_machine` and the buy and lease path.
 * Options move capability (via a required attachment capability that
 * fails closed), stamped weight (which feeds planting compaction inputs
 * through the existing `configure.implementWeightKg` seam — no second
 * compaction model), and price (charged through the existing ledger).
 */
export interface MachineFactoryOption {
  readonly id: string;
  readonly label: string;
  /**
   * Attachment capability the option requires. A planter-only option on a
   * tillage implement is refused with IMPLEMENT_INCOMPATIBLE, never
   * silently fitted.
   */
  readonly requiresCapability?: string;
  readonly weightKg: number;
  readonly priceCents: number;
}

/** Shared machine factory options constant used across machinery calculations. */
export const MACHINE_FACTORY_OPTIONS: readonly MachineFactoryOption[] = [
  {
    id: 'no_till_coulter',
    label: 'No-till coulter kit',
    requiresCapability: 'plant',
    weightKg: 250,
    priceCents: 45_000,
  },
  {
    id: 'precision_seed_meter',
    label: 'Precision seed meter',
    requiresCapability: 'plant',
    weightKg: 40,
    priceCents: 85_000,
  },
  {
    id: 'lime_spreader_kit',
    label: 'Lime spreader kit',
    requiresCapability: 'fertilize',
    weightKg: 400,
    priceCents: 60_000,
  },
  {
    id: 'wheel_ballast_package',
    label: 'Wheel ballast package',
    weightKg: 800,
    priceCents: 25_000,
  },
  {
    id: 'guidance_rtk_kit',
    label: 'RTK guidance kit',
    weightKg: 15,
    priceCents: 120_000,
  },
];

/** Looks up factory options by id, failing closed on unknown ids. */
export function resolveFactoryOptions(
  ids: readonly string[],
): readonly MachineFactoryOption[] {
  return ids.map((id) => {
    const found = MACHINE_FACTORY_OPTIONS.find((option) => option.id === id);
    if (found === undefined) {
      throw new RangeError(`unknown factory option: ${id}`);
    }
    return found;
  });
}

/** Summed weight and price deltas for a set of factory options. */
export function factoryOptionsAdjustments(ids: readonly string[]): {
  readonly weightKg: number;
  readonly priceCents: number;
} {
  const options = resolveFactoryOptions(ids);
  return {
    weightKg: options.reduce((total, option) => total + option.weightKg, 0),
    priceCents: options.reduce((total, option) => total + option.priceCents, 0),
  };
}

/* ---------------- weight-driven fuel burn ----------------- */

/**
 * Fuel-burn uplift share (0..0.15) from configured machine weight. Heavy
 * outfits pull harder; the tick folds this into the burn alongside the
 * calibration debits so option/ballast weight moves fuel, not just soil.
 */
export function machineWeightFuelUpliftPct(input: {
  readonly implementWeightKg?: number;
  readonly ballastKg?: number;
}): number {
  const implement = Math.max(0, input.implementWeightKg ?? 0);
  const ballast = Math.max(0, input.ballastKg ?? 0);
  if (
    (input.implementWeightKg !== undefined &&
      !Number.isFinite(input.implementWeightKg)) ||
    (input.ballastKg !== undefined && !Number.isFinite(input.ballastKg))
  ) {
    throw new RangeError('machine weights must be finite');
  }
  return (
    Math.round(Math.min(0.15, (implement + ballast) / 200_000) * 10_000) /
    10_000
  );
}

/**
 * Work-order fuel posting: one expense account (`fuel`) debited at the
 * marginal delivered price, with the matching credit to the diesel inventory
 * asset instead of a second cash/expense track.
 */
export function fuelConsumptionPosting(
  burnLitres: number,
  dieselCentsPerL: number = DIESEL_PRICE_CENTS_PER_L,
): {
  readonly fuelCents: number;
  readonly entries: readonly {
    readonly accountId: string;
    readonly direction: 'debit' | 'credit';
    readonly amountCents: number;
  }[];
} {
  const fuelCents = Math.max(
    1,
    Math.round(
      burnLitres * deliveredFuelPriceCentsPerL(burnLitres, dieselCentsPerL),
    ),
  );
  return {
    fuelCents,
    entries: [
      { accountId: 'fuel', direction: 'debit', amountCents: fuelCents },
      { accountId: 'inventory', direction: 'credit', amountCents: fuelCents },
    ],
  };
}

/** Effective delivered price per litre after the bulk tier. */
export function deliveredFuelPriceCentsPerL(
  litres: number,
  dieselCentsPerL: number = DIESEL_PRICE_CENTS_PER_L,
): number {
  if (!Number.isFinite(litres) || litres < 0) {
    throw new RangeError('litres must be finite and non-negative');
  }
  return (
    (dieselCentsPerL + FUEL_DELIVERY_FEE_CENTS_PER_L) *
    (1 - fuelBulkDiscountRate(litres))
  );
}

/* ---------------- fuel as logistics ----------------------------- */

/** Yard diesel tank capacity in litres. */
export const YARD_TANK_CAPACITY_L = 2000;

/** Shared elevator pump premium cents per l constant used across machinery calculations. */
export const ELEVATOR_PUMP_PREMIUM_CENTS_PER_L = 20;

/** Machine tanks keep 5 L as an unreachable pickup reserve floor. */
export const FUEL_TANK_RESERVE_L = 5;

/** Catalog shape the shared diesel quoter reads (a published product row). */
export interface DieselCatalogQuote {
  readonly base_price?: { readonly amount_cents: number } | null;
  readonly price_index?: string | null;
}

/** Inputs to the one shared catalog/shock/macro diesel quote. */
export interface DieselQuoteInput {
  /** Catalog diesel product; the published 120c/L fallback applies when absent. */
  readonly catalogProduct?: DieselCatalogQuote | null | undefined;
  readonly supplyShocks?: SupplyShockState | undefined;
  readonly market?: FarmState['market'] | undefined;
  readonly yearIndex: number;
  readonly day: number;
  readonly productId?: string | undefined;
}

/**
 * The single diesel quote shared by input orders and yard-fuel/refuel paths:
 * catalog base when published (120c/L otherwise), then the fuel/supply-shock
 * price multiplier and the same macro coupling `placeInputOrder` applies.
 */
export function dieselQuoteCentsPerL(input: DieselQuoteInput): number {
  const catalogCents = input.catalogProduct?.base_price?.amount_cents;
  const base =
    typeof catalogCents === 'number' &&
    Number.isFinite(catalogCents) &&
    catalogCents > 0
      ? catalogCents
      : DIESEL_PRICE_CENTS_PER_L;
  const active = activeSupplyShocks(input.supplyShocks?.records, {
    yearIndex: input.yearIndex,
    day: input.day,
  });
  const multiplier = supplyShockPriceMultiplier(
    active,
    'fuel',
    input.productId ?? 'diesel',
  );
  const shocked = Math.max(1, Math.round(base * multiplier));
  const market = input.market;
  const commodityMove =
    market === undefined
      ? 0
      : commodityReferenceMovePct(
          market.pricesCents['corn'] ?? 0,
          market.priceProfiles?.['corn']?.basePriceCents ?? 0,
        );
  return macroAdjustedUnitPriceCents(
    shocked,
    input.catalogProduct?.price_index ?? 'diesel',
    commodityMove,
  );
}

/** Notice code published when a machine tank is at or below its reserve. */
export const FUEL_RESERVE_LOW_ALERT_CODE = 'FUEL_RESERVE_LOW';

/** Bounded readout of a machine tank's reserve position for observations. */
export interface LowFuelReserveObservation {
  readonly fuelTankL: number;
  readonly reserveL: number;
  readonly usableL: number;
  readonly lowReserve: boolean;
  readonly alertCode: typeof FUEL_RESERVE_LOW_ALERT_CODE | null;
}

/** Named observation/alert helper: tank litres above the reserve floor. */
export function lowFuelReserveObservation(
  machine: Pick<MachineState, 'fuelTankL'>,
): LowFuelReserveObservation {
  const fuelTankL = Math.max(0, machine.fuelTankL ?? 0);
  const usableL = Math.max(
    0,
    Math.round((fuelTankL - FUEL_TANK_RESERVE_L) * 100) / 100,
  );
  const lowReserve = usableL <= 0;
  return {
    fuelTankL,
    reserveL: FUEL_TANK_RESERVE_L,
    usableL,
    lowReserve,
    alertCode: lowReserve ? FUEL_RESERVE_LOW_ALERT_CODE : null,
  };
}

/**
 * Draws work-phase burn from above the reserve floor. The tank never falls
 * below FUEL_TANK_RESERVE_L; a burn the usable litres cannot cover stalls the
 * order after consuming everything above the floor.
 */
export function fuelBurnAgainstReserve(
  currentLitres: number,
  burnL: number,
): {
  readonly appliedBurnL: number;
  readonly tankAfterL: number;
  readonly dry: boolean;
  readonly lowReserve: boolean;
} {
  const before = Math.max(0, currentLitres);
  const requested = Math.max(0, burnL);
  const usable = Math.max(0, before - FUEL_TANK_RESERVE_L);
  const appliedBurnL = Math.min(requested, usable);
  const tankAfterL = Math.round((before - appliedBurnL) * 100) / 100;
  return {
    appliedBurnL,
    tankAfterL,
    dry: requested > usable + 1e-9,
    lowReserve: lowFuelReserveObservation({ fuelTankL: tankAfterL }).lowReserve,
  };
}

/**
 * Freezing-season predicate. With a temperature reading the weather drives the
 * verdict (a warm December day is not a freeze, a cold October day is); the
 * calendar band remains the planning prior when no reading is available.
 */
export function isFreezingSeason(day: number, temperatureC?: number): boolean {
  if (typeof temperatureC === 'number' && Number.isFinite(temperatureC)) {
    return temperatureC < FROZEN_WORK_TEMPERATURE_C;
  }
  return day <= 45 || day >= 330;
}

/** Calendar days until the winter lay-up freeze window opens. */
export function daysUntilFreezingSeason(day: number): number {
  if (day <= 45 || day >= 330) return 0;
  return Math.max(0, 330 - day);
}

/** Default on-board tank size by equipment kind when the catalog is silent. */
export function defaultFuelCapacityL(kind?: string): number {
  switch (kind) {
    case 'combine':
      return 500;
    case 'truck':
      return 300;
    case 'sprayer':
      return 200;
    case 'loader':
      return 70;
    case 'tractor':
      return 200;
    default:
      return 100;
  }
}

/** Fuel burned for operating hours at the published rate plus calibration and terrain uplift. */
export function machineFuelBurnL(
  hours: number,
  rateLPerHour: number,
  calibrationUplift = 0,
  terrainUplift = 0,
): number {
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError('operating hours must be finite and non-negative');
  }
  if (!Number.isFinite(rateLPerHour) || rateLPerHour < 0) {
    throw new RangeError('fuel rate must be finite and non-negative');
  }
  if (!Number.isFinite(calibrationUplift) || calibrationUplift < 0) {
    throw new RangeError('calibration uplift must be finite and non-negative');
  }
  if (!Number.isFinite(terrainUplift) || terrainUplift < 0) {
    throw new RangeError('terrain uplift must be finite and non-negative');
  }
  return Math.max(
    0,
    Math.round(
      hours * rateLPerHour * (1 + calibrationUplift + terrainUplift) * 100,
    ) / 100,
  );
}

/** Cold-start failure probability: summer fuel in freezing weather may wax. */
export function coldStartFailureRisk(
  winterDiesel: boolean,
  freezing: boolean,
): number {
  if (!freezing) return 0;
  return winterDiesel ? 0 : 0.25;
}

/**
 * Overnight cold-soak condition loss for an unstored machine. The loss scales
 * with how far the night is below freezing and the fuel-driven start risk; a
 * machine laid up for the year takes none of it.
 */
export function machineColdExposureLossPct(
  temperatureC: number,
  coldStartRisk: number,
): number {
  if (!Number.isFinite(temperatureC) || !Number.isFinite(coldStartRisk)) {
    return 0;
  }
  const severity = Math.max(
    0,
    Math.min(1, (FROZEN_WORK_TEMPERATURE_C - temperatureC) / 10),
  );
  if (severity <= 0) return 0;
  return (
    Math.round(
      Math.min(8, severity * (4 + Math.max(0, coldStartRisk) * 16)) * 100,
    ) / 100
  );
}

/* ---------------- combine settings that bite -------------------- */

/** Published combine setting windows. */
export const COMBINE_SETTING_WINDOWS = {
  minConcaveMm: 4,
  maxConcaveMm: 20,
  minFanRpm: 600,
  maxFanRpm: 1200,
  maxGroundSpeedKph: 8,
} as const;

/** Base rotor loss in percentage points before settings penalties. */
export const COMBINE_ROTOR_LOSS_BASE_PCT = 2;

/** Structured combine settings input exchanged between machinery callers. */
export interface CombineSettingsInput {
  readonly cylinderConcaveMm?: number | undefined;
  readonly fanRpm?: number | undefined;
  readonly groundSpeedKph?: number | undefined;
  readonly rotorSpeedRpm?: number | undefined;
  readonly sieveOpeningMm?: number | undefined;
}

/** Rotor loss share (0..1) from combine settings; defaults are neutral. */
export function combineRotorLossPct(settings: CombineSettingsInput): number {
  const concave = settings.cylinderConcaveMm;
  const fan = settings.fanRpm;
  const speed = settings.groundSpeedKph;
  let loss = COMBINE_ROTOR_LOSS_BASE_PCT;
  if (
    concave !== undefined &&
    (concave < COMBINE_SETTING_WINDOWS.minConcaveMm ||
      concave > COMBINE_SETTING_WINDOWS.maxConcaveMm)
  ) {
    loss += 1;
  }
  if (
    fan !== undefined &&
    (fan < COMBINE_SETTING_WINDOWS.minFanRpm ||
      fan > COMBINE_SETTING_WINDOWS.maxFanRpm)
  ) {
    loss += 1;
  }
  if (
    speed !== undefined &&
    speed > COMBINE_SETTING_WINDOWS.maxGroundSpeedKph
  ) {
    loss += (speed - COMBINE_SETTING_WINDOWS.maxGroundSpeedKph) * 1.5;
  }
  return Math.round((Math.min(12, loss) / 100) * 10_000) / 10_000;
}

/** Cracked-grain dockage share (0..1): tight concave plus fast rotor cracks grain. */
export function crackedGrainDockPct(settings: CombineSettingsInput): number {
  const concave = settings.cylinderConcaveMm;
  const rotor = settings.rotorSpeedRpm;
  let dock = 0;
  if (concave !== undefined && concave < 6) dock += 0.5;
  if (concave !== undefined && concave < 3) dock += 0.5;
  if (rotor !== undefined && rotor > 1100) dock += 0.5;
  if (
    concave !== undefined &&
    concave < 6 &&
    rotor !== undefined &&
    rotor > 1100
  ) {
    dock += 0.5;
  }
  return Math.round((Math.min(4, dock) / 100) * 10_000) / 10_000;
}

/* ---------------- auction economics ----------------------------- */

/** Fallback transport width (m) for machine moves when the catalog is silent. */
export const DEFAULT_TRANSPORT_WIDTH_M = 2.5;

/** Auction commission rate and flat transport cost. */
export const AUCTION_COMMISSION_RATE = 0.03;
/** Shared auction transport cents constant used across machinery calculations. */
export const AUCTION_TRANSPORT_CENTS = 15_000;

/** Market-day noise band around the depreciated auction value (±10%). */
export const AUCTION_MARKET_NOISE_PCT = 0.1;

/** Relist fee for a second day at auction after a reserve failure. */
export const AUCTION_RELIST_COST_CENTS = 7_500;

/** Engine-hours scale for the hours depreciation curve. */
export const AUCTION_HOURS_SCALE = 4000;

/** Annual age depreciation and its floor (provisional, pending M9 review). */
export const AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04;
/** Shared auction min age factor constant used across machinery calculations. */
export const AUCTION_MIN_AGE_FACTOR = 0.4;

/**
 * Provisional machine age in whole years from engine hours (1,000 h/yr).
 * A true acquisition-date field is a follow-up seam request; until
 * it lands, hours proxy age so worn high-hour machines cannot realise book.
 */
export function machineAgeYears(engineHours: number | null): number {
  if (engineHours === null) return 0;
  if (!Number.isFinite(engineHours) || engineHours < 0) {
    throw new RangeError('engine hours must be finite and non-negative');
  }
  return Math.floor(engineHours / 1000);
}

/**
 * Retained used-equipment sale haircut (the published 0.75 of value).
 * Kept as a fraction so the sale quote can route it through the shared
 * transaction-friction appraisal math instead of a handler-local multiplier.
 */
export const USED_MACHINE_SALE_HAIRCUT_PCT = 0.25;

/**
 * Canonical primary-sale gross. Condition is applied exactly once through
 * `resaleValueAtCondition`, hours/age depreciate through the published
 * appraisal helper, and the retained 0.75 haircut is charged there as the
 * resale haircut — no second condition factor in the sale handler.
 */
export function machineSaleQuoteCents(machine: MachineState): number {
  return realisticResaleValueCents(machine, machine.condition);
}

/**
 * Carrying value of a machine for disposal gain/loss. In-run purchases keep
 * their recorded cost (capped by the equipment ledger as before); opening
 * fleet machines have no purchase cost or equipment debit, so their basis is
 * derived from the full-condition value rather than a zero ledger balance.
 */
export function machineBookValueCents(
  machine: MachineState,
  equipmentLedgerBalanceCents?: number,
): number {
  const basis = machine.purchaseCostCents ?? fullConditionValueCents(machine);
  if (
    machine.purchaseCostCents === undefined ||
    equipmentLedgerBalanceCents === undefined
  ) {
    return Math.max(0, Math.round(basis));
  }
  return Math.max(
    0,
    Math.min(Math.round(basis), Math.round(equipmentLedgerBalanceCents)),
  );
}

/** Structured auction realised input exchanged between machinery callers. */
export interface AuctionRealisedInput {
  readonly bookCents: number;
  readonly condition: number;
  readonly engineHours: number | null;
  readonly seed: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly machineId: string;
}

/**
 * Realised auction gross from book × condition × hours × age × market-day
 * noise via the registered `machinery.auction` RNG stream. No guaranteed
 * book value: a worn high-hour machine realises below book at every noise
 * draw, and the reserve path (see auctionMeetsReserve) can fail.
 */
export function auctionRealisedGrossCents(input: {
  readonly bookCents: number;
  readonly condition: number;
  readonly engineHours: number | null;
  readonly seed: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly machineId: string;
}): { readonly grossCents: number; readonly noisePct: number } {
  const { bookCents, condition, engineHours, seed, yearIndex, day, machineId } =
    input;
  if (!Number.isSafeInteger(bookCents) || bookCents < 0) {
    throw new RangeError('auction book must be a non-negative safe integer');
  }
  if (!Number.isFinite(condition) || condition < 0 || condition > 100) {
    throw new RangeError('machine condition must be between 0 and 100');
  }
  if (
    engineHours !== null &&
    (!Number.isFinite(engineHours) || engineHours < 0)
  ) {
    throw new RangeError('engine hours must be finite and non-negative');
  }
  if (seed.length === 0 || machineId.length === 0) {
    throw new RangeError('auction RNG identity must not be empty');
  }
  if (!Number.isSafeInteger(day) || day < 1 || day > 365) {
    throw new RangeError('day must be between 1 and 365');
  }
  const conditionFactor = Math.max(0, Math.min(100, condition)) / 100;
  const hoursFactor = 1 / (1 + (engineHours ?? 0) / AUCTION_HOURS_SCALE);
  const ageFactor = Math.max(
    AUCTION_MIN_AGE_FACTOR,
    1 - machineAgeYears(engineHours) * AUCTION_AGE_DEPRECIATION_PER_YEAR,
  );
  const draw = uniform(
    seed,
    'machinery.auction',
    day,
    rngPhaseCoordinate(yearIndex, 'auction', 'machine', machineId),
    0,
  );
  const noisePct =
    Math.round((draw - 0.5) * 2 * AUCTION_MARKET_NOISE_PCT * 10_000) / 10_000;
  return {
    grossCents: Math.max(
      0,
      Math.round(
        bookCents * conditionFactor * hoursFactor * ageFactor * (1 + noisePct),
      ),
    ),
    noisePct,
  };
}

/** Whether a realised hammer price clears the listing reserve. */
export function auctionMeetsReserve(
  grossCents: number,
  reservePriceCents?: number | null,
): boolean {
  if (!Number.isSafeInteger(grossCents) || grossCents < 0) {
    throw new RangeError('auction gross must be a non-negative safe integer');
  }
  if (reservePriceCents === undefined || reservePriceCents === null) {
    return true;
  }
  if (!Number.isSafeInteger(reservePriceCents) || reservePriceCents < 0) {
    throw new RangeError('auction reserve must be a non-negative safe integer');
  }
  return grossCents >= reservePriceCents;
}

/**
 * Published hammer decision used by the auction tools: the engine's reserve
 * check gates the engine-derived gross so a failed reserve cannot settle.
 */
export function auctionHammerWithReserve(
  input: AuctionRealisedInput & {
    readonly reservePriceCents?: number | null;
  },
): {
  readonly grossCents: number;
  readonly noisePct: number;
  readonly reserveMet: boolean;
} {
  const realised = auctionRealisedGrossCents(input);
  return {
    ...realised,
    reserveMet: auctionMeetsReserve(
      realised.grossCents,
      input.reservePriceCents,
    ),
  };
}

/** Structured auction settlement exchanged between machinery callers. */
export interface AuctionSettlement {
  readonly grossCents: number;
  readonly commissionCents: number;
  readonly transportCents: number;
  readonly netCents: number;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Acquisition and auctions]]
/** Net equipment-sale proceeds after the 3% commission and transport maths. */
export function auctionSettlement(
  grossCents: number,
  transportCents: number = AUCTION_TRANSPORT_CENTS,
): AuctionSettlement {
  if (!Number.isSafeInteger(grossCents) || grossCents < 0) {
    throw new RangeError('auction gross must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(transportCents) || transportCents < 0) {
    throw new RangeError(
      'auction transport must be a non-negative safe integer',
    );
  }
  const commissionCents = Math.round(grossCents * AUCTION_COMMISSION_RATE);
  return {
    grossCents,
    commissionCents,
    transportCents,
    netCents: Math.max(0, grossCents - commissionCents - transportCents),
  };
}

/* ---------------- T8 upkeep defer hookup + odometer (additive) ------- */

/**
 * T8: debt-driven neglect odds resolver.
 *
 * Standard (`rulesetId` absent or `standard`) returns the legacy proxy
 * byte-identically so existing breakdown odds never move. `realism_v1`
 * consumes the ledger's machinery debt points through `neglectUpliftPct`
 * (plus the same overdue-service 0.02 flat the proxy carries) so deferred
 * upkeep, not just overdue hours, drives breakdowns.
 */
export function machineryNeglectUpliftWithLedger(
  machine: MachineState,
  ledgerMachineryDebtPoints: number,
  rulesetId?: string,
): number {
  if (rulesetId !== 'realism_v1') {
    return machineryNeglectUpliftPct(machine);
  }
  if (
    !Number.isFinite(ledgerMachineryDebtPoints) ||
    ledgerMachineryDebtPoints < 0
  ) {
    throw new RangeError(
      'ledger machinery debt points must be finite and non-negative',
    );
  }
  const overdueHours = Math.max(
    0,
    (machine.engineHours ?? 0) -
      (machine.lastServiceEngineHours ?? 0) -
      MACHINE_SERVICE_INTERVAL_HOURS,
  );
  const uplift = neglectUpliftPct(ledgerMachineryDebtPoints, 'breakdown');
  return Math.round((uplift + (overdueHours > 0 ? 0.02 : 0)) * 10_000) / 10_000;
}

/** Distance scale for the realism odometer: 10 km per field-work hour. */
export const MACHINE_ODOMETER_KM_PER_HOUR = 10;

/** Observer odometer reading (km), or null when the seam is absent. */
export function machineOdometerKm(machine: MachineState): number | null {
  if (machine.odometerKm === undefined) return null;
  if (!Number.isFinite(machine.odometerKm) || machine.odometerKm < 0) {
    throw new RangeError('machine odometer must be finite and non-negative');
  }
  return machine.odometerKm;
}

/**
 * Records field-work distance on the additive observer odometer.
 * Standard returns the machine unchanged (byte-identical, no odometer drift);
 * realism_v1 accumulates `hours * MACHINE_ODOMETER_KM_PER_HOUR`.
 */
export function recordMachineDistanceKm(
  machine: MachineState,
  hours: number,
  rulesetId?: string,
): MachineState {
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError('operating hours must be finite and non-negative');
  }
  if (rulesetId !== 'realism_v1') return machine;
  if (hours === 0) return machine;
  const next =
    Math.round(
      ((machine.odometerKm ?? 0) + hours * MACHINE_ODOMETER_KM_PER_HOUR) * 100,
    ) / 100;
  return { ...machine, odometerKm: next };
}
