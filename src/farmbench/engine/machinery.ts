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
  ELEVATOR_PUMP_PREMIUM_CENTS_PER_L,
  FUEL_BULK_DISCOUNT_TIERS,
  FUEL_DELIVERY_FEE_CENTS_PER_L,
  fuelBulkDiscountRate,
  fuelBurnPriceCentsPerL,
  fuelDeliveryCostCents,
  tankLeakLossLitres,
  YARD_TANK_CAPACITY_L,
} from './fuel-pricing.ts';

export {
  DIESEL_PRICE_CENTS_PER_L,
  ELEVATOR_PUMP_PREMIUM_CENTS_PER_L,
  FUEL_BULK_DISCOUNT_TIERS,
  FUEL_DELIVERY_FEE_CENTS_PER_L,
  fuelBulkDiscountRate,
  fuelBurnPriceCentsPerL,
  fuelDeliveryCostCents,
  tankLeakLossLitres,
  YARD_TANK_CAPACITY_L,
};

import equipmentCatalogData from '../catalog/data/equipment.json' with {
  type: 'json',
};
import { DAYS_PER_CROP_YEAR, seasonForRunDay } from '../core/calendar.ts';
import { uniqueId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  CONSTRUCT_SUB_TASKS,
  type ConstructSubTask,
  constructAttachmentGate,
  loaderOverloadWearUpliftPct,
} from './application-constraints.ts';
import {
  commodityReferenceMovePct,
  macroAdjustedUnitPriceCents,
} from './input-market.ts';
import type {
  InventoryLotState,
  StructureState,
} from './state/storage-state.ts';
import type {
  DryerAssetState,
  FarmState,
  MachineState,
  SupplyShockState,
} from './state/types.ts';
import {
  activeSupplyShocks,
  supplyShockPriceMultiplier,
} from './supply-shocks.ts';
import {
  appraisalAgePct,
  appraisalResaleCents,
  appraisalWearPct,
} from './transaction-friction.ts';
import { neglectUpliftPct } from './upkeep.ts';
import { SPILL_REPORT_THRESHOLD_QUANTITY } from './waste-system.ts';
import { weatherForRunDay } from './weather.ts';

declare module './state/land-state.ts' {
  interface MachineState {
    readonly mudWorkHours?: number;
    /** Condition points lost to weather on the last weather-affected pass. */
    readonly weatherWearDeltaPoints?: number;
    /** Legacy alias kept for older snapshots; same condition-point value. */
    readonly weatherWearDeltaPct?: number;
    /**
     * Cold-start failure risk as a percentage (0..100).
     * Purpose: observation and the cold-start alert compare this against a
     * published percent threshold. Owner: machinery-system writes it from the
     * fraction returned by `coldStartFailureRisk`, scaled by 100. Sync: alert
     * and status readouts interpret the value as percent, never as a fraction.
     */
    readonly coldStartRiskPct?: number;
    readonly appliedWearMultiplier?: number;
    /**
     * Winter-exposure eligibility independent of the diesel fuel regime.
     * Purpose: tractor-fed implements have no `fuelTankL` but still freeze,
     * so lay-up and overnight exposure must reach them. Owner: machinery;
     * starting/acquisition handlers stamp it. Sync: read wherever cold loss
     * is applied, together with the fuel-tank gate for powered machines.
     */
    readonly winterExposureEligible?: boolean;
    readonly layUpRequested?: boolean;
    readonly lastColdExposureYearIndex?: number;
    readonly lastColdExposureDay?: number;
    readonly coldExposureCount?: number;
    /** Milking-parlor operating seams: catalog stalls, session cows and operator hours today. */
    readonly parlorStalls?: number;
    readonly parlorSessionCows?: number;
    readonly parlorSessionYearIndex?: number;
    readonly parlorSessionDay?: number;
    readonly parlorOperatorHoursToday?: number;
    /** Vacuum/liner calibration seam for a parlor; overdue settings raise SCC. */
    readonly vacuumKpa?: number;
    readonly linerHours?: number;
    /** Bulk-tank litres available/used, derived from the catalog milk capacity. */
    readonly milkCapacityL?: number;
    readonly milkUsedL?: number;
    /** Acquisition date for auction/resale age; both absent falls back to the hours proxy. */
    readonly acquisitionYearIndex?: number;
    readonly acquisitionDay?: number;
    /** On-board tank contamination share (0..100) that moves burn, wear and fuel quotes. */
    readonly fuelContaminationPct?: number;
    /** Idempotency marker for a completed paid repair, binding machine, tick and gain. */
    readonly lastRepairKey?: string;
    readonly lastRepairTick?: number;
    /** Resume-on-repair list: paused operator-held order ids the completion pass resumes. */
    readonly repairResumeWorkOrderIds?: readonly string[];
    /**
     * Repairs-account charge priced when a breakdown rolled. Purpose: the
     * automatic downtime path books this quote at completion so a breakdown is
     * not free. Owner: machinery-system breakdown block. Sync: settled once via
     * `repairLedgerOnceKey(machineId, workshopJobId)` in `completeReadyRepairs`.
     */
    readonly breakdownRepairCents?: number;
    /** At most one active spill (fuel, hydraulic or implement-break), contained then cleaned. */
    readonly spill?: MachineSpillState;
    /**
     * Catalog fire event that last damaged this machine. Purpose: the fire
     * ledger loss posts once per event even across replay/reflection.
     * Owner: the events/machinery ignition callers. Sync: keyed by event id.
     */
    readonly lastFireEventId?: string;
    /**
     * Sprayer winterising seam. Purpose: "lay-up drains and protects the
     * spray system" is represented as state, not just a protective boolean.
     * Owner: the machinery domain; written by lay_up_machine and the Night
     * lay-up pass. Sync: the year index follows `layUpYearIndex`, and the
     * existing laidUp gate is what blocks spraying until the next season.
     */
    readonly sprayerLayUp?: {
      readonly tankDrained: boolean;
      readonly chemicalSegregated: boolean;
      readonly layUpYearIndex: number;
    };
  }
}

/**
 * Weather/soil context available to wear and fuel at the point of work. Every
 * field is optional so a caller without a soil or weather seam stays neutral.
 */
export interface MachineWeatherContext {
  /** Plant-available water fraction (waterMm / fieldCapacityMm), 0..1. */
  readonly waterFraction?: number;
  /**
   * Plant-available water fraction measured against the wilting-to-capacity
   * span (the trafficability gate's basis). When present, mud is judged on
   * this fraction so wet-ground wear and the trafficability gate agree.
   */
  readonly plantAvailableWaterFraction?: number;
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
export const COLD_WEAR_MULTIPLIER = 4;
/** Fuel-burn uplift share for saturated-ground work. */
const MUD_FUEL_UPLIFT = 0.15;
/** Fuel-burn uplift share for frozen-ground work. */
const FROZEN_FUEL_UPLIFT = 0.05;
/** Extra wear multiplier when an operator forces work on untrafficable ground. */
const FORCED_WORK_WEAR_MULTIPLIER = 1.5;
/** Extra fuel uplift when an operator forces work on untrafficable ground. */
const FORCED_WORK_FUEL_UPLIFT = 0.1;
/**
 * Tyre pressure (kPa) at or below which a configured machine counts as
 * low-ground-pressure equipped for a `trafficOverride` pass. Matches the
 * compaction curve's 80 kPa pressure threshold so the same equipment that
 * spares the soil is the one allowed to force wet ground.
 */
export const LOW_GROUND_PRESSURE_MAX_TYRE_KPA = 80;

/** True when the machine is configured with low-ground-pressure tyres. */
export function hasLowGroundPressureTyres(machine: {
  readonly configure?: { readonly tyrePressureKpa?: number };
}): boolean {
  const kpa = machine.configure?.tyrePressureKpa;
  return (
    typeof kpa === 'number' &&
    Number.isFinite(kpa) &&
    kpa <= LOW_GROUND_PRESSURE_MAX_TYRE_KPA
  );
}

/** Ground-water basis for mud: prefer the trafficability gate's PAW fraction. */
function mudWaterFraction(
  context: MachineWeatherContext | undefined,
): number | undefined {
  if (context === undefined) return undefined;
  return context.plantAvailableWaterFraction ?? context.waterFraction;
}

/** True when the worked ground is saturated enough to count as mud work. */
function isMuddyContext(context: MachineWeatherContext | undefined): boolean {
  const water = mudWaterFraction(context);
  return (
    typeof water === 'number' &&
    Number.isFinite(water) &&
    water >= MUD_WEAR_WATER_FRACTION
  );
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
/**
 * Bounded wear multiplier from the soil/weather conditions of the worked field.
 * Precedence: saturated ground (water fraction ≥ 0.85) is mud ×2.5 and
 * supersedes frozen-ground ×1.6, so a field that is both saturated and frozen
 * returns 2.5. A forced `trafficOverride` pass multiplies ×1.5 on top of the
 * chosen base (mud+frozen+forced = 3.75), never instead of it.
 */
export function weatherWearMultiplier(
  context: MachineWeatherContext | undefined,
): number {
  if (context === undefined) return 1;
  const temperature = context.temperatureC;
  const frozen =
    context.freezing === true ||
    (typeof temperature === 'number' &&
      Number.isFinite(temperature) &&
      temperature < FROZEN_WORK_TEMPERATURE_C);
  const muddy = isMuddyContext(context);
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
  const temperature = context.temperatureC;
  const frozen =
    context.freezing === true ||
    (typeof temperature === 'number' &&
      Number.isFinite(temperature) &&
      temperature < FROZEN_WORK_TEMPERATURE_C);
  const muddy = isMuddyContext(context);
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
  /** Booked and rated loader lift used to price overload wear (short tons). */
  readonly loadT?: number;
  readonly ratedLoadT?: number;
}

/** Shared machine service interval hours constant used across machinery calculations. */
export const MACHINE_SERVICE_INTERVAL_HOURS = 100;

/** Returns the remaining operating hours before routine service is due. */
export function machineHoursUntilService(machine: MachineState): number {
  const engineHours = machine.engineHours ?? 0;
  const lastServiceEngineHours = machine.lastServiceEngineHours ?? engineHours;
  return Math.max(
    0,
    MACHINE_SERVICE_INTERVAL_HOURS - (engineHours - lastServiceEngineHours),
  );
}

/**
 * Routine-service price: the repair quote for the condition Night service restores,
 * floored at the NAV uplift that write records, so servicing cannot mint NAV.
 */
export function machineMaintenanceCostCents(machine: MachineState): number {
  const conditionGain = Math.max(0, 100 - machine.condition);
  const quote = dealerRepairQuoteCents(machine, conditionGain, false);
  const navGain = Math.max(
    0,
    withRecomputedResale(machine, 100).resaleValueCents -
      machine.resaleValueCents,
  );
  return Math.max(quote, navGain);
}

/** Applies distance/time-based wear to a machine. */
export function applyMachineWear(
  machine: MachineState,
  input: MachineWearInput,
): MachineState {
  const hours = Math.max(0, input.hours);
  const weatherMultiplier = weatherWearMultiplier(input.weather);
  const overloadWearUplift = loaderOverloadWearUpliftPct(
    input.loadT,
    input.ratedLoadT,
  );
  const baseWear = hours * input.wearFactor * 0.1;
  const wearPoints = Math.min(
    5,
    baseWear * weatherMultiplier * (1 + overloadWearUplift),
  );
  const condition = Math.max(0, machine.condition - wearPoints);
  const engineHours =
    machine.engineHours === null ? hours : machine.engineHours + hours;
  const muddy = isMuddyContext(input.weather);
  return {
    ...withRecomputedResale(machine, condition),
    engineHours,
    // `mudWorkHours` counts only saturated-ground work; frozen-ground and
    // traffic-override passes stay on the generic `weatherWearDeltaPct`.
    ...(muddy
      ? {
          mudWorkHours:
            Math.round(((machine.mudWorkHours ?? 0) + hours) * 100) / 100,
        }
      : {}),
    ...(weatherMultiplier > 1
      ? {
          weatherWearDeltaPoints:
            Math.round((wearPoints - baseWear) * 10_000) / 10_000,
          weatherWearDeltaPct:
            Math.round((wearPoints - baseWear) * 10_000) / 10_000,
        }
      : {}),
  };
}

/**
 * Breakdown probability for the supplied operating hours (standalone cap 0.25;
 * `machineBreakdownProbability` caps the uplifted total at 0.6).
 */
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

/**
 * Operator-skill multiplier on the breakdown hazard. Purpose: a seasoned
 * machine operator runs the same unit more kindly than a hand barely at the
 * 0.6 specialty floor, so skill has to reach the machinery roll and not only
 * harvest settlement. Owner: engine/machinery.ts. Sync: consumes the worker's
 * persisted `skill`, bounded to [0.5, 1.5] so no operator collapses the hazard
 * to zero or doubles it; an unknown operator (owner, contractor, missing
 * WorkerState) stays neutral at 1.
 */
export function operatorSkillBreakdownMultiplier(
  skill: number | undefined,
): number {
  if (skill === undefined || !Number.isFinite(skill)) return 1;
  // 0.6 (published machine_operator floor) -> 1.24, 1.0 -> 1.0, 1.5 -> 0.7.
  const raw = 1.6 - skill * 0.6;
  return Math.round(Math.max(0.5, Math.min(1.5, raw)) * 1000) / 1000;
}

/**
 * Probability of a weather-induced structural break per weather wear point.
 * Purpose: muddy/frozen/forced passes add a direct chance of snapping a shear
 * pin or a member, not only indirect condition loss. Owner: machinery;
 * `trafficRiskUplift` scales it by `weatherWearMultiplier - 1`. Sync:
 * `machineBreakdownProbability` and `tillageImplementBreakageHazard` consume it.
 */
const TRAFFIC_BREAKDOWN_RISK_SHARE = 0.05;

/** Direct breakdown-probability uplift from muddy, frozen or forced work. */
export function trafficRiskUplift(
  context: MachineWeatherContext | undefined,
): number {
  const multiplier = weatherWearMultiplier(context);
  if (multiplier <= 1) return 0;
  return (
    Math.round((multiplier - 1) * TRAFFIC_BREAKDOWN_RISK_SHARE * 10_000) /
    10_000
  );
}

/**
 * Layers neglect, cold-start and traffic-risk uplifts onto a base breakdown
 * hazard, capped at 0.6; a zero cold/traffic risk leaves the base untouched.
 */
export function machineBreakdownProbability(
  baseProbability: number,
  uplift: {
    readonly inRegime: boolean;
    readonly neglectUplift: number;
    readonly coldRisk: number;
    readonly trafficRiskUplift?: number;
  },
): number {
  let probability = baseProbability;
  if (uplift.inRegime) {
    probability += uplift.neglectUplift;
    probability = Math.min(0.6, probability);
  }
  if (uplift.coldRisk > 0) {
    probability += uplift.coldRisk;
    probability = Math.min(0.6, probability);
  }
  const trafficRisk = uplift.trafficRiskUplift ?? 0;
  if (trafficRisk > 0) {
    probability += trafficRisk;
    probability = Math.min(0.6, probability);
  }
  return probability;
}

/** Equipment-id fragment identifying separately inventoried harvest headers. */
export const HEADER_EQUIPMENT_ID_FRAGMENT = 'header';

/** True when a fleet record is a separately inventoried harvest header. */
export function isHeaderMachine(machine: {
  readonly equipmentId?: string;
}): boolean {
  return (machine.equipmentId ?? '').includes(HEADER_EQUIPMENT_ID_FRAGMENT);
}

/**
 * Header-only breakage probability from cutting hours at load (cap 0.25);
 * the steeper ramp and base rate are provisional until rock-strike logs calibrate them.
 */
export function headerBreakageHazard(
  header: { readonly condition: number },
  headerHours: number,
): number {
  if (!Number.isFinite(headerHours) || headerHours < 0) {
    throw new RangeError('header hours must be a non-negative finite number');
  }
  if (headerHours === 0) return 0;
  if (
    !Number.isFinite(header.condition) ||
    header.condition < 0 ||
    header.condition > 100
  ) {
    throw new RangeError('header condition must be between 0 and 100');
  }
  const conditionFactor = (100 - header.condition) / 100;
  const hoursFactor = Math.min(1, headerHours / 6);
  return Math.min(0.25, 0.015 + 0.18 * conditionFactor * hoursFactor);
}

/**
 * Work-rate modifier by condition band: slower progress for 40-69, flat 1.0 at 70+,
 * and 0 below `GROUNDED_CONDITION`.
 */
export function machineWorkRateFactor(condition: number): number {
  if (!Number.isFinite(condition) || condition < 0 || condition > 100) {
    throw new RangeError('machine condition must be between 0 and 100');
  }
  if (condition < GROUNDED_CONDITION) return 0;
  if (condition >= 70) return 1;
  return 0.8 + ((condition - GROUNDED_CONDITION) / 30) * 0.1;
}

/** Engine-hours remaining before service at which the pace eases. */
export const NEAR_SERVICE_WINDOW_HOURS = 10;

/** Bounded pace multiplier for a unit close to its service interval. */
export const NEAR_SERVICE_RATE_FACTOR = 0.9;

/**
 * Near-service pace factor: a unit within 10 engine-hours of its service
 * interval runs a step slower (0.9), so the countdown has a visible cost beside
 * the hard `DUE_SERVICE` gate. A freshly serviced unit keeps 1.0. Owner:
 * engine/machinery. Sync: applied beside `machineWorkRateFactor` in
 * `scheduler/index.ts`.
 */
export function machineNearServiceRateFactor(machine: MachineState): number {
  const hoursLeft = machineHoursUntilService(machine);
  return hoursLeft > 0 && hoursLeft <= NEAR_SERVICE_WINDOW_HOURS
    ? NEAR_SERVICE_RATE_FACTOR
    : 1;
}

/**
 * Published dairy crew time per 40 cows per milking (hours), midpoint of the
 * 2–3 h band. Purpose: gives a collect action a state-derived operator-hour
 * cost instead of a caller-supplied economics value. Owner: engine/machinery.
 * Sync: used by `milkingSessionHours` and the parlor collect gate; the divisor
 * is 40 head and the result scales linearly with head and milking sessions.
 */
export const PARLOR_HOURS_PER_40_COWS = 2.5;

/**
 * Fatigue points gained per parlor hour worked. Purpose: the generic 8-hour
 * fatigue threshold ignores a 2x/3x parlour routine (5–7.5 h), so animal
 * handling carries its own published per-hour fatigue rate. Owner:
 * engine/machinery; Sync: parlour collect passes it as the day's fatigue gain.
 */
export const PARLOR_FATIGUE_PER_HOUR = 2;

/**
 * Operator-hours for one milking session of a herd through the parlor.
 * Purpose: one session is the shared unit the collect gate charges and the
 * day-wage authority multiplies by the herd's persisted cadence. Owner:
 * engine/machinery. Sync: `PARLOR_HOURS_PER_40_COWS` is the only rate and the
 * 40-head divisor lives here once; hours are rounded up to 0.01.
 */
export function milkingSessionHours(head: number): number {
  return Math.ceil(unroundedParlorHours(head, 1) * 100) / 100;
}

/**
 * Operator-hours for one day's milking of a herd through the parlor.
 * Purpose: bounds the advertised throughput so a 40-cow 2× day consumes the
 * published crew time. Owner: engine/machinery. Sync: `sessionsPerDay` is the
 * herd's persisted 2/3 cadence at tool call sites, never a caller argument;
 * hours are rounded up to 0.01.
 */
export function parlorMilkingHours(
  head: number,
  sessionsPerDay: number,
): number {
  if (!Number.isFinite(sessionsPerDay) || sessionsPerDay <= 0) return 0;
  return Math.ceil(unroundedParlorHours(head, sessionsPerDay) * 100) / 100;
}

/** Linear parlor hours before the published 0.01 h ceiling. */
function unroundedParlorHours(head: number, sessions: number): number {
  const cows = Number.isFinite(head) ? Math.max(0, Math.floor(head)) : 0;
  return (cows * PARLOR_HOURS_PER_40_COWS * sessions) / 40;
}

/**
 * Whether a leased machine's term has ended on the supplied calendar date.
 * Purpose: lets milking and capability gates refuse a returned parlor before
 * the Night lease-return pass removes it. Owner: engine/machinery. Sync: the
 * same expiry seams `lease_machine` stamps and `machineryLeaseNight` reads.
 */
export function parlorLeaseExpired(
  machine: MachineState,
  yearIndex: number,
  day: number,
): boolean {
  if (machine.leased !== true) return false;
  const expiryYear = machine.leaseExpiryYearIndex;
  const expiryDay = machine.leaseExpiryDay;
  if (expiryYear === undefined || expiryDay === undefined) return false;
  return (
    expiryYear < yearIndex || (expiryYear === yearIndex && expiryDay <= day)
  );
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

/**
 * Minimal valued-asset shape shared by machines and fixed structures.
 * Purpose: gives one valuation authority to resale, repair quotes and condition
 * writes across both asset families. Owner: engine/machinery. Sync: both basis
 * spellings are accepted so a structure and a machine price from the same
 * stable full-condition value instead of a caller-supplied economics value.
 */
export interface ValuedAsset {
  readonly condition: number;
  readonly resaleValueCents: number;
  readonly fullConditionValueCents?: number;
  readonly fullResaleValueCents?: number;
}

/** Returns the stable full-condition value basis for a valued asset. */
export function assetFullConditionValueCents(asset: ValuedAsset): number {
  const stamped = asset.fullConditionValueCents ?? asset.fullResaleValueCents;
  if (stamped !== undefined) return stamped;
  return asset.condition > 0
    ? (asset.resaleValueCents * 100) / asset.condition
    : asset.resaleValueCents;
}

/** Returns the stable full-condition value basis for a machine. */
export function fullConditionValueCents(machine: MachineState): number {
  return assetFullConditionValueCents(machine);
}

/**
 * Estimates resale value from an asset's current condition alone:
 * round(fullConditionValueCents × condition/100). Hours wear, calendar age and
 * the used-sale haircut are NOT applied here — `realisticResaleValueCents`
 * (via `appraisalResaleCents`) applies those separately, so a quote is the
 * condition value scaled by that appraisal factor.
 */
export function resaleValueAtCondition(
  asset: ValuedAsset,
  condition: number,
): number {
  return Math.max(
    0,
    Math.round(
      (assetFullConditionValueCents(asset) *
        Math.max(0, Math.min(100, condition))) /
        100,
    ),
  );
}

// @lat: [[scoring#Scoring and benchmark#NAV and outcomes#Single-authority valuation adjustments]]
/**
 * Canonical structure gross quote at its current condition. Purpose: the
 * `sell_structure` handler must price from the same full-condition basis as NAV
 * instead of a handler-local helper; owner: machinery valuation; sync: reads
 * `fullResaleValueCents` when stamped and falls back to booked resale value.
 */
export function structureResaleValueAtCondition(
  structure: StructureState,
  condition: number = structure.condition,
): number {
  return resaleValueAtCondition(structure, condition);
}

/**
 * Canonical condition write for a fixed structure. Purpose: storm, wear and
 * repair must recompute resale from one stable basis so a damaged-basis repair
 * cannot mint NAV. Owner: engine/machinery valuation. Sync: stamps the basis
 * alongside the new condition; resale and sale quote read the same figure.
 */
export function applyStructureConditionWrite<T extends ValuedAsset>(
  structure: T,
  condition: number,
): T & { readonly fullResaleValueCents: number } {
  const bounded = Math.max(0, Math.min(100, condition));
  // Money is whole cents: round the basis once so the stamped full-condition
  // value and the condition-adjusted resale cannot carry a fractional cent.
  const basis = Math.round(assetFullConditionValueCents(structure));
  return {
    ...structure,
    condition: bounded,
    resaleValueCents: Math.round((basis * bounded) / 100),
    fullResaleValueCents: basis,
  };
}

// @lat: [[crops#Crops and soil#Engine-authoritative settlement]]
/**
 * Canonical condition-write site: stamp a machine's condition and recompute its
 * resale from the stable full-condition basis in the same write. Every caller
 * that changes condition (wear, repair, shop jobs, event damage, calibration)
 * routes through here so a value can never be left stale at the old condition.
 */
export function withRecomputedResale(
  machine: MachineState,
  condition: number,
  asOf?: { readonly yearIndex: number; readonly day: number },
): MachineState {
  const bounded = Math.max(0, Math.min(100, condition));
  const fullCondition = fullConditionValueCents(machine);
  return {
    ...machine,
    condition: bounded,
    fullConditionValueCents: fullCondition,
    resaleValueCents: realisticResaleValueCents(machine, bounded, asOf),
  };
}

/**
 * Realistic cash resale basis shared by NAV and sale quotes: condition once, then
 * hours/age depreciation and the published haircut. Leased kit is worth zero.
 */
export function realisticResaleValueCents(
  machine: MachineState,
  condition: number,
  asOf?: { readonly yearIndex: number; readonly day: number },
): number {
  if (machine.leased === true) return 0;
  return appraisalResaleCents({
    appraisalCents: resaleValueAtCondition(machine, condition),
    engineHours: Math.max(0, machine.engineHours ?? 0),
    ageYears: appraisalAgeYearsAt(machine, asOf),
    haircutPct: USED_MACHINE_SALE_HAIRCUT_PCT,
  });
}

/**
 * Appraisal age in whole years for the resale stack. Purpose: only a persisted
 * acquisition date earns calendar aging; an unstamped machine gets a neutral
 * age because the engine-hour wear penalty already charges for its use, and
 * applying the hours proxy as age too would double-count the same hours.
 * Owner: machinery valuation. Sync: shared with `auctionRealisedGrossCents`
 * so NAV, the direct-sale quote and the auction hammer read one age basis.
 */
export function appraisalAgeYearsAt(
  machine: {
    readonly engineHours: number | null;
    readonly acquisitionYearIndex?: number;
    readonly acquisitionDay?: number;
  },
  asOf?: { readonly yearIndex: number; readonly day: number },
): number {
  if (
    machine.acquisitionYearIndex === undefined ||
    machine.acquisitionDay === undefined
  ) {
    return 0;
  }
  return asOf === undefined
    ? machineAgeYears(machine.engineHours)
    : machineAgeYearsAt(machine, asOf);
}

/**
 * Full-condition basis for a used-market listing. Purpose: the appraisal stack
 * (condition once, hours/age wear, then the used-sale haircut) must not
 * compound the dealer's own markdown; the basis is derived so the pre-haircut
 * appraisal of the minted condition/hours equals the used list price, so a used
 * purchase carries its buy-in price minus the sale haircut rather than an
 * arbitrary cliff. Owner: machinery valuation. Sync: `buy_machine` and
 * `usedEquipmentNavMark` call this helper so the disclosed day-one mark and the
 * stamped resale value agree.
 */
export function usedMarketFullConditionBasisCents(
  usedPriceCents: number,
  condition: number = USED_MACHINE_CONDITION,
  engineHours: number = USED_MACHINE_ENGINE_HOURS,
  ageYears: number = machineAgeYears(engineHours),
): number {
  if (!Number.isFinite(usedPriceCents) || usedPriceCents < 0) {
    throw new RangeError('used price must be finite and non-negative');
  }
  const conditionFactor = Math.max(0, Math.min(100, condition)) / 100;
  const remaining =
    conditionFactor *
    (1 - appraisalWearPct(engineHours) - appraisalAgePct(ageYears));
  if (!(remaining > 0)) return 0;
  return Math.round(usedPriceCents / remaining);
}

export const TANK_OVERFILL_CODE = 'TANK_OVERFILL';
export type RefuelTankResult =
  | {
      readonly ok: true;
      readonly litres: number;
      readonly overflowL: 0;
    }
  | {
      readonly ok: false;
      readonly code: typeof TANK_OVERFILL_CODE;
      readonly litres: number;
      readonly overflowL: number;
    };

/** Refuels a tank without exceeding capacity. */
export function refuelTank(
  currentLitres: number,
  amountLitres: number,
  capacityLitres: number,
): number;
export function refuelTank(
  currentLitres: number,
  amountLitres: number,
  capacityLitres: number,
  withResult: false,
): number;
export function refuelTank(
  currentLitres: number,
  amountLitres: number,
  capacityLitres: number,
  withResult: true,
): RefuelTankResult;
export function refuelTank(
  currentLitres: number,
  amountLitres: number,
  capacityLitres: number,
  withResult?: boolean,
): number | RefuelTankResult {
  const target = currentLitres + amountLitres;
  const litres = Math.max(0, Math.min(capacityLitres, target));
  if (withResult !== true) return litres;
  const overflowL = Math.max(0, target - capacityLitres);
  return overflowL > 0
    ? { ok: false, code: TANK_OVERFILL_CODE, litres, overflowL }
    : { ok: true, litres, overflowL: 0 };
}

/* ------------------------------------------------------------------ */
/* 09 machinery gaps: acquisition lead times, used market, configure, */
/* repair-as-time, fuel logistics, combine setup, auction economics. */
/* ------------------------------------------------------------------ */

/** Condition below which a machine is grounded until serviced. */
export const GROUNDED_CONDITION = 40;

/** Condition a used-market machine arrives in. */
export const USED_MACHINE_CONDITION = 58;

/** Engine hours a used-market machine arrives with. */
export const USED_MACHINE_ENGINE_HOURS = 2000;

/** Months billed on the standard equipment lease. */
export const MACHINE_LEASE_MONTHS = 12;

/** Service interval for road distance. */
export const MACHINE_SERVICE_DISTANCE_KM = 500;

// @lat: [[machinery-labor#Machinery, labor, and stores#Shop, parts and preventive maintenance]]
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

/** Days after a paid cleanout before implement fouling reaches its full share. */
export const IMPLEMENT_FOULING_INTERVAL_DAYS = 30;

/**
 * Persisted fouling/residue share 0..1 for a cleanable tillage/planter
 * implement. Engine-side authority read by the Night wear settlement so a
 * paid `clean_implement` stamp persists and a never-cleaned implement is
 * fouled. Mirrors the `clean_implement` gate's published share; the gate's
 * tools-side copy should delegate here so there is one formula.
 */
export function implementFoulingPct(
  machine: {
    readonly lastCleanoutDay?: number;
    readonly lastCleanoutYearIndex?: number;
  },
  nowYearIndex: number,
  nowDay: number,
): number {
  if (
    machine.lastCleanoutDay === undefined ||
    machine.lastCleanoutYearIndex === undefined
  ) {
    // No cleanout baseline: a new (or legacy) implement is clean, not
    // permanently fouled. Fouling accrues from the first recorded cleanout.
    return 0;
  }
  const then = machine.lastCleanoutYearIndex * 365 + machine.lastCleanoutDay;
  const now = nowYearIndex * 365 + nowDay;
  const age = Math.max(0, now - then);
  return (
    Math.round(
      Math.max(0, Math.min(1, age / IMPLEMENT_FOULING_INTERVAL_DAYS)) * 10_000,
    ) / 10_000
  );
}

/**
 * Bounded wear uplift share (0..0.1) from persisted implement fouling. The
 * `clean_implement` gate publishes the same share as `wearUpliftPct`; Night
 * wear folds it into the multiplier so fouling is consequential beyond the
 * tool gate. Deterministic: a pure function of the persisted stamp and clock.
 */
export function foulingWearUpliftPct(foulingPct: number): number {
  const fouling = Math.max(
    0,
    Math.min(1, Number.isFinite(foulingPct) ? foulingPct : 0),
  );
  return Math.round(fouling * 0.1 * 10_000) / 10_000;
}

/**
 * Bounded fuel-burn uplift share (0..0.08) from persisted implement fouling.
 * Shared by the activation pre-flight projection and the work-order fuel
 * forecast so fouling moves lit review and settlement through one formula.
 */
export function foulingFuelUpliftPct(foulingPct: number): number {
  const fouling = Math.max(
    0,
    Math.min(1, Number.isFinite(foulingPct) ? foulingPct : 0),
  );
  return Math.round(fouling * 0.08 * 10_000) / 10_000;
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

// @lat: [[runner-internals#Runner internals#Scripted recovery]]
/** Whether a machine is grounded until serviced (condition < 40). */
export function machineGrounded(machine: MachineState): boolean {
  return machine.condition < GROUNDED_CONDITION;
}

/**
 * Whether a machine is stored for the given crop year. Purpose: keeps a laid-up
 * unit out of work capacity and binding until the year rolls over. Owner: the
 * machinery domain stamps `laidUp`/`layUpYearIndex`; scheduler consumers only
 * read them. Sync: the year comparison must match `state.clock.yearIndex` so a
 * prior-year lay-up never leaves a phantom slot in the next season.
 */
export function machineLaidUpForYear(
  machine: MachineState,
  yearIndex: number,
): boolean {
  return machine.laidUp === true && machine.layUpYearIndex === yearIndex;
}

/**
 * Whether a machine's lay-up protection still covers the given crop year.
 * Purpose: the `layUpThroughYearIndex` stamp keeps winter protection through
 * the following year, so a direct settlement path (TMR mixing) must not admit a
 * wagon that is still stored. Owner: machinery domain.
 */
export function machineLayUpActive(
  machine: MachineState,
  yearIndex: number,
): boolean {
  if (machine.laidUp !== true) return false;
  return (
    machine.layUpYearIndex === yearIndex ||
    (machine.layUpThroughYearIndex !== undefined &&
      machine.layUpThroughYearIndex >= yearIndex)
  );
}

/**
 * Whether routine service is overdue on either published interval. Purpose:
 * gives the 100-hour and 500-km clocks a live work-availability consequence.
 * Owner: the machinery domain; the odometer is additive state in km. Sync:
 * the 500 km threshold must match `MACHINE_SERVICE_DISTANCE_KM` and the
 * odometer must reset whenever a service clears the hour clock.
 */
export function machineServiceOverdue(machine: MachineState): boolean {
  if (machineHoursUntilService(machine) <= 0) return true;
  const odometer = machine.odometerKm;
  return (
    odometer !== undefined &&
    Number.isFinite(odometer) &&
    odometer >= MACHINE_SERVICE_DISTANCE_KM
  );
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

/** Catalog view needed to resolve a machine's published road speed. */
export interface TravelSpeedEquipmentView {
  readonly machines: readonly {
    readonly id: string;
    readonly working_speed_kph?: number | null;
  }[];
}

/**
 * Explicit fallback road speed when the catalog has no usable speed for the
 * equipment. Purpose: a named seam instead of silently reusing a planner's 6
 * or the switch trip's 8 kph. Owner: the machinery domain. Sync: callers must
 * pass catalog `working_speed_kph` first; this value is only the last resort.
 */
export const FALLBACK_TRAVEL_SPEED_KMH = 8;

/**
 * Resolves a machine's travel speed from its catalog `working_speed_kph`.
 * Purpose: makes the published road-speed rating drive time and distance.
 * Owner: the machinery domain; the catalog is authoritative and any fallback
 * is explicit and shared. Sync: match by `equipmentId`, never a caller label.
 *
 * One travel rating, no road/field split: the catalog `working_speed_kph`
 * (30 kph for `row_crop_tractor_150`) is the speed `checkMachineConfigure`
 * uses for the field-edge switch trip, so a 0.5 h attach switch reports
 * 15 km. `SWITCH_TRAVEL_KMH` (8) is the last-resort default when a caller
 * supplies no rating or the catalog row publishes none, not a separate
 * field-speed authority. Field work speed stays implement-governed.
 */
export function travelSpeedKphFor(
  equipmentId: string | undefined,
  equipment: TravelSpeedEquipmentView | undefined,
): number {
  const speed = equipment?.machines.find(
    (item) => item.id === equipmentId,
  )?.working_speed_kph;
  if (typeof speed === 'number' && Number.isFinite(speed) && speed > 0) {
    return speed;
  }
  return FALLBACK_TRAVEL_SPEED_KMH;
}

/** Named configure code variant used across machinery. */
export type ConfigureCode =
  | 'IMPLEMENT_INCOMPATIBLE'
  | 'UNKNOWN_IMPLEMENT'
  | 'UNKNOWN_HEADER'
  | 'WRONG_ATTACHMENT'
  | 'LOADER_OVERLOAD';

/** Named configure check variant used across machinery. */
export type ConfigureCheck =
  | {
      readonly ok: true;
      readonly switchHours: number;
      readonly switchKm: number;
      readonly attachChanged: boolean;
      readonly headerChanged: boolean;
      /** Priced +25% hours when a wrong attachment is accepted by override. */
      readonly misuseHoursUpliftPct?: number;
    }
  | {
      readonly ok: false;
      readonly code: ConfigureCode;
      readonly reason: string;
      /** Structured horsepower pair for an underpowered-tractor refusal. */
      readonly requiredPowerHp?: number;
      readonly offeredPowerHp?: number | null;
    };

/**
 * Validates binding an implement and/or header to a power unit.
 * Crop-scope header checks run at activation (the crop is known there).
 *
 * This is the hard horsepower gate: catalog loading does not reject an
 * under-powered pairing (a 200-hp `beet_defoliator_lifter` stays loadable on
 * the 150-hp `row_crop_tractor_150`), so the refusal is returned here as
 * `IMPLEMENT_INCOMPATIBLE` with the structured required/offered hp pair.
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
  readonly switchTravelKmh?: number | undefined;
  /** Catalog `mount` of the header being fitted; `combine` requires a combine. */
  readonly headerMount?: string | null | undefined;
  /** Catalog `kind` of the power unit the header would be fitted to. */
  readonly powerUnitKind?: string | undefined;
  /** Loader construct sub-task the attachment must be suitable for. */
  readonly subTask?: ConstructSubTask | undefined;
  /** Catalog-published suitable sub-tasks for the attachment (authoritative). */
  readonly suitableConstructTasks?: readonly ConstructSubTask[] | undefined;
  /** Booked lift and catalog rating in short tons, for the overload gate. */
  readonly actualLoadT?: number | undefined;
  readonly ratedLoadT?: number | undefined;
  /** Explicit acceptance of the priced wrong-attachment hours uplift. */
  readonly misuseOverride?: boolean | undefined;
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
    switchTravelKmh,
    headerMount,
    powerUnitKind,
    subTask,
    actualLoadT,
    ratedLoadT,
    misuseOverride,
  } = input;
  const loaderAttachmentId = nextAttachmentId ?? currentAttachmentId;
  const effectiveSubTask =
    subTask ??
    (operation !== undefined &&
    (CONSTRUCT_SUB_TASKS as readonly string[]).includes(operation)
      ? (operation as ConstructSubTask)
      : undefined);
  let constructMisusePct: number | undefined;
  if (effectiveSubTask !== undefined && loaderAttachmentId !== undefined) {
    const loaderGate = constructAttachmentGate({
      attachmentId: loaderAttachmentId,
      subTask: effectiveSubTask,
      ...(input.suitableConstructTasks === undefined
        ? {}
        : { suitableConstructTasks: input.suitableConstructTasks }),
      ...(actualLoadT === undefined ? {} : { actualLoadT }),
      ...(ratedLoadT === undefined ? {} : { ratedLoadT }),
      ...(misuseOverride === undefined ? {} : { misuseOverride }),
    });
    if (!loaderGate.allowed) {
      return {
        ok: false,
        code: loaderGate.code ?? 'IMPLEMENT_INCOMPATIBLE',
        reason: loaderGate.detail ?? 'loader attachment refused',
      };
    }
    constructMisusePct = loaderGate.misuseHoursUpliftPct;
  }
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
        requiredPowerHp,
        offeredPowerHp: powerHp,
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
  // A header's published `mount: combine` is a hard runtime rule, not just a
  // catalog-load invariant: a tractor (or any other power unit) must never
  // claim a combine header. Legacy callers with no catalog still pass.
  if (
    nextHeaderId !== undefined &&
    headerMount === 'combine' &&
    powerUnitKind !== undefined &&
    powerUnitKind !== 'combine'
  ) {
    return {
      ok: false,
      code: 'IMPLEMENT_INCOMPATIBLE',
      reason: 'header requires combine mount',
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
    switchKm:
      Math.round(
        switchHours *
          (typeof switchTravelKmh === 'number' &&
          Number.isFinite(switchTravelKmh) &&
          switchTravelKmh > 0
            ? switchTravelKmh
            : SWITCH_TRAVEL_KMH) *
          100,
      ) / 100,
    attachChanged,
    headerChanged,
    ...(constructMisusePct === undefined
      ? {}
      : { misuseHoursUpliftPct: constructMisusePct }),
  };
}

/** Whether a header's crop scope covers the harvested crop. */
export function headerCoversCrop(
  cropScope: readonly string[],
  cropId: string,
): boolean {
  // An empty published scope is general-purpose, not "covers nothing": the
  // opening combines publish no crop restriction. A non-empty scope must name
  // the crop, so a genuinely wrong implement is still refused.
  return cropScope.length === 0 || cropScope.includes(cropId);
}

/* ---------------- repair as time, not just cash ----------------- */

/** Express repair price multiplier. */
export const REPAIR_EXPRESS_MULTIPLIER = 1.5;

/**
 * Condition restored by an automatic breakdown repair. Purpose: the quote
 * booked at breakdown and the condition gain applied when `readyTick` elapses
 * read the same constant so the workshop returns the machine to the condition
 * it was quoted for. Owner: machinery domain. Sync: `machineRepairQuote` and
 * `completeReadyRepairs` both consume this value.
 */
export const BREAKDOWN_REPAIR_CONDITION_GAIN = 20;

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
  /**
   * Condition of the machine at the moment a breakdown is booked. Purpose: a
   * wrecked unit (condition <20) needs a longer workshop slot than a healthy
   * one, so the published readiness is 5 days rather than the 2-day base.
   */
  readonly breakdownCondition?: number;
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
  if (
    input.breakdownCondition !== undefined &&
    (!Number.isFinite(input.breakdownCondition) ||
      input.breakdownCondition < 0 ||
      input.breakdownCondition > 100)
  ) {
    throw new RangeError('breakdown condition must be between 0 and 100');
  }
  const base =
    input.breakdownCondition !== undefined
      ? input.breakdownCondition < 20
        ? 5
        : 2
      : conditionGain <= 20
        ? 2
        : 4;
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
 * Dealer repair quote priced on the NAV uplift the repair actually records, so
 * a dealer repair is NAV-neutral (the cash charge equals the asset write-up)
 * and a yard repair is half that plus the stocked part. Leased kit carries no
 * farm value, so its quote falls back to the condition-basis uplift instead of
 * pricing a zero uplift as nearly free.
 */
export function dealerRepairQuoteCents(
  machine: MachineState,
  conditionGainApplied: number,
  express: boolean,
): number {
  if (!Number.isFinite(conditionGainApplied) || conditionGainApplied <= 0) {
    return 1;
  }
  const restoredCondition = Math.min(
    100,
    machine.condition + conditionGainApplied,
  );
  const upliftCents =
    machine.leased === true
      ? Math.max(
          0,
          resaleValueAtCondition(machine, restoredCondition) -
            resaleValueAtCondition(machine, machine.condition),
        )
      : repairValueGainCents(machine, conditionGainApplied);
  const base = Math.max(1, Math.round(upliftCents));
  return express
    ? Math.max(1, Math.round(base * REPAIR_EXPRESS_MULTIPLIER))
    : base;
}

/**
 * Increase in machinery NAV when a repair restores condition, on the same
 * haircut/hours basis `realisticResaleValueCents` uses so the readout matches scoring.
 */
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
    realisticResaleValueCents(machine, restoredCondition) -
      realisticResaleValueCents(machine, machine.condition),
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

/**
 * One priced repair record: the single quote authority behind both the published
 * `repair_machine` quote and its ledger posting (`partsCents + labourCents`).
 */
export interface MachineRepairQuoteRecord {
  readonly machineId: string;
  readonly partsCents: number;
  readonly labourCents: number;
  readonly days: number;
  readonly vendor: 'yard' | 'dealer';
  readonly resumeWorkOrderIds: readonly string[];
}

/** Repair quote record plus the applied gain and total expense it prices. */
export interface MachineRepairQuote extends MachineRepairQuoteRecord {
  readonly conditionGainApplied: number;
  /** Repairs-account debit: parts plus labour. */
  readonly totalCents: number;
  /** Condition after the repair, 0..100. */
  readonly conditionAfter: number;
  /** Realistic resale value at the current condition, cents. */
  readonly resaleBeforeCents: number;
  /** Realistic resale value at the restored condition, cents. */
  readonly resaleAfterCents: number;
  /** Machinery NAV uplift from the condition gain, cents. */
  readonly valueGainCents: number;
  /** NAV change after the repair's asset uplift and cash charge. */
  readonly netNavCents: number;
}

/**
 * Prices one repair as the tool will post it: the NAV-consistent cash quote
 * (yard labour is half price plus the stocked part), downtime days, vendor and
 * the persisted resume list in one record.
 */
export function machineRepairQuote(input: {
  readonly machine: MachineState;
  readonly conditionGain: number;
  readonly express: boolean;
  readonly partsInStock: boolean;
  readonly peakSeason: boolean;
  readonly vendor: 'yard' | 'dealer';
  readonly partsCents?: number;
  readonly resumeWorkOrderIds?: readonly string[];
  /** True when the quote is the Night breakdown recovery, not an agent repair. */
  readonly breakdown?: boolean;
}): MachineRepairQuote {
  const { machine, conditionGain, express, partsInStock, peakSeason, vendor } =
    input;
  if (!Number.isFinite(conditionGain) || conditionGain <= 0) {
    throw new RangeError('repair gain must be finite and positive');
  }
  const conditionGainApplied =
    Math.min(100, machine.condition + conditionGain) - machine.condition;
  const days = repairDowntimeDays({
    conditionGain: Math.max(1, conditionGainApplied),
    express,
    partsInStock,
    peakSeason,
    vendor,
    ...(input.breakdown === true
      ? { breakdownCondition: machine.condition }
      : {}),
  });
  const quotedCents = dealerRepairQuoteCents(
    machine,
    conditionGainApplied,
    express,
  );
  const labourCents =
    vendor === 'yard' ? Math.max(1, Math.round(quotedCents / 2)) : quotedCents;
  const partsCents =
    vendor === 'yard' ? Math.max(0, Math.round(input.partsCents ?? 0)) : 0;
  const totalCents = partsCents + labourCents;
  const conditionAfter = Math.min(
    100,
    machine.condition + conditionGainApplied,
  );
  return {
    machineId: machine.machineId,
    partsCents,
    labourCents,
    days,
    vendor,
    resumeWorkOrderIds: [...(input.resumeWorkOrderIds ?? [])],
    conditionGainApplied,
    totalCents,
    conditionAfter,
    resaleBeforeCents: realisticResaleValueCents(machine, machine.condition),
    resaleAfterCents: realisticResaleValueCents(machine, conditionAfter),
    valueGainCents: repairValueGainCents(machine, conditionGainApplied),
    netNavCents: repairNetNavCents(machine, conditionGainApplied, totalCents),
  };
}

/**
 * Paused operator-held work-order ids bound to one machine, read from persisted
 * scheduler state; weather and zone pauses are excluded and keep their own gates.
 */
export function pausedWorkOrderIdsForMachine(
  workOrders: readonly {
    readonly id: string;
    readonly machineId: string | null;
    readonly status: string;
    readonly pausedReason?: string | null;
  }[],
  machineId: string,
): string[] {
  return workOrders
    .filter(
      (order) =>
        order.machineId === machineId &&
        order.status === 'paused_operator' &&
        order.pausedReason === 'machine breakdown',
    )
    .map((order) => order.id);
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
  {
    id: 'calibration_kit',
    label: 'Dealer calibration kit',
    weightKg: 30,
    priceCents: 35_000,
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

/**
 * First factory option whose capability requirement the machine cannot meet.
 * Purpose: one authority for configure and acquisition so a kit cannot be
 * bolted onto an incapable unit through a different entry point. Owner: the
 * machinery domain; Sync: the capability strings come from the catalog machine
 * row and the option rows in MACHINE_FACTORY_OPTIONS.
 */
export function factoryOptionCapabilityMismatch(
  ids: readonly string[],
  capabilities: readonly string[],
): string | undefined {
  return resolveFactoryOptions(ids).find(
    (option) =>
      option.requiresCapability !== undefined &&
      !capabilities.includes(option.requiresCapability),
  )?.id;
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
 * calibration debits so option/ballast weight moves fuel, not just soil. A
 * combine-mounted header adds a fixed share so a header harvest burns more
 * than a bare power unit (CH-06).
 */
const HEADER_FUEL_DRAW_PCT = 0.05;

export function machineWeightFuelUpliftPct(input: {
  readonly implementWeightKg?: number;
  readonly ballastKg?: number;
  readonly headerMounted?: boolean;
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
  const headerDraw = input.headerMounted === true ? HEADER_FUEL_DRAW_PCT : 0;
  return (
    Math.round(
      Math.min(0.15, (implement + ballast) / 200_000 + headerDraw) * 10_000,
    ) / 10_000
  );
}

/**
 * Work-order fuel posting: one expense account (`fuel`) debited at the
 * undelivered burn quote (no delivery fee, no bulk tier) against the diesel
 * inventory asset instead of a second cash/expense track. Contaminated
 * on-board fuel burns extra litres through the optional quality uplift.
 */
export function fuelConsumptionPosting(
  burnLitres: number,
  dieselCentsPerL: number = DIESEL_PRICE_CENTS_PER_L,
  qualityUplift = 0,
): {
  readonly fuelCents: number;
  readonly entries: readonly {
    readonly accountId: string;
    readonly direction: 'debit' | 'credit';
    readonly amountCents: number;
  }[];
} {
  if (!Number.isFinite(qualityUplift) || qualityUplift < 0) {
    throw new RangeError('fuel-quality uplift must be finite and non-negative');
  }
  const fuelCents = Math.max(
    1,
    Math.round(
      burnLitres *
        (1 + qualityUplift) *
        fuelBurnPriceCentsPerL(dieselCentsPerL),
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

// @lat: [[machinery-labor#Machinery, labor, and stores#Inputs and upkeep]]
/**
 * The single diesel quote for input orders and yard-fuel/refuel paths: catalog base
 * (120c/L fallback), then supply-shock multiplier and the macro coupling `placeInputOrder` applies.
 */
export function dieselQuoteCentsPerL(input: DieselQuoteInput): number {
  return dieselQuoteBreakdown(input).quoteCentsPerL;
}

/** Attributed components of the shared diesel quote (base, shock, macro). */
export interface DieselQuoteBreakdown {
  readonly catalogBaseCentsPerL: number;
  readonly shockMultiplier: number;
  readonly macroMovePct: number;
  readonly quoteCentsPerL: number;
}

/**
 * Attributed diesel quote: the published catalogue base, the active supply
 * shock multiplier and the commodity macro move, matching the settlement
 * quote `dieselQuoteCentsPerL` returns.
 */
export function dieselQuoteBreakdown(
  input: DieselQuoteInput,
): DieselQuoteBreakdown {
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
  const quoteCentsPerL = macroAdjustedUnitPriceCents(
    shocked,
    input.catalogProduct?.price_index ?? 'diesel',
    commodityMove,
  );
  return {
    catalogBaseCentsPerL: base,
    shockMultiplier: multiplier,
    macroMovePct: Math.round(commodityMove * 100) / 100,
    quoteCentsPerL,
  };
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
 * crop-year winter prior (`seasonForRunDay(day) === 'winter'`) remains the
 * planning fallback when no reading is available.
 */
export function isFreezingSeason(day: number, temperatureC?: number): boolean {
  if (typeof temperatureC === 'number' && Number.isFinite(temperatureC)) {
    return temperatureC < FROZEN_WORK_TEMPERATURE_C;
  }
  return seasonForRunDay(day) === 'winter';
}

/** One shared freezing verdict and its basis for status, observation and lay-up. */
export interface FreezingVerdict {
  readonly freezing: boolean;
  readonly basis: 'temperature' | 'calendar';
  readonly temperatureC?: number;
}

/**
 * Resolves the day's freezing verdict from the run weather, falling back to the
 * crop-year winter calendar prior when the weather seam is unavailable.
 */
export function freezingForState(
  state: Pick<FarmState, 'climate' | 'clock'>,
  seed: string,
): FreezingVerdict {
  let temperatureC: number | undefined;
  try {
    const weather = weatherForRunDay({
      seed,
      climate: state.climate,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    temperatureC = (weather.tMinC + weather.tMaxC) / 2;
  } catch {
    temperatureC = undefined;
  }
  if (temperatureC === undefined) {
    return {
      freezing: isFreezingSeason(state.clock.day),
      basis: 'calendar',
    };
  }
  return {
    freezing: isFreezingSeason(state.clock.day, temperatureC),
    basis: 'temperature',
    temperatureC,
  };
}

/** Calendar days until the crop-year winter freeze window opens. */
export function daysUntilFreezingSeason(day: number): number {
  if (seasonForRunDay(day) === 'winter') return 0;
  for (let candidate = day; candidate <= DAYS_PER_CROP_YEAR; candidate += 1) {
    if (seasonForRunDay(candidate) === 'winter') return candidate - day;
  }
  return 0;
}

/** First crop-year day whose calendar season is winter (December 1). */
export function freezeWindowStartDay(): number {
  for (let day = 1; day <= DAYS_PER_CROP_YEAR; day += 1) {
    if (seasonForRunDay(day) === 'winter') return day;
  }
  return DAYS_PER_CROP_YEAR;
}

/**
 * Shared winter-storage window for status, observation, the tool and the Night
 * pass. Purpose: every consumer reads one verdict, countdown and window start
 * so the displayed deadline cannot disagree with settlement. Owner: machinery.
 */
export interface MachineLayUpWindow {
  readonly freezing: boolean;
  readonly basis: 'temperature' | 'calendar';
  readonly temperatureC?: number;
  readonly daysUntilFreeze: number;
  readonly freezeWindowStartDay: number;
}

export function machineLayUpWindowForState(
  state: Pick<FarmState, 'climate' | 'clock'>,
  seed: string,
): MachineLayUpWindow {
  const verdict = freezingForState(state, seed);
  return {
    freezing: verdict.freezing,
    basis: verdict.basis,
    ...(verdict.temperatureC === undefined
      ? {}
      : { temperatureC: verdict.temperatureC }),
    daysUntilFreeze: daysUntilFreezingSeason(state.clock.day),
    freezeWindowStartDay: freezeWindowStartDay(),
  };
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

/** Fuel burned for operating hours at the published rate plus calibration, terrain and fuel-quality uplift. */
export function machineFuelBurnL(
  hours: number,
  rateLPerHour: number,
  calibrationUplift = 0,
  terrainUplift = 0,
  qualityUplift = 0,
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
  if (!Number.isFinite(qualityUplift) || qualityUplift < 0) {
    throw new RangeError('fuel-quality uplift must be finite and non-negative');
  }
  return Math.max(
    0,
    Math.round(
      hours *
        rateLPerHour *
        (1 + calibrationUplift + terrainUplift + qualityUplift) *
        100,
    ) / 100,
  );
}

export const COLD_START_UPSET_PCT = 0.25;

// @lat: [[environmental-systems#Environmental systems#Environmental readiness integration]]
/** Cold-start failure probability: summer fuel in freezing weather may wax. */
export function coldStartFailureRisk(
  winterDiesel: boolean,
  freezing: boolean,
): number {
  if (!freezing) return 0;
  return winterDiesel ? 0 : COLD_START_UPSET_PCT;
}

/**
 * Residual-water freeze risk for implements without onboard diesel.
 * Purpose: a tractor-fed sprayer still carries water/chemical in the boom, so
 * an unstored freezing night can damage it even with no gelling fuel.
 * Owner: machinery. Sync: shares the published 0.25 freezing risk band with
 * `coldStartFailureRisk`; the lay-up seam clears eligibility consequences.
 */
export function sprayerWaterFreezeRisk(freezing: boolean): number {
  return freezing ? COLD_START_UPSET_PCT : 0;
}

/** Maximum charged cold-exposure nights per machine-year (full winter window). */
export const MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 120;

/**
 * Overnight cold-soak condition loss for an unstored machine, scaling with degrees
 * below freezing and the fuel-driven start risk; a laid-up machine takes none.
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

/**
 * Observability-only exposed-versus-laid-up loss comparison for one
 * machine-night (09-F2). The figures are the same percentage basis the Night
 * exposure charge uses; this helper never writes condition, inventory or the
 * ledger, and its result is published with `settlementInput: false`.
 */
export interface MachineColdExposureComparator {
  readonly id: string;
  readonly machineId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly temperatureC: number;
  readonly riskPct: number;
  /** Condition loss if the machine is left out overnight. */
  readonly exposedLossPct: number;
  /** Condition loss under the Night lay-up gate (always zero). */
  readonly laidUpLossPct: number;
  /** Exposed loss the laid-up baseline would have avoided. */
  readonly avoidedLossPct: number;
  readonly enablingTool: string;
  readonly basis: 'advisory-observation';
  readonly settlementInput: false;
}

// @lat: [[environmental-systems#Environmental systems#Waste handling#Night-bound inspection and advisory separation]]
/** Builds the side-by-side cold-exposure notice payload for a machine-night. */
export function machineColdExposureComparator(input: {
  readonly machineId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly temperatureC: number;
  readonly winterDiesel: boolean;
  readonly fuelTankL?: number;
  readonly winterExposureEligible?: boolean;
  readonly laidUp: boolean;
}): MachineColdExposureComparator | undefined {
  const temperature = Number.isFinite(input.temperatureC)
    ? input.temperatureC
    : FROZEN_WORK_TEMPERATURE_C;
  if (temperature >= FROZEN_WORK_TEMPERATURE_C) return undefined;
  if (input.fuelTankL === undefined && input.winterExposureEligible !== true) {
    return undefined;
  }
  const risk =
    input.fuelTankL === undefined
      ? sprayerWaterFreezeRisk(true)
      : coldStartFailureRisk(input.winterDiesel, true);
  const exposedLossPct = machineColdExposureLossPct(temperature, risk);
  if (exposedLossPct <= 0) return undefined;
  const laidUpLossPct = 0;
  return {
    id: `machine:cold-exposure-comparator:${input.yearIndex}:${input.day}:${input.machineId}`,
    machineId: input.machineId,
    yearIndex: input.yearIndex,
    day: input.day,
    temperatureC: temperature,
    riskPct: Math.round(risk * 1000) / 10,
    exposedLossPct,
    laidUpLossPct,
    avoidedLossPct: Math.round((exposedLossPct - laidUpLossPct) * 100) / 100,
    enablingTool: 'lay_up_machine',
    basis: 'advisory-observation',
    settlementInput: false,
  };
}

/* ---------------- combine settings that bite -------------------- */

/** Base rotor loss in percentage points before settings penalties. */
export const COMBINE_ROTOR_LOSS_BASE_PCT = 2;

/* ---------------- combine grain tank unload --------------------- */

/** One onboard grain lot split into the bin-transfer share and the tank remainder. */
export interface GrainLotUnloadSplit {
  /** Share leaving the tank; keeps the lot id the harvest work order names. */
  readonly moved: InventoryLotState;
  /** Onboard share left in the tank, or null when the whole lot moved. */
  readonly remainder: InventoryLotState | null;
}

/**
 * Splits one onboard grain lot so exactly `moveBu` leaves the combine tank: the moved
 * share keeps the lot id, the remainder gets a sibling id, and values sum to the input.
 */
export function splitGrainLotForUnload(
  lot: InventoryLotState,
  moveBu: number,
  taken: readonly { readonly id: string }[],
): GrainLotUnloadSplit {
  if (!Number.isFinite(moveBu) || moveBu <= 0) {
    throw new RangeError('unload quantity must be finite and positive');
  }
  if (!Number.isFinite(lot.quantity) || lot.quantity <= 0) {
    throw new RangeError('grain lot quantity must be finite and positive');
  }
  if (moveBu >= lot.quantity) {
    return { moved: lot, remainder: null };
  }
  const movedValueCents = Math.round((lot.valueCents * moveBu) / lot.quantity);
  const rootId = lot.grainTankRemainderOf ?? lot.id;
  return {
    moved: { ...lot, quantity: moveBu, valueCents: movedValueCents },
    remainder: {
      ...lot,
      id: uniqueId(`${rootId}-REMAINDER`, taken),
      quantity: lot.quantity - moveBu,
      valueCents: Math.max(0, lot.valueCents - movedValueCents),
      grainTankRemainderOf: rootId,
    },
  };
}

/* ---------------- auction economics ----------------------------- */

/** Fallback transport width (m) for machine moves when the catalog is silent. */
export const DEFAULT_TRANSPORT_WIDTH_M = 2.5;

// @lat: [[tool-plumbing#Tool plumbing#Structure sale and build tools]]
/** Auction commission rate and flat transport cost. */
export const AUCTION_COMMISSION_RATE = 0.03;
// @lat: [[tool-plumbing#Tool plumbing#Structure sale and build tools#sell_structure sale path]]
/** Shared auction transport cents constant used across machinery calculations. */
export const AUCTION_TRANSPORT_CENTS = 15_000;

/** Market-day noise band around the depreciated auction value (±10%). */
export const AUCTION_MARKET_NOISE_PCT = 0.1;

/** Relist fee for a second day at auction after a reserve failure. */
export const AUCTION_RELIST_COST_CENTS = 7_500;

/**
 * Provisional machine age in whole years from engine hours (1,000 h/yr).
 * Retained as the fallback for machines without a persisted acquisition date,
 * so worn high-hour machines still cannot realise book.
 */
export function machineAgeYears(engineHours: number | null): number {
  if (engineHours === null) return 0;
  if (!Number.isFinite(engineHours) || engineHours < 0) {
    throw new RangeError('engine hours must be finite and non-negative');
  }
  return Math.floor(engineHours / 1000);
}

/**
 * Whole calendar years since a persisted acquisition date, or the hours proxy
 * when no complete date is stamped. Purpose: idle milk tanks age on the
 * calendar at auction/resale rather than appearing new because they were never
 * run. Owner: machinery age authority. Sync: the acquisition ordinal may be
 * negative (a machine owned before the run started), so the ordinal arithmetic
 * treats the year index as a signed offset; a future-dated stamp is clamped to
 * zero years.
 */
export function machineAgeYearsAt(
  machine: {
    readonly engineHours: number | null;
    readonly acquisitionYearIndex?: number;
    readonly acquisitionDay?: number;
  },
  asOf: { readonly yearIndex: number; readonly day: number },
): number {
  const { acquisitionYearIndex, acquisitionDay } = machine;
  if (
    acquisitionYearIndex === undefined ||
    acquisitionDay === undefined ||
    !Number.isFinite(acquisitionYearIndex) ||
    !Number.isFinite(acquisitionDay) ||
    acquisitionDay < 1 ||
    acquisitionDay > 365 ||
    !Number.isFinite(asOf.yearIndex) ||
    !Number.isFinite(asOf.day) ||
    asOf.day < 1 ||
    asOf.day > 365
  ) {
    return machineAgeYears(machine.engineHours);
  }
  const asOfOrdinal = asOf.yearIndex * 365 + asOf.day;
  const acquiredOrdinal = acquisitionYearIndex * 365 + acquisitionDay;
  return Math.max(0, Math.floor((asOfOrdinal - acquiredOrdinal) / 365));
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
export function machineSaleQuoteCents(
  machine: MachineState,
  asOf?: { readonly yearIndex: number; readonly day: number },
): number {
  return realisticResaleValueCents(machine, machine.condition, asOf);
}

/**
 * Carrying value of a machine for disposal gain/loss. The basis is the
 * machine's own recorded purchase cost, or the stamped full-condition value
 * for an opening-fleet machine that was never capitalised. The aggregate
 * `equipment` ledger balance must not cap this: it holds other machines'
 * debits, so capping lets an opening sale consume another asset's basis and
 * flattens a later legitimate sale to zero.
 */
export function machineBookValueCents(machine: MachineState): number {
  const basis = machine.purchaseCostCents ?? fullConditionValueCents(machine);
  return Math.max(0, Math.round(basis));
}

/**
 * Herds that still reference one machine as their bulk tank or milking
 * parlor. Purpose: a bound machine cannot be sold, auctioned or relisted
 * without leaving a dangling `tankMachineId`/`milkingParlorMachineId` that
 * blocks collection (FB-10-02). Owner: machinery domain.
 */
export function herdsReferencingMachine(
  herds: readonly {
    readonly id: string;
    readonly tankMachineId?: string;
    readonly milkingParlorMachineId?: string;
  }[],
  machineId: string,
): readonly {
  readonly herdId: string;
  readonly role: 'tank' | 'parlor';
}[] {
  const references: { herdId: string; role: 'tank' | 'parlor' }[] = [];
  for (const herd of herds) {
    if (herd.tankMachineId === machineId) {
      references.push({ herdId: herd.id, role: 'tank' });
    }
    if (herd.milkingParlorMachineId === machineId) {
      references.push({ herdId: herd.id, role: 'parlor' });
    }
  }
  return references;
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
  readonly acquisitionYearIndex?: number;
  readonly acquisitionDay?: number;
  /** 0 for the first listing day, bumped on each relist so a redraw is fresh. */
  readonly relistCount?: number;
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
  readonly acquisitionYearIndex?: number;
  readonly acquisitionDay?: number;
  readonly relistCount?: number;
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
  // F49-02: one valuation authority. The hammer starts from the same
  // `appraisalResaleCents` basis NAV and the direct-sale quote use (condition
  // once, hours/age wear, single used-sale haircut); the seeded market-noise
  // band is the only auction-specific adjustment. The former full-condition /
  // gentler-hours / no-haircut basis let liquidation pump NAV.
  const conditionFactor = Math.max(0, Math.min(100, condition)) / 100;
  // Age comes from the shared age authority: the persisted acquisition date
  // when stamped, or the published engine-hours proxy when it is not. Keeping
  // the same resolution as NAV/direct sale is what makes the authority cap a
  // calm bound instead of a permanently saturated ceiling.
  const ageYears = appraisalAgeYearsAt(input, { yearIndex, day });
  const valuationCents = appraisalResaleCents({
    appraisalCents: Math.round(bookCents * conditionFactor),
    engineHours: Math.max(0, engineHours ?? 0),
    ageYears,
    haircutPct: USED_MACHINE_SALE_HAIRCUT_PCT,
  });
  // A relist is a fresh sale day even when the calendar has not moved: fold
  // the attempt counter into the machine coordinate so the same-day redraw is
  // genuinely different from the failed draw.
  const relistCount = Math.max(0, Math.trunc(input.relistCount ?? 0));
  const machineCoordinate =
    relistCount === 0 ? machineId : `${machineId}#relist-${relistCount}`;
  const draw = uniform(
    seed,
    'machinery.auction',
    day,
    rngPhaseCoordinate(yearIndex, 'auction', 'machine', machineCoordinate),
    0,
  );
  const noisePct =
    Math.round((draw - 0.5) * 2 * AUCTION_MARKET_NOISE_PCT * 10_000) / 10_000;
  return {
    grossCents: Math.max(0, Math.round(valuationCents * (1 + noisePct))),
    noisePct,
  };
}

/** Structured machinery auction quote shared by the read and settle surfaces. */
export interface MachineryAuctionQuote {
  readonly bookCents: number;
  readonly navMarkCents: number;
  readonly uncappedGrossCents: number;
  readonly grossCents: number;
  readonly noisePct: number;
  readonly cappedByAuthority: boolean;
  readonly authorityCeilingCents: number;
  readonly wearPct: number;
  readonly agingPct: number;
  readonly settlement: AuctionSettlement;
}

/**
 * The one machinery valuation authority for auction. F49-02: the engine hammer
 * uses a full-condition/gentler-hours basis, while NAV and the direct-sale
 * quote use `resaleValueCents` with the used-sale haircut. Liquidating at the
 * former reliably pumped NAV. The persisted resale mark is therefore the
 * ceiling; the seeded day noise may lift the hammer only inside the published
 * `AUCTION_MARKET_NOISE_PCT` band. Quotes, observation and settlement all call
 * this one helper.
 */
export function machineryAuctionQuoteFor(
  state: FarmState,
  machine: MachineState,
  seed: string,
  relistCount = 0,
): MachineryAuctionQuote {
  const bookCents = fullConditionValueCents(machine);
  const persistedMark = machine.resaleValueCents;
  const navMarkCents = Math.max(
    0,
    Math.round(
      typeof persistedMark === 'number' && Number.isFinite(persistedMark)
        ? persistedMark
        : machineSaleQuoteCents(machine, {
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
          }),
    ),
  );
  const realised = auctionRealisedGrossCents({
    bookCents,
    condition: machine.condition,
    engineHours: machine.engineHours ?? null,
    seed,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    machineId: machine.machineId,
    ...(machine.acquisitionYearIndex === undefined ||
    machine.acquisitionDay === undefined
      ? {}
      : {
          acquisitionYearIndex: machine.acquisitionYearIndex,
          acquisitionDay: machine.acquisitionDay,
        }),
    ...(relistCount > 0 ? { relistCount } : {}),
  });
  const authorityCeilingCents = Math.round(
    navMarkCents * (1 + AUCTION_MARKET_NOISE_PCT),
  );
  const grossCents = Math.min(realised.grossCents, authorityCeilingCents);
  const ageYears = machineAgeYearsAt(machine, state.clock);
  return {
    bookCents,
    navMarkCents,
    uncappedGrossCents: realised.grossCents,
    grossCents,
    noisePct: realised.noisePct,
    cappedByAuthority: grossCents < realised.grossCents,
    authorityCeilingCents,
    wearPct: appraisalWearPct(Math.max(0, machine.engineHours ?? 0)),
    agingPct: appraisalAgePct(ageYears),
    settlement: auctionSettlement(grossCents),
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

/**
 * Canonical gross resale basis for a persisted dryer fixed asset (DRYER-012).
 * Purpose: dryer disposal prices from the same stable full-condition basis as
 * machines and structures; a caller's price label is never consulted. Owner:
 * engine/machinery valuation. Sync: an absent stamped basis prices at zero, so
 * an opener without a dryer value cannot mint cash on disposal.
 */
export function dryerResaleValueCents(dryer: DryerAssetState): number {
  const condition = dryer.conditionPct ?? 100;
  return resaleValueAtCondition(
    {
      condition,
      resaleValueCents: dryer.fullResaleValueCents ?? 0,
      ...(dryer.fullResaleValueCents === undefined
        ? {}
        : { fullConditionValueCents: dryer.fullResaleValueCents }),
    },
    condition,
  );
}

/**
 * Dryer auction/disposal seam (DRYER-012): canonical gross basis → the shared
 * commission/transport settlement, with no caller-supplied price.
 */
export function dryerAuctionSettlement(
  dryer: DryerAssetState,
): AuctionSettlement {
  return auctionSettlement(dryerResaleValueCents(dryer));
}

/**
 * Removes the persisted dryer after its disposal has been settled. The
 * settlement is returned by `dryerAuctionSettlement`; this writer only drops
 * the asset identity so a second disposal cannot price the same dryer twice.
 */
export function withDryerDisposed(state: FarmState): FarmState {
  if (state.dryer === undefined) return state;
  const { dryer: disposed, ...rest } = state;
  void disposed;
  return rest;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Acquisition and auctions]]
// @lat: [[crop-operations#Crop operations#Value-added processing]]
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

// @lat: [[crops#Crops and soil#Soil#Soil state, stress, and field settlement]]
/**
 * T8: debt-driven neglect odds resolver. Every run consumes the ledger's
 * machinery debt points through `neglectUpliftPct` (plus the same overdue-
 * service 0.02 flat the proxy carries), so deferred upkeep, not just overdue
 * hours, drives breakdowns.
 */
export function machineryNeglectUpliftWithLedger(
  machine: MachineState,
  ledgerMachineryDebtPoints: number,
): number {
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
 * Adds field-work distance to the additive odometer at the published seam.
 * Purpose: the ruleset-agnostic accumulation used by the nightly odometer pass
 * so the 500 km service clock is reachable on every run.
 * Owner: the machinery domain; units are km at `MACHINE_ODOMETER_KM_PER_HOUR`.
 * Sync: callers must pass active field-work hours, never caller-supplied cash.
 */
export function accumulateMachineOdometerKm(
  machine: MachineState,
  hours: number,
): MachineState {
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError('operating hours must be finite and non-negative');
  }
  if (hours === 0) return machine;
  const next =
    Math.round(
      ((machine.odometerKm ?? 0) + hours * MACHINE_ODOMETER_KM_PER_HOUR) * 100,
    ) / 100;
  return { ...machine, odometerKm: next };
}

/**
 * Records field-work distance on the additive observer odometer. Every run
 * accumulates here at the shared nightly scale set by `accumulateMachineOdometerKm`.
 */
export function recordMachineDistanceKm(
  machine: MachineState,
  hours: number,
): MachineState {
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError('operating hours must be finite and non-negative');
  }
  return accumulateMachineOdometerKm(machine, hours);
}

/* ---------------- fuel grade / contamination stamp + tank leak ------- */

/** Maximum burn/wear uplift share from fully contaminated on-board fuel. */
export const FUEL_QUALITY_UPLIFT_MAX = 0.1;

/** Yard `fuel_tank` leak ceiling in litres per tick at zero condition. */
export const FUEL_TANK_LEAK_MAX_L_PER_TICK = 2;

/**
 * Burn/wear/quote uplift share (0..0.10) from the machine's persisted fuel
 * contamination stamp. Purpose: bad fuel pulls harder, wears faster and
 * quotes higher through one state-derived reader, never a caller argument.
 * Owner: the machinery domain. Sync: reads only `fuelContaminationPct`;
 * absent means clean fuel and a zero uplift.
 */
export function fuelQualityUpliftPct(
  machine: Pick<MachineState, 'fuelContaminationPct'>,
): number {
  const contamination = machine.fuelContaminationPct ?? 0;
  if (!Number.isFinite(contamination) || contamination <= 0) return 0;
  const bounded = Math.max(0, Math.min(100, contamination));
  return (
    Math.round((bounded / 100) * FUEL_QUALITY_UPLIFT_MAX * 10_000) / 10_000
  );
}

/**
 * Stamps the machine-consumed fuel grade and contamination share. Purpose: the
 * burn/wear/quote path reads persisted quality, so refuel must write it.
 * Owner: the machinery domain. Sync: the 0..100 scale matches lot quality
 * conventions; `fuelGrade` spelling matches the scenario seam.
 */
export function stampMachineFuelQuality(
  machine: MachineState,
  grade: 'summer' | 'winter',
  contaminationPct: number,
): MachineState {
  if (grade !== 'summer' && grade !== 'winter') {
    throw new RangeError('fuel grade must be summer or winter');
  }
  if (!Number.isFinite(contaminationPct) || contaminationPct < 0) {
    throw new RangeError('fuel contamination must be finite and non-negative');
  }
  return {
    ...machine,
    fuelGrade: grade,
    fuelContaminationPct: Math.max(0, Math.min(100, contaminationPct)),
  };
}

/**
 * Yard-tank leak litres for one tick from the persisted `fuel_tank`
 * structure condition. Purpose: a rusting tank weeps diesel, so the reserve
 * draw must read the structure seam. Owner: the machinery/fuel domain; the
 * Night pass applies the mutation to the yard lot. Sync: condition 100 leaks
 * nothing; condition 0 leaks the bounded ceiling per tick.
 */
export function fuelTankLeakLitres(structureCondition: number): number {
  return tankLeakLossLitres(structureCondition);
}

/**
 * Mutation hook: applies one tick of `fuel_tank` weep to yard reserve litres.
 * Purpose: exposes the structure-to-litres write so the fuel/scenario wave
 * keeps the lot-side shape while this seam owns the maths. Owner: machinery.
 * Sync: never drives the reserve below zero; rounds to whole litres.
 */
export function applyFuelTankLeakReserve(
  reserveLitres: number,
  structureCondition: number,
): number {
  if (!Number.isFinite(reserveLitres) || reserveLitres < 0) {
    throw new RangeError('reserve litres must be finite and non-negative');
  }
  return Math.max(
    0,
    Math.round(reserveLitres - fuelTankLeakLitres(structureCondition)),
  );
}

/* ---------------- bounded machine spill-release state ----------------- */

/** Spill kinds a machine can release: fuel, hydraulic fluid, implement break. */
export const MACHINE_SPILL_KINDS = [
  'fuel',
  'hydraulic',
  'implement_break',
] as const;

/** One spill kind releasable from a machine. */
export type MachineSpillKind = (typeof MACHINE_SPILL_KINDS)[number];

/** Bounded spill-release record carried on the machine. */
export interface MachineSpillState {
  readonly kind: MachineSpillKind;
  readonly litres: number;
  readonly contained: boolean;
  readonly cleaned: boolean;
  readonly onsetTick: number;
  /** Field the spread hook attributes soil/water exposure to, once resolved. */
  readonly spreadFieldId?: string;
  /** Whether an operator exposure was recorded for this release. */
  readonly workerExposed?: boolean;
}

/** Upper bound on one machine spill release in litres. */
export const MACHINE_SPILL_MAX_L = 50;

/** Paid containment charge (crew + absorbent), settled via the ledger. */
export const MACHINE_SPILL_CONTAIN_COST_CENTS = 2_800;

/** Paid cleanup base charge (disposal + reporting), settled via the ledger. */
export const MACHINE_SPILL_CLEANUP_BASE_CENTS = 3_600;

/** Paid cleanup rate per released litre. */
export const MACHINE_SPILL_CLEANUP_CENTS_PER_L = 15;

/** Observation code for an active machine spill release. */
export const MACHINE_SPILL_ALERT_CODE = 'MACHINE_SPILL';

/** Violation code for a reportable, uncontained machine spill. */
export const MACHINE_SPILL_VIOLATION_CODE = 'MACHINE_SPILL_UNREPORTED';

/** True when a string names a machine spill kind. */
export function isMachineSpillKind(value: string): value is MachineSpillKind {
  return (MACHINE_SPILL_KINDS as readonly string[]).includes(value);
}

// @lat: [[compliance-trade#Compliance and trade integrity#Sprayer hygiene and changeover#Hygiene seam and records]]
/**
 * Records a bounded spill release on a machine. Purpose: a leak becomes
 * priced contain/clean work instead of vanishing. Owner: machinery. Sync: one
 * active spill per machine; a second release while one is open is refused by
 * returning the machine unchanged.
 */
export function recordMachineSpill(
  machine: MachineState,
  kind: MachineSpillKind,
  litres: number,
  onsetTick: number,
): MachineState {
  if (!isMachineSpillKind(kind)) {
    throw new RangeError('unknown machine spill kind');
  }
  if (!Number.isFinite(litres) || litres <= 0) {
    throw new RangeError('spill litres must be finite and positive');
  }
  if (!Number.isSafeInteger(onsetTick) || onsetTick < 0) {
    throw new RangeError(
      'spill onset tick must be a non-negative safe integer',
    );
  }
  if (machine.spill !== undefined && !machine.spill.cleaned) return machine;
  return {
    ...machine,
    spill: {
      kind,
      litres: Math.round(Math.min(MACHINE_SPILL_MAX_L, litres) * 100) / 100,
      contained: false,
      cleaned: false,
      onsetTick,
    },
  };
}

/** Marks a machine spill contained (spread stops; cleanup still owed). */
export function containMachineSpill(machine: MachineState): MachineState {
  if (machine.spill === undefined || machine.spill.cleaned) return machine;
  return { ...machine, spill: { ...machine.spill, contained: true } };
}

/** Marks a machine spill cleaned after its cleanup charge has settled. */
export function cleanMachineSpill(machine: MachineState): MachineState {
  if (machine.spill === undefined) return machine;
  return {
    ...machine,
    spill: { ...machine.spill, contained: true, cleaned: true },
  };
}

/**
 * Paid cleanup quote for a machine spill, settled separately from repair.
 * Purpose: containment/cleanup cash never rides the `repairMachine` condition
 * quote. Owner: machinery. Sync: base plus per-litre rate, integer cents.
 */
export function machineSpillCleanupQuoteCents(
  spill: Pick<MachineSpillState, 'litres'>,
): number {
  if (!Number.isFinite(spill.litres) || spill.litres < 0) {
    throw new RangeError('spill litres must be finite and non-negative');
  }
  return (
    MACHINE_SPILL_CLEANUP_BASE_CENTS +
    Math.max(0, Math.round(spill.litres * MACHINE_SPILL_CLEANUP_CENTS_PER_L))
  );
}

/**
 * Persisted soil/water spread hook: share of the release reaching soil or
 * water. Purpose: the Night pass persists the attributed field and the
 * exposure notice from this share. Owner: machinery. Sync: uncontained
 * releases spread fully, contained ones leave a residual quarter, cleaned
 * ones spread nothing.
 */
export function machineSpillSpreadShare(
  spill: Pick<MachineSpillState, 'contained' | 'cleaned'>,
): number {
  if (spill.cleaned) return 0;
  return spill.contained ? 0.25 : 1;
}

/**
 * Reporting-threshold hook: a machine spill at or above the published waste
 * reporting quantity is reportable and an uncontained one is a violation.
 * Purpose: shares the waste-system threshold authority, not a second number.
 */
export function machineSpillReportable(
  spill: Pick<MachineSpillState, 'litres'>,
): boolean {
  if (!Number.isFinite(spill.litres) || spill.litres < 0) return false;
  return spill.litres >= SPILL_REPORT_THRESHOLD_QUANTITY;
}

/** Bounded observation readout for a machine spill release. */
export interface MachineSpillObservation {
  readonly hasSpill: boolean;
  readonly kind: MachineSpillKind | null;
  readonly litres: number;
  readonly contained: boolean;
  readonly cleaned: boolean;
  readonly reportable: boolean;
  readonly alertCode: typeof MACHINE_SPILL_ALERT_CODE | null;
  readonly violationCode: typeof MACHINE_SPILL_VIOLATION_CODE | null;
}

/** Named observation helper: one bounded readout per machine. */
export function machineSpillObservation(
  machine: Pick<MachineState, 'spill'>,
): MachineSpillObservation {
  const spill = machine.spill;
  if (spill === undefined) {
    return {
      hasSpill: false,
      kind: null,
      litres: 0,
      contained: false,
      cleaned: false,
      reportable: false,
      alertCode: null,
      violationCode: null,
    };
  }
  const reportable = machineSpillReportable(spill);
  return {
    hasSpill: !spill.cleaned,
    kind: spill.kind,
    litres: spill.litres,
    contained: spill.contained,
    cleaned: spill.cleaned,
    reportable,
    alertCode: spill.cleaned ? null : MACHINE_SPILL_ALERT_CODE,
    violationCode:
      reportable && !spill.contained ? MACHINE_SPILL_VIOLATION_CODE : null,
  };
}

/* ---------------- bounded machine fire path --------------------------- */

/** Bounded condition loss points by catalog fire severity band. */
export const MACHINE_FIRE_LOSS_BY_SEVERITY: Readonly<
  Record<'low' | 'medium' | 'high', number>
> = { low: 15, medium: 25, high: 35 };

/** Bounded downtime in days for a fire-damaged machine. */
export const MACHINE_FIRE_DOWNTIME_DAYS = 5;

/** Observation code for a machine fire write-down. */
export const MACHINE_FIRE_OBSERVATION_CODE = 'MACHINE_FIRE';

/**
 * Bounded machine condition loss for a fire severity. Purpose: one authority
 * for the ignition callers in events, scheduler and Night paths. Owner:
 * machinery. Sync: values are condition points, clamped to 0..100.
 */
export function machineFireLossPct(
  severity: 'low' | 'medium' | 'high',
): number {
  return MACHINE_FIRE_LOSS_BY_SEVERITY[severity] ?? 25;
}

/**
 * Applies bounded fire damage: condition loss via the canonical resale write,
 * plus the same out-of-service/ready-tick downtime a repair owns. Purpose:
 * gives every ignition caller one NAV-coupled write. Owner: machinery. Sync:
 * resale recomputes from the stable basis, so scoring and sale quotes agree.
 */
export function applyMachineFireDamage(
  machine: MachineState,
  lossPct: number,
  currentTick: number,
  fireEventId?: string,
): MachineState {
  if (!Number.isFinite(lossPct) || lossPct < 0) {
    throw new RangeError('fire loss must be finite and non-negative');
  }
  if (!Number.isSafeInteger(currentTick) || currentTick < 0) {
    throw new RangeError('current tick must be a non-negative safe integer');
  }
  const loss = Math.max(0, Math.min(100, lossPct));
  return {
    ...withRecomputedResale(machine, machine.condition - loss),
    outOfService: true,
    readyTick: readyTickAfterDays(currentTick, MACHINE_FIRE_DOWNTIME_DAYS),
    workshopJobId: `WS-FIRE-${machine.machineId}-${currentTick}`,
    ...(fireEventId === undefined ? {} : { lastFireEventId: fireEventId }),
  };
}

/** Bounded observation readout for a fire-damaged machine. */
export function machineFireObservation(
  machine: Pick<MachineState, 'outOfService' | 'readyTick' | 'lastFireEventId'>,
): {
  readonly fireDamaged: boolean;
  readonly readyTick: number | null;
  readonly alertCode: typeof MACHINE_FIRE_OBSERVATION_CODE | null;
} {
  const fireDamaged =
    machine.outOfService === true && machine.lastFireEventId !== undefined;
  return {
    fireDamaged,
    readyTick: machine.readyTick ?? null,
    alertCode: fireDamaged ? MACHINE_FIRE_OBSERVATION_CODE : null,
  };
}

/* ---------------- repair idempotency + surfaced quote lines ------------ */

/**
 * Idempotency key binding one paid repair to machine, tick and gain.
 * Purpose: scheduler, shop, reflection and replay paths share one marker so
 * a retried repair cannot re-post cash or re-heal condition. Owner: machinery.
 */
export function repairCompletionKey(
  machineId: string,
  tick: number,
  conditionGain: number,
): string {
  if (machineId.length === 0) {
    throw new RangeError('repair machine id must not be empty');
  }
  if (!Number.isSafeInteger(tick) || tick < 0) {
    throw new RangeError('repair tick must be a non-negative safe integer');
  }
  if (!Number.isFinite(conditionGain) || conditionGain <= 0) {
    throw new RangeError('repair gain must be finite and positive');
  }
  return `RCMP-${machineId}-${tick}-${Math.round(conditionGain * 100)}`;
}

/**
 * Whether this repair key is already stamped on the machine. Purpose: the
 * check that runs before any ledger post or condition heal. Owner: machinery.
 */
export function isRepairDuplicate(
  machine: Pick<MachineState, 'lastRepairKey'>,
  key: string,
): boolean {
  return machine.lastRepairKey === key;
}

/**
 * Applies one paid repair exactly once: a duplicate key returns the machine
 * unchanged so the caller skips both the ledger post and the condition heal.
 * Purpose: the single seam for scheduler/shop/reflection/replay repairs.
 * Owner: machinery. Sync: stamps `lastRepairKey`/`lastRepairTick` alongside
 * the `repairMachine` condition write.
 */
export function applyIdempotentRepair(
  machine: MachineState,
  key: string,
  tick: number,
  conditionGain: number,
  costCents: number,
): { readonly machine: MachineState; readonly duplicate: boolean } {
  if (isRepairDuplicate(machine, key)) return { machine, duplicate: true };
  if (!Number.isSafeInteger(tick) || tick < 0) {
    throw new RangeError('repair tick must be a non-negative safe integer');
  }
  const { machine: healed } = repairMachine(machine, conditionGain, costCents);
  return {
    machine: { ...healed, lastRepairKey: key, lastRepairTick: tick },
    duplicate: false,
  };
}

/** Repair quote with surfaced option and weight lines. */
export interface RepairQuoteBreakdown {
  readonly baseCents: number;
  /** Fitted factory-option price already capitalized in the repair basis. */
  readonly optionsPriceCents: number;
  /** Configured weight uplift share moving pre-work fuel burn. */
  readonly weightUpliftPct: number;
  readonly express: boolean;
  readonly totalCents: number;
  /** Enabling tool that changes the fitted options or configured weight. */
  readonly enablingTool: 'configure_machine';
  /** Enabling tool for drift that configured weight/options cannot clear. */
  readonly calibrationEnablingTool: 'calibrate_equipment';
}

/**
 * Pre-work/repair quote surfacing weight and factory-option lines; the total prices
 * from the full-condition basis, so option lines are informational only.
 */
export function repairQuoteBreakdown(
  machine: MachineState,
  conditionGainApplied: number,
  express: boolean,
): RepairQuoteBreakdown {
  if (!Number.isFinite(conditionGainApplied) || conditionGainApplied <= 0) {
    throw new RangeError('repair gain must be finite and positive');
  }
  const baseCents = repairQuoteCents(
    fullConditionValueCents(machine),
    conditionGainApplied,
    express,
  );
  const optionsPriceCents = factoryOptionsAdjustments(
    machine.configure?.installedOptions ?? [],
  ).priceCents;
  const headerMounted =
    machine.headerId !== undefined || machine.configure?.headerId !== undefined;
  const weightUpliftPct = machineWeightFuelUpliftPct({
    ...(machine.configure?.implementWeightKg !== undefined
      ? { implementWeightKg: machine.configure.implementWeightKg }
      : {}),
    ...(machine.configure?.ballastKg !== undefined
      ? { ballastKg: machine.configure.ballastKg }
      : {}),
    ...(headerMounted ? { headerMounted: true } : {}),
  });
  return {
    baseCents,
    optionsPriceCents,
    weightUpliftPct,
    express,
    totalCents: baseCents,
    enablingTool: 'configure_machine',
    calibrationEnablingTool: 'calibrate_equipment',
  };
}

/**
 * Pre-work fuel quote in litres with the configured weight uplift applied.
 * Purpose: gives scheduler/quote callers the same weight-adjusted burn the
 * Night tank draw settles, instead of the unadjusted catalog rate. Owner:
 * machinery. Sync: uplift source is `machineWeightFuelUpliftPct`.
 */
/**
 * Bare implement weight published by the equipment catalog. Purpose: a bare
 * implement still smears wet ground; the catalog estimate is the floor that a
 * configured weight can replace, never a caller argument. Owner: catalog;
 * Sync: reads the same `implement_weight_kg` field validated by MachineSchema.
 */
export function catalogImplementWeightKg(
  equipmentId: string | undefined,
): number {
  if (equipmentId === undefined) return 0;
  const machines = (
    equipmentCatalogData as {
      readonly machines: readonly {
        readonly id: string;
        readonly implement_weight_kg?: number;
      }[];
    }
  ).machines;
  const row = machines.find((machine) => machine.id === equipmentId);
  const weight = row?.implement_weight_kg;
  return typeof weight === 'number' && Number.isFinite(weight) && weight > 0
    ? weight
    : 0;
}

export function quotedBurnWithWeightL(
  baseBurnL: number,
  machine: Pick<MachineState, 'configure' | 'headerId'>,
): number {
  if (!Number.isFinite(baseBurnL) || baseBurnL < 0) {
    throw new RangeError('base burn must be finite and non-negative');
  }
  const headerMounted =
    machine.headerId !== undefined || machine.configure?.headerId !== undefined;
  const uplift = machineWeightFuelUpliftPct({
    ...(machine.configure?.implementWeightKg !== undefined
      ? { implementWeightKg: machine.configure.implementWeightKg }
      : {}),
    ...(machine.configure?.ballastKg !== undefined
      ? { ballastKg: machine.configure.ballastKg }
      : {}),
    ...(headerMounted ? { headerMounted: true } : {}),
  });
  return Math.round(baseBurnL * (1 + uplift) * 100) / 100;
}
