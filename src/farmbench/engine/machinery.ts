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

import { uniqueId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  CONSTRUCT_SUB_TASKS,
  constructAttachmentGate,
  loaderOverloadWearUpliftPct,
  type ConstructSubTask,
} from './application-constraints.ts';
import {
  commodityReferenceMovePct,
  macroAdjustedUnitPriceCents,
} from './input-market.ts';
import type { InventoryLotState, StructureState } from './state/storage-state.ts';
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
import { appraisalResaleCents } from './transaction-friction.ts';
import { neglectUpliftPct } from './upkeep.ts';
import { SPILL_REPORT_THRESHOLD_QUANTITY } from './waste-system.ts';

declare module './state/land-state.ts' {
  interface MachineState {
    readonly mudWorkHours?: number;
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
    /**
     * Milking-parlor operating seams. Purpose: carry the catalog stall count,
     * the current session's cow count and the day's operator-hours so milking
     * is a bounded, state-derived operation rather than an instant flag check.
     * Owner: the dairy/machinery domain; stamps come from acquisition and the
     * collect handler. Sync: session counters reset when the day changes and
     * never exceed `parlorStalls` from the catalog row.
     */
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
    /**
     * Persisted calendar acquisition date for auction/resale age. Purpose: a
     * milk tank that sat idle still ages, so hours alone cannot understate its
     * age at sale. Owner: the machinery domain; stamped by milk-tank buy/lease
     * from the run clock. Sync: both fields must be present or age falls back
     * to the hours proxy; other machines stay on the hours basis.
     */
    readonly acquisitionYearIndex?: number;
    readonly acquisitionDay?: number;
    /**
     * Persisted fuel contamination stamp (0..100 share) for the machine's
     * on-board tank. Purpose: bad fuel moves burn, wear and fuel quotes, so
     * the tank's quality must be state rather than a caller argument. Owner:
     * the machinery domain; stamped by refuel/fuel-quality handlers. Sync: the
     * 0..100 scale matches lot `qualityPct` conventions so the lot-side stamp
     * stays compatible; `fuelGrade` itself is stamped by scenario/acquisition.
     */
    readonly fuelContaminationPct?: number;
    /**
     * Idempotency marker for a completed paid repair. Purpose: scheduler, shop,
     * reflection and replay paths must not re-post cash or re-heal condition
     * for the same repair. Owner: machinery; stamped by `applyIdempotentRepair`.
     * Sync: the key binds machine, tick and gain; the check runs before any
     * ledger post or condition write.
     */
    readonly lastRepairKey?: string;
    readonly lastRepairTick?: number;
    /**
     * Resume-on-repair list persisted with the repair job (B489).
     *
     * Purpose: the paused operator-held work-order ids captured when the
     * repair was booked are stored on the machine that owns the job, and the
     * machinery completion pass resumes exactly these ids. Owner: the
     * `repair_machine` tool writes it from persisted scheduler state;
     * `completeReadyRepairs` consumes and clears it. Sync: absent or empty
     * means nothing resumes; the browser never infers the list.
     */
    readonly repairResumeWorkOrderIds?: readonly string[];
    /**
     * Bounded spill-release state for this machine (fuel, hydraulic or
     * implement-break). Purpose: a leak is contained then cleaned as two
     * priced steps, not silently erased. Owner: machinery; writers are
     * `recordMachineSpill`, `containMachineSpill` and `cleanMachineSpill`.
     * Sync: at most one active spill per machine; cleanup settles through the
     * ledger separately from `repairMachine`.
     */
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

declare module './state/storage-state.ts' {
  interface InventoryLotState {
    /**
     * Root harvest lot an onboard tank remainder descends from. Purpose: a
     * partial `unload_grain` splits the lot its work order names, and the
     * remainder must still resolve back to that order for the next unload.
     * Owner: machinery grain-tank unload; Sync: always the root `L-<order id>`
     * (never a chained remainder id), so one lookup reaches every descendant.
     */
    readonly grainTankRemainderOf?: string;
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
export const COLD_WEAR_MULTIPLIER = 4;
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
  /** Booked and rated loader lift used to price overload wear (short tons). */
  readonly loadT?: number;
  readonly ratedLoadT?: number;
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

/**
 * Returns breakdown probability for the supplied operating hours.
 *
 * Purpose: the condition/hours hazard layer consumed by the Night failure roll.
 * Owner: machinery domain; the engine adds neglect and cold uplift afterwards
 * and applies its own combined cap. Sync: this helper's standalone cap is 0.25
 * while `machineBreakdownProbability` caps the uplifted combined probability at
 * 0.6 — the two limits are distinct layers and are not interchangeable.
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
 * Layers the neglect and cold-start uplifts onto a base breakdown hazard.
 * Purpose: one place decides which uplifts apply, so a tractor-fed implement
 * with no fuel tank still takes the cold-start uplift it computed, while the
 * neglect uplift stays gated on the fuel/calibration regime. Owner: machinery
 * domain. Sync: `createMachinerySystem` is the only caller; the combined cap is
 * 0.6 and a zero cold risk leaves the base (and legacy behaviour) untouched.
 */
export function machineBreakdownProbability(
  baseProbability: number,
  uplift: {
    readonly inRegime: boolean;
    readonly neglectUplift: number;
    readonly coldRisk: number;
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
  return probability;
}

/** Equipment-id fragment identifying separately inventoried harvest headers. */
export const HEADER_EQUIPMENT_ID_FRAGMENT = 'header';

/** True when a fleet record is a separately inventoried harvest header. */
export function isHeaderMachine(machine: { readonly equipmentId?: string }): boolean {
  return (machine.equipmentId ?? '').includes(HEADER_EQUIPMENT_ID_FRAGMENT);
}

/**
 * Header-only breakage probability for the supplied cutting hours.
 * Purpose: headers fail from cutterbar fatigue and foreign-object strikes
 * proportional to hours spent cutting at full load, not to the power
 * unit's engine hours — so a header kept past service carries its own
 * hazard even behind a fresh combine. The steeper ramp (full load by 6 h
 * vs 10 h) and the higher base rate are provisional (estimate/low) until
 * rock-strike logs calibrate them. Standalone cap 0.25 like breakdownHazard.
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
 * Returns the work-rate modifier for a machine's condition band.
 * Purpose: converts persisted condition into slower progress for 40-69 and a
 * flat 1.0 at 70+. Owner: engine/machinery. Sync: a machine below
 * `GROUNDED_CONDITION` has rate 0 — it cannot progress at all. `machineGrounded`
 * remains the binding gate that refuses the grounded baler at activation, but
 * any caller reading the rate directly now sees the same refusal.
 */
export function machineWorkRateFactor(condition: number): number {
  if (!Number.isFinite(condition) || condition < 0 || condition > 100) {
    throw new RangeError('machine condition must be between 0 and 100');
  }
  if (condition < GROUNDED_CONDITION) return 0;
  if (condition >= 70) return 1;
  return 0.8 + ((condition - GROUNDED_CONDITION) / 30) * 0.1;
}

/**
 * Published dairy crew time per 40 cows per milking (hours), midpoint of the
 * 2–3 h band. Purpose: gives a collect action a state-derived operator-hour
 * cost instead of a caller-supplied economics value. Owner: engine/machinery.
 * Sync: used by `parlorMilkingHours` and the parlor collect gate; the divisor
 * is 40 head and the result scales linearly with head and daily cadence.
 */
export const PARLOR_HOURS_PER_40_COWS = 2.5;

/**
 * Operator-hours for one day's milking of a herd through the parlor.
 * Purpose: bounds the advertised throughput so a 40-cow 2× day consumes the
 * published crew time. Owner: engine/machinery. Sync: cadence is the herd's
 * persisted 2/3 value, never a caller argument; hours are rounded up to 0.01.
 */
export function parlorMilkingHours(
  head: number,
  milkingsPerDay: 2 | 3,
): number {
  const cows = Number.isFinite(head) ? Math.max(0, Math.floor(head)) : 0;
  const hours = (cows * PARLOR_HOURS_PER_40_COWS * milkingsPerDay) / 40;
  return Math.ceil(hours * 100) / 100;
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

/** Estimates resale value after accounting for an asset's current condition. */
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
  const basis = assetFullConditionValueCents(structure);
  return {
    ...structure,
    condition: bounded,
    resaleValueCents: Math.round((basis * bounded) / 100),
    fullResaleValueCents: basis,
  };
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
 * Realistic cash resale basis: condition once, then hours/age depreciation and
 * the published resale haircut. NAV and sale quote share this basis so a paper
 * value can never exceed what the machine actually fetches. Leased kit owns no
 * equity, so it is deliberately worth zero here even though its full-condition
 * basis still prices repairs; keeping this one write zero also holds NAV at zero.
 * Owner: the machinery domain. Sync: every condition write routes through
 * `withRecomputedResale`, so this guard alone prevents a leased-asset NAV mint.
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
    ageYears:
      asOf === undefined
        ? machineAgeYears(machine.engineHours)
        : machineAgeYearsAt(machine, asOf),
    haircutPct: USED_MACHINE_SALE_HAIRCUT_PCT,
  });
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
  readonly switchTravelKmh?: number | undefined;
  /** Catalog `mount` of the header being fitted; `combine` requires a combine. */
  readonly headerMount?: string | null | undefined;
  /** Catalog `kind` of the power unit the header would be fitted to. */
  readonly powerUnitKind?: string | undefined;
  /** Loader construct sub-task the attachment must be suitable for. */
  readonly subTask?: ConstructSubTask | undefined;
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

/**
 * Increase in machinery NAV when a repair restores condition.
 *
 * Purpose: the repair readout must match the scored machinery bucket, which
 * uses the haircut/hours basis in `realisticResaleValueCents`. Owner: machinery
 * valuation; `withRecomputedResale` is the only condition-write site. Sync:
 * scoring and the repair tool both consume this helper, so switching basis
 * here moves both figures together.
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
 * One priced repair record: the single quote authority shared by the
 * `repair_machine` tool's published quote and its ledger posting.
 *
 * Purpose: the tool used to publish a full-condition audit quote and charge a
 * different resale-basis quote, so "the quote shown" and "the posting after"
 * were two computations. This record is the one computation: `partsCents` is
 * the stocked-parts leg credited to inventory (yard only; a dealer quote is
 * all-in cash), `labourCents` is the cash service charge, and
 * `partsCents + labourCents` is exactly the repairs-account debit the tool
 * posts. Owner: machinery valuation. Sync: `resumeWorkOrderIds` is the
 * persisted resume-on-repair list stored with the repair job on the machine,
 * so the browser never infers which paused orders come back.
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
}): MachineRepairQuote {
  const {
    machine,
    conditionGain,
    express,
    partsInStock,
    peakSeason,
    vendor,
  } = input;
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
  return {
    machineId: machine.machineId,
    partsCents,
    labourCents,
    days,
    vendor,
    resumeWorkOrderIds: [...(input.resumeWorkOrderIds ?? [])],
    conditionGainApplied,
    totalCents: partsCents + labourCents,
  };
}

/**
 * Paused operator-held work-order ids bound to one machine.
 *
 * Purpose: the resume-on-repair list is read from persisted scheduler state at
 * repair time, never inferred by the caller. Only `paused_operator` orders are
 * collected: a weather or zone pause is not caused by the machine and keeps its
 * own resume gates.
 */
export function pausedWorkOrderIdsForMachine(
  workOrders: readonly {
    readonly id: string;
    readonly machineId: string | null;
    readonly status: string;
  }[],
  machineId: string,
): string[] {
  return workOrders
    .filter(
      (order) =>
        order.machineId === machineId && order.status === 'paused_operator',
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
 * asset instead of a second cash/expense track. Contaminated on-board fuel
 * burns extra litres through the optional quality uplift.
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
        deliveredFuelPriceCentsPerL(burnLitres, dieselCentsPerL),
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
 *
 * Purpose: canonical price authority for every diesel purchase, so a catalog
 * diesel base moves `refuel` quotes without a second price table. Owner: the
 * machinery domain (this symbol lives here; `fuel-pricing.ts` owns the constant
 * `DIESEL_PRICE_CENTS_PER_L` and `fuelDeliveryCostCents`, not this function).
 * Sync: 120c/L is the published fallback, not a fixed price; delivery adds
 * `FUEL_DELIVERY_FEE_CENTS_PER_L` on the yard-fuel path.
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

// @lat: [[machinery-labor#Fuel and logistics]]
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

/**
 * Overnight cold-soak condition loss for an unstored machine. The loss scales
 * with how far the night is below freezing and the fuel-driven start risk; a
 * machine laid up for the year takes none of it.
 *
 * Laid-up cold-exposure comparator: compare an exposed machine
 * (`machineColdExposureLossPct(tMinC, coldStartFailureRisk(...))` > 0) against
 * the same machine with `laidUp`/`layUpYearIndex` set (loss 0 by the Night
 * lay-up gate). `coldStartFailureRisk` supplies the fuel half of the
 * comparator (summer fuel below freezing = 0.25, winter fuel = 0); the
 * temperature severity supplies the weather half.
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
  if (
    input.fuelTankL === undefined &&
    input.winterExposureEligible !== true
  ) {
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

/* ---------------- combine grain tank unload --------------------- */

/** One onboard grain lot split into the bin-transfer share and the tank remainder. */
export interface GrainLotUnloadSplit {
  /** Share leaving the tank; keeps the lot id the harvest work order names. */
  readonly moved: InventoryLotState;
  /** Onboard share left in the tank, or null when the whole lot moved. */
  readonly remainder: InventoryLotState | null;
}

/**
 * Splits one onboard grain lot so exactly `moveBu` leaves the combine tank.
 * Purpose: a partial `unload_grain` must bind only the bushels it removes from
 * the tank; transferring a whole lot on a partial request duplicates grain
 * between the bin and the tank counter. Owner: machinery grain-tank unload.
 * Sync: the moved share keeps the lot id (the work order names it), the
 * remainder gets a unique sibling id stamped with the root lot id, quality
 * fields are copied intact, and moved + remainder value equals the input.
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
 * run. Owner: machinery age authority. Sync: the day ordinal is the shared
 * `dayOrdinal` helper; a future-dated stamp is clamped to zero years.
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
  return Math.max(
    0,
    Math.floor(
      (dayOrdinal(asOf.yearIndex, asOf.day) -
        dayOrdinal(acquisitionYearIndex, acquisitionDay)) /
        365,
    ),
  );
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
  readonly acquisitionYearIndex?: number;
  readonly acquisitionDay?: number;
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
  const ageYears = machineAgeYearsAt(input, { yearIndex, day });
  const ageFactor = Math.max(
    AUCTION_MIN_AGE_FACTOR,
    1 - ageYears * AUCTION_AGE_DEPRECIATION_PER_YEAR,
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
  return Math.round(((bounded / 100) * FUEL_QUALITY_UPLIFT_MAX) * 10_000) / 10_000;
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
  if (!Number.isFinite(structureCondition)) return 0;
  const bounded = Math.max(0, Math.min(100, structureCondition));
  return (
    Math.round(
      ((100 - bounded) / 100) * FUEL_TANK_LEAK_MAX_L_PER_TICK * 100,
    ) / 100
  );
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
    throw new RangeError('spill onset tick must be a non-negative safe integer');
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
  return { ...machine, spill: { ...machine.spill, contained: true, cleaned: true } };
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
export function machineFireLossPct(severity: 'low' | 'medium' | 'high'): number {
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
 * Pre-work/repair quote with weight, option and factory lines surfaced.
 * Purpose: pre-work fuel quotes and repair quotes must show the configured
 * weight uplift and the fitted factory-option price instead of burying them.
 * Owner: machinery. Sync: the total prices from the stable full-condition
 * basis (options already capitalized there), so the option line is
 * informational and never double-counted.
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
  const weightUpliftPct = machineWeightFuelUpliftPct({
    ...(machine.configure?.implementWeightKg !== undefined
      ? { implementWeightKg: machine.configure.implementWeightKg }
      : {}),
    ...(machine.configure?.ballastKg !== undefined
      ? { ballastKg: machine.configure.ballastKg }
      : {}),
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
export function quotedBurnWithWeightL(
  baseBurnL: number,
  machine: Pick<MachineState, 'configure'>,
): number {
  if (!Number.isFinite(baseBurnL) || baseBurnL < 0) {
    throw new RangeError('base burn must be finite and non-negative');
  }
  const uplift = machineWeightFuelUpliftPct({
    ...(machine.configure?.implementWeightKg !== undefined
      ? { implementWeightKg: machine.configure.implementWeightKg }
      : {}),
    ...(machine.configure?.ballastKg !== undefined
      ? { ballastKg: machine.configure.ballastKg }
      : {}),
  });
  return Math.round(baseBurnL * (1 + uplift) * 100) / 100;
}
