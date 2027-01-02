/** Calculates daily and phase-specific work capacity from crews, machines, and daylight. */
import { daylightHoursForRunDay } from '../../core/calendar.ts';
import {
  assetForRule,
  automationLabourHoursForState,
} from '../automation-assets.ts';
import { type Phase, phaseWindow, type SimClock } from '../clock.ts';
import { ORG_OWNER_ID } from '../delegation.ts';
import {
  FLOWER_CUT_CREW_SIZE,
  FLOWER_CUT_HOURS_PER_ACRE,
  HOURS_PER_ORDER_PHASE_TICK,
  OWNER_OPERATOR_BANDS,
  workerAvailable,
} from '../labor.ts';
import { onboardingHoursFactorForWorker } from '../labour-ramp.ts';
import {
  machineDelivered,
  machineGrounded,
  machineLaidUpForYear,
  parlorMilkingHours,
} from '../machinery.ts';
import type { MachineState } from '../state/land-state.ts';
import type { FarmState } from '../state/types.ts';
import {
  choreHoursByOperatorForState,
  onboardingPhaseForDay,
  VAGUE_HOURS_MULTIPLIER,
} from '../task-assignments.ts';
import { overheadReserveHours } from '../upkeep.ts';
import {
  type OwnerWellbeingState,
  SUSTAINABLE_DAILY_HOURS,
  slipRate,
} from '../wellbeing-system.ts';
import { nightLightsForState } from '../work-windows.ts';
import {
  crewHoursAfterReserve,
  dutyHoursReservedForState,
} from '../workforce.ts';
import type { MachineCapabilityVerdict } from './machine-capability.ts';
import {
  boundMachineIds,
  boundOperatorIds,
  isResourceHoldingStatus,
  orderHoldsOperator,
  type WorkOrderState,
} from './work-orders.ts';

// @lat: [[scheduler#Work scheduling#Capacity]]
/**
 * Capacity inputs. Bushels→loads conversion lives only in
 * `truckLoadsForBushels`; the scheduler counts bound orders against the truck fleet.
 */
export interface CapacityResources {
  /**
   * Crew headcount, derived by `capacityResourcesForState` from payroll
   * (`1 + employed`). Callers that build resources without state omit it and
   * the phase math falls back to the one-person owner floor. `DEFAULT_CAPACITY_RESOURCES`
   * therefore carries no crew value: the state-derived rule is the only authority.
   */
  readonly crew?: number;
  /**
   * Hands that can actually be bound now (owner plus hired hands passing
   * `workerAvailable`). `crew` stays the hours-basis count; a thin-crew
   * planner reads this to avoid over-booking injured, ill or on-leave hands.
   */
  readonly bindableCrew?: number;
  readonly machines: number;
  /**
   * Serviceable self-propelled/combine power units (catalog `mount !== 'tractor'`).
   * `machines` counts every serviceable fleet row including pulled implements and
   * headers, so this is the tighter machine-supply ceiling for dispatch reporting.
   * Absent when no catalog is supplied.
   */
  readonly powerUnitSlots?: number;
  readonly trucks: number;
  readonly nightLights?: boolean;
  /**
   * State-derived multiplier on hired-hand crew hours: 1 when everyone is
   * ramped, below 1 while a new hand is slower. Owner: scheduler/capacity;
   * Sync: reciprocal of the shared onboarding hours factor in labour-ramp,
   * never a caller-supplied economics value; defaults to 1 for callers with
   * no derived crew state.
   */
  readonly effectiveCrewHoursFactor?: number;
  /**
   * State-derived fatigue multiplier on owner crew hours: 1 when rested,
   * floored so fatigue can halve hands but never mint them.
   */
  readonly fatigueMultiplier?: number;
  /** Bounded slip-risk readout for the phase (0..0.25), informational. */
  readonly slipRisk?: number;
  /** Bounded sleep-debt readout (0..100) behind the fatigue multiplier. */
  readonly sleepDebt?: number;
  /**
   * Daily overhead reserve hours held back before scheduling. When undefined
   * the published upkeep reserve is computed from the farm and clamped to a
   * positive minimum; it is never zero by default. Set explicitly to 0 only
   * to run the unreserved hero schedule on purpose.
   */
  readonly overheadReserveHours?: number;
}

// @lat: [[scheduler#Work scheduling#Crew capacity caveat]]
/**
 * Shared default capacity resources constant used across capacity calculations.
 * Crew is intentionally omitted: `capacityResourcesForState` is the single
 * authority for headcount (`1 + employed`), so a constant crew value would be
 * dead documentation and could only hide phantom slots.
 */
export const DEFAULT_CAPACITY_RESOURCES: CapacityResources = {
  machines: 1,
  trucks: 1,
};

/**
 * Published bounds for the fatigue-derived capacity multiplier. Fatigue can
 * halve owner hands at most; a rested owner is exactly 1, never above.
 */
export const FATIGUE_CAPACITY_MULTIPLIER_MIN = 0.5;
export const FATIGUE_CAPACITY_MULTIPLIER_MAX = 1;

/** Published cap for the capacity-seam slip-risk readout (matches wellbeing). */
export const CAPACITY_SLIP_RISK_CAP = 0.25;

/** Published cap for the sleep-debt readout (matches wellbeing's 0-100 band). */
export const CAPACITY_SLEEP_DEBT_CAP = 100;

/**
 * State-derived multiplier on owner crew hours from fatigue and sleep debt.
 * Purpose: threads the owner-overload seam into capacity with a published
 * bound instead of leaving a hero schedule at full slots. Owner:
 * scheduler/capacity; Sync: 1 for absent/rested state, floored at 0.5.
 */
export function fatigueCapacityMultiplier(
  wellbeing:
    | Pick<OwnerWellbeingState, 'fatigue' | 'sleepDebt' | 'stress'>
    | undefined,
): number {
  if (wellbeing === undefined) return FATIGUE_CAPACITY_MULTIPLIER_MAX;
  const load =
    wellbeing.fatigue +
    (wellbeing.sleepDebt ?? 0) * 0.5 +
    wellbeing.stress * 0.25;
  if (!Number.isFinite(load) || load <= 0)
    return FATIGUE_CAPACITY_MULTIPLIER_MAX;
  return Math.max(
    FATIGUE_CAPACITY_MULTIPLIER_MIN,
    Math.min(FATIGUE_CAPACITY_MULTIPLIER_MAX, 1 - load / 200),
  );
}

/**
 * Bounded slip-risk readout for the capacity seam. Pure; matches the
 * published `slipRate` cap so dispatch and reporting cannot disagree.
 */
export function capacitySlipRisk(
  wellbeing: Pick<OwnerWellbeingState, 'fatigue' | 'stress'> | undefined,
): number {
  if (wellbeing === undefined) return 0;
  return Math.max(
    0,
    Math.min(
      CAPACITY_SLIP_RISK_CAP,
      slipRate(wellbeing.fatigue, wellbeing.stress),
    ),
  );
}

/**
 * Grounded units excluded from the capacity fleet. Purpose: a broken unit
 * must drop a real slot without a phantom backfill from the floor. Owner:
 * scheduler/capacity; Sync: reads `machineGrounded` first, before
 * `DEFAULT_CAPACITY_RESOURCES` is consulted as a no-fleet fallback.
 */
export function groundedMachineCountForState(
  state: FarmState,
  machines: readonly MachineState[] = state.machinery.machines,
): number {
  return machines.filter((machine) => machineGrounded(machine)).length;
}

/**
 * Owner/crew hand-weeding labour rate. Purpose: a no-spray, no-machinery weed
 * pass is a real labour-only option instead of an unmodeled convenience.
 * Owner: scheduler capacity; Sync: `start_work_order operation=weed tool=hand`
 * sets `areaRateAcH` from this published rate and the scheduler charges the
 * operator's actual hours.
 */
export const HAND_WEED_HOURS_PER_ACRE = 2;

export function handWeedHoursForAcres(acres: number): number {
  if (!Number.isFinite(acres) || acres <= 0) return 0;
  return Math.round(acres * HAND_WEED_HOURS_PER_ACRE * 100) / 100;
}

/**
 * Published hand-harvest labour per acre. Purpose: a crop whose harvest is a
 * hand-picking job must bind crew, hours and cash instead of settling free
 * through the generic machine work order. Owner: scheduler capacity;
 * Sync: provisional (estimate/low) pending a calibrated labour register.
 */
export interface HandHarvestLabourRequirement {
  readonly cropId: string;
  readonly crewSize: number;
  readonly hoursPerAcre: number;
  readonly costCentsPerAcre: number;
  readonly basis: string;
}

/** Provisional hand-picking requirements; machine-harvested crops are absent. */
export const HAND_HARVEST_LABOUR: Readonly<
  Record<string, HandHarvestLabourRequirement>
> = {
  pumpkin: {
    cropId: 'pumpkin',
    crewSize: 3,
    hoursPerAcre: 8,
    costCentsPerAcre: 12_000,
    basis: 'provisional hand-picking estimate (estimate/low)',
  },
  // Provisional hand-cut bunch labour (estimate/low). Purpose: a repeat-cut
  // flower harvest must bind crew, hours and cash instead of settling as a free
  // machine pass. Owner: scheduler capacity; Sync: staged per-cut hours and
  // crew match the flower cutting windows in the crop catalog.
  cut_flowers: {
    cropId: 'cut_flowers',
    crewSize: FLOWER_CUT_CREW_SIZE['cut_flowers'] ?? 4,
    hoursPerAcre: FLOWER_CUT_HOURS_PER_ACRE['cut_flowers'] ?? 12,
    costCentsPerAcre: 48_000,
    basis: 'provisional hand-cut bunch estimate (estimate/low)',
  },
  sunflower_flowers: {
    cropId: 'sunflower_flowers',
    crewSize: FLOWER_CUT_CREW_SIZE['sunflower_flowers'] ?? 3,
    hoursPerAcre: FLOWER_CUT_HOURS_PER_ACRE['sunflower_flowers'] ?? 8,
    costCentsPerAcre: 32_000,
    basis: 'provisional hand-cut bunch estimate (estimate/low)',
  },
};

/**
 * Resolves a crop's hand-harvest requirement, or null when the crop has no
 * published hand-labour seam. `acres` is informational for the readout; the
 * per-acre rates stay state-derived and are never taken from a caller's price.
 */
export function handHarvestLabourRequirementForCrop(
  cropId: string,
  acres = 1,
): HandHarvestLabourRequirement | null {
  const requirement = HAND_HARVEST_LABOUR[cropId];
  if (requirement === undefined) return null;
  if (!Number.isFinite(acres) || acres <= 0) return null;
  return requirement;
}

/**
 * Equipment ids that occupy the published truck fleet. The catalogue marks
 * these with `kind: 'truck'`; state stores only `equipmentId`, so the stable
 * id prefix is the single source shared by reporting and dispatch.
 */
export const TRUCK_EQUIPMENT_ID_PREFIX = 'grain_truck';

/** True when a machine is one of the serviceable truck fleet. */
export function isTruckMachine(
  machine: MachineState,
  yearIndex: number,
  day: number,
): boolean {
  return (
    (machine.equipmentId?.startsWith(TRUCK_EQUIPMENT_ID_PREFIX) ?? false) &&
    machine.condition > 0 &&
    !machine.outOfService &&
    !machineGrounded(machine) &&
    machineDelivered(machine, yearIndex, day)
  );
}

/**
 * Operations that occupy a truck from the grain-truck fleet: one list for slot
 * accounting and double-booking refusal. Road-haul compliance stays a narrower predicate.
 */
export const TRUCK_OPERATIONS = [
  'haul',
  'transport_machine',
  'unload_grain',
] as const;

/** True when the operation occupies a truck slot. */
export function isTruckOperation(operation: string): boolean {
  return (TRUCK_OPERATIONS as readonly string[]).includes(operation);
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
/**
 * Refusal code when a caller binds a truck that already hauls another order.
 * Purpose: binding refusal (not single-binding) is the chosen capacity rule:
 * an explicit second bind fails closed with a named recovery instead of
 * silently sharing the truck. Scheduler auto-dispatch never double-binds
 * because it skips already-used machines; this is the tool-call half.
 */
export const TRUCK_DOUBLE_BOOKING_CODE = 'TRUCK_ALREADY_BOUND' as const;

/**
 * Binding-refusal check for an explicit truck bind. Returns the refusal
 * when `machineId` is already bound to a different live truck order (haul,
 * transport or unload); null when the bind is legal (same order re-bind, idle
 * truck, or non-truck work). Binding refusal wins over queueing: the caller
 * must unbind or wait for the first truck order to complete.
 */
export function truckDoubleBookingRefusal(
  orders: readonly {
    readonly id: string;
    readonly operation: string;
    readonly status: string;
    readonly machineId: string | null;
  }[],
  orderId: string,
  machineId: string,
): {
  readonly code: typeof TRUCK_DOUBLE_BOOKING_CODE;
  readonly boundOrderId: string;
  readonly enablingTool: 'get_action_capacity';
} | null {
  for (const order of orders) {
    if (order.id === orderId) continue;
    if (order.machineId !== machineId) continue;
    if (!isTruckOperation(order.operation)) continue;
    if (!isResourceHoldingStatus(order.status)) {
      continue;
    }
    return {
      code: TRUCK_DOUBLE_BOOKING_CODE,
      boundOrderId: order.id,
      enablingTool: 'get_action_capacity',
    };
  }
  return null;
}

/** Minimal catalog view needed to tell a field machine from a yard specialist. */
export interface CapacityMachineCatalog {
  readonly machines: readonly {
    readonly id: string;
    readonly capabilities: readonly string[];
    /** Catalog mount type; `self_propelled` marks a power unit, `tractor`/`combine` a pulled/attached implement. */
    readonly mount?: string;
    /** Published engine power for a self-propelled power unit (null for implements). */
    readonly power_hp?: number | null;
  }[];
}

/**
 * True for a catalog machine whose only operation is yard construction (for
 * example the TMR wagon). Purpose: such an implement must not add a generic
 * field-work slot simply by being bought. Owner: engine/scheduler/capacity;
 * Sync: derived from the catalog row's capabilities, never a caller label; a
 * missing catalog row stays neutral for legacy direct callers.
 */
export function isYardOnlyMachine(
  machine: MachineState,
  catalog: CapacityMachineCatalog,
): boolean {
  const row = catalog.machines.find(
    (entry) => entry.id === machine.equipmentId,
  );
  return (
    row !== undefined &&
    row.capabilities.length === 1 &&
    row.capabilities[0] === 'construct'
  );
}

/**
 * True for a catalogue machine that supplies motive power rather than being a
 * pulled implement or header. Purpose: a bought subsoiler must not inflate the
 * machine-supply ceiling the way a second tractor does. Owner:
 * engine/scheduler/capacity; Sync: derived from the catalog row's `mount` /
 * `power_hp`, never a caller label; a missing catalog row stays neutral (counted).
 */
export function isPowerUnitMachine(
  machine: MachineState,
  catalog: CapacityMachineCatalog,
): boolean {
  const row = catalog.machines.find(
    (entry) => entry.id === machine.equipmentId,
  );
  if (row === undefined) return true;
  return (
    row.mount === 'self_propelled' ||
    (typeof row.power_hp === 'number' && row.power_hp > 0)
  );
}

/**
 * Whether the farm has working lights for night field work, read from the installed
 * `lighting` security control; a control worn to zero condition gives no light.
 * The implementation lives in `work-windows.ts` so the night-chore gate and
 * the capacity readout share one authority.
 */
export { nightLightsForState };

// @lat: [[scheduler#Work scheduling#Economy, information and capacity]]
/**
 * Derives live field capacity from farm state: crew from headcount, machines and
 * trucks from the serviceable fleet, night lights from installed state.
 */
export function capacityResourcesForState(
  state: FarmState,
  base: CapacityResources = DEFAULT_CAPACITY_RESOURCES,
  catalog?: CapacityMachineCatalog,
): CapacityResources {
  const hired = (state.labour?.workers ?? []).filter(
    (worker) => worker.employed,
  );
  const employed = hired.length;
  const onboardingPhase = onboardingPhaseForDay(state.clock.day);
  const effectiveWorkerCrew = hired.reduce(
    (total, worker) =>
      total +
      1 / onboardingHoursFactorForWorker(worker, onboardingPhase, state.clock),
    0,
  );
  const todayAudits = (state.instructionAudits ?? []).filter(
    (audit) =>
      audit.issuedYearIndex === state.clock.yearIndex &&
      audit.issuedDay === state.clock.day,
  );
  const vagueShare =
    todayAudits.length === 0
      ? 0
      : todayAudits.filter((audit) => audit.vagueFlag === true).length /
        todayAudits.length;
  const clarityFactor = 1 / (1 + vagueShare * (VAGUE_HOURS_MULTIPLIER - 1));
  const effectiveCrewHoursFactor =
    (employed === 0 ? 1 : effectiveWorkerCrew / employed) * clarityFactor;
  const serviceable = state.machinery.machines.filter(
    (machine) =>
      (catalog === undefined || !isYardOnlyMachine(machine, catalog)) &&
      machine.condition > 0 &&
      !machine.outOfService &&
      machine.onLoanTo === undefined &&
      !machineLaidUpForYear(machine, state.clock.yearIndex) &&
      machineDelivered(machine, state.clock.yearIndex, state.clock.day),
  );
  const grounded = groundedMachineCountForState(state, serviceable);
  const powerUnits =
    catalog === undefined
      ? undefined
      : serviceable.filter((machine) => isPowerUnitMachine(machine, catalog));
  const serviceableTrucks = serviceable.filter((machine) =>
    isTruckMachine(machine, state.clock.yearIndex, state.clock.day),
  ).length;
  const wellbeing = state.extendedSystems?.wellbeing;
  return {
    ...base,
    // Crew is derived from the people actually on payroll. No constant or
    // caller value can mint a phantom slot; `1 + employed` is the only rule.
    crew: 1 + employed,
    // Bindable crew excludes hands dispatch would refuse (injury, illness,
    // leave, fatigue, over-cap); the owner is counted separately.
    bindableCrew:
      1 +
      hired.filter((worker) => workerAvailable(worker, worker.shiftHours))
        .length,
    effectiveCrewHoursFactor,
    // Machine slots follow the serviceable fleet only. A zero-machine farm
    // holds zero machine slots: `base.machines` is never a phantom-slot floor.
    machines: Math.max(0, serviceable.length - grounded),
    // The tighter power-unit ceiling excludes pulled implements and headers.
    ...(powerUnits === undefined
      ? {}
      : {
          powerUnitSlots: Math.max(
            0,
            powerUnits.length - groundedMachineCountForState(state, powerUnits),
          ),
        }),
    // Truck slots follow the serviceable truck fleet only. A phantom-slot
    // floor would keep the gate inert when the owned truck is out of service;
    // `base.trucks` is a fallback for callers with no state, never a floor.
    trucks: serviceableTrucks,
    // Night work needs lights, and lights are an installed asset.
    nightLights: nightLightsForState(state),
    fatigueMultiplier: fatigueCapacityMultiplier(wellbeing),
    slipRisk: capacitySlipRisk(wellbeing),
    sleepDebt: Math.max(
      0,
      Math.min(CAPACITY_SLEEP_DEBT_CAP, wellbeing?.sleepDebt ?? 0),
    ),
  };
}

/**
 * Crew hours the parlor needs today, derived only from persisted herd head,
 * cadence and a serviceable parlor or robotic milker. No caller argument can
 * change this reserve; a herd with no working milking machine needs no hours.
 */
export function parlorHoursForState(state: FarmState): number {
  let hours = 0;
  for (const herd of state.livestock) {
    if (herd.speciesId !== 'dairy_cow') continue;
    const parlor = state.machinery.machines.find(
      (machine) =>
        machine.equipmentId === 'milking_parlor' &&
        machine.condition > 0 &&
        !machine.outOfService &&
        !machineGrounded(machine) &&
        !machineLaidUpForYear(machine, state.clock.yearIndex) &&
        machineDelivered(machine, state.clock.yearIndex, state.clock.day),
    );
    if (
      parlor === undefined &&
      assetForRule(state, 'set_milking', herd.id) === undefined
    ) {
      continue;
    }
    hours += parlorMilkingHours(herd.head, herd.milkingsPerDay ?? 2);
  }
  return Math.round(hours * 100) / 100;
}

/** Structured phase capacity exchanged between capacity callers. */
export interface PhaseCapacity {
  readonly phase: Phase;
  readonly windowHours: number;
  readonly daylightHours: number;
  readonly fieldHours: number;
  /**
   * Field hours worked outside the standard day. Night field work (only
   * possible with lights) is overtime by definition; interactive phases
   * report zero here and their overtime is tracked per operator instead.
   */
  readonly overtimeHours: number;
  readonly crewHours: number;
  readonly machineHours: number;
  readonly truckHours: number;
}

/** Computes phase capacity from clock, daylight, and available resources. */
export function phaseCapacity(
  clock: SimClock,
  resources: CapacityResources,
): PhaseCapacity {
  const crew = resources.crew ?? 1;
  if (
    !Number.isSafeInteger(crew) ||
    !Number.isSafeInteger(resources.machines) ||
    !Number.isSafeInteger(resources.trucks) ||
    crew < 0 ||
    resources.machines < 0 ||
    resources.trucks < 0
  ) {
    throw new RangeError('capacity resources must be non-negative integers');
  }
  const fatigue = resources.fatigueMultiplier ?? 1;
  if (
    !Number.isFinite(fatigue) ||
    fatigue < FATIGUE_CAPACITY_MULTIPLIER_MIN ||
    fatigue > FATIGUE_CAPACITY_MULTIPLIER_MAX
  ) {
    throw new RangeError('fatigue capacity multiplier must be within [0.5, 1]');
  }
  const workerFactor = resources.effectiveCrewHoursFactor ?? 1;
  if (!Number.isFinite(workerFactor) || workerFactor < 0 || workerFactor > 1) {
    throw new RangeError('effective crew hours factor must be within [0, 1]');
  }
  const window = phaseWindow(clock.phase);
  const windowHours = (window.endHour - window.startHour + 24) % 24;
  const daylightHours = daylightHoursForRunDay(clock.day);
  const fieldHours = window.interactive
    ? overlapWithDaylight(window.startHour, window.endHour, daylightHours)
    : resources.nightLights === true
      ? windowHours
      : 0;
  return {
    phase: clock.phase,
    windowHours,
    daylightHours,
    fieldHours,
    overtimeHours: window.interactive ? 0 : fieldHours,
    crewHours:
      windowHours * ((crew === 0 ? 0 : crew - 1) * workerFactor + fatigue),
    machineHours: windowHours * resources.machines,
    truckHours: windowHours * resources.trucks,
  };
}

/** Minimum daily overhead reserve: the schedule never assumes zero upkeep. */
export const MIN_OVERHEAD_RESERVE_HOURS_PER_DAY = 0.5;

/**
 * Published daily overhead reserve for a farm. Rises with headcount, fleet
 * and livestock, adds the hours committed to rostered standing duties, and is
 * clamped to a positive minimum so booking at 100% of nominal is never free.
 */
export function overheadReserveHoursForState(
  state: FarmState,
  phase = 'field',
): number {
  const employed = (state.labour?.workers ?? []).filter(
    (worker) => worker.employed,
  ).length;
  const workerCount = 1 + employed;
  const assetCount = state.machinery.machines.length + state.structures.length;
  const livestockHead = state.livestock.reduce(
    (total, herd) => total + (herd.head ?? 0),
    0,
  );
  const computed = overheadReserveHours({
    phase,
    workerCount,
    assetCount,
    livestockHead,
  });
  // Installed automation returns its published net labour saving to the
  // schedulable budget: hours saved minus the still-required hands-on hours.
  // The profile table is the single authority, and the floor keeps a reserve
  // positive even on a fully automated farm.
  const netAutomationHours =
    automationLabourHoursForState(state).netHoursSavedPerDay;
  return Math.max(
    MIN_OVERHEAD_RESERVE_HOURS_PER_DAY,
    Math.round(
      (computed + dutyHoursReservedForState(state) - netAutomationHours) * 1000,
    ) / 1000,
  );
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Labor]]
/** Owner daily-hours readout derived from wellbeing and the catalog band, never caller input. */
export function ownerHoursForState(state: FarmState): {
  readonly ownerHoursBudget: number;
  readonly ownerHoursUsed: number;
  readonly ownerHoursCap: number;
  readonly ownerOvertimeMultiplier: number;
  readonly ownerOvertimeHours: number;
} {
  const used = Math.max(
    0,
    Math.min(24, state.extendedSystems?.wellbeing?.workedHoursToday ?? 0),
  );
  return {
    ownerHoursBudget: SUSTAINABLE_DAILY_HOURS,
    ownerHoursUsed: used,
    ownerHoursCap: OWNER_OPERATOR_BANDS.maxHoursPerDay,
    ownerOvertimeMultiplier: OWNER_OPERATOR_BANDS.overtimeMultiplier,
    ownerOvertimeHours: Math.max(0, used - OWNER_OPERATOR_BANDS.maxHoursPerDay),
  };
}

/** Projects owner hours after binding one more active order, state-derived. */
export function ownerHoursAfterBinding(state: FarmState): number {
  // Weather and zone-blocked pauses release the operator, so they must not be
  // projected as owner hours just because the owner id is still stamped on
  // the order. One binding authority decides.
  const ownerOrders = state.workOrders.filter(
    (order) => orderHoldsOperator(order) && order.operatorId === ORG_OWNER_ID,
  ).length;
  return (
    ownerHoursForState(state).ownerHoursUsed +
    HOURS_PER_ORDER_PHASE_TICK * (ownerOrders + 1)
  );
}

/** Daily reserve apportioned to one phase window. */
export function reservePhaseShareHours(
  reserveHoursPerDay: number,
  windowHours: number,
): number {
  if (!Number.isFinite(reserveHoursPerDay) || reserveHoursPerDay < 0) {
    throw new RangeError('daily reserve must be finite and non-negative');
  }
  if (!Number.isFinite(windowHours) || windowHours < 0) {
    throw new RangeError('window hours must be finite and non-negative');
  }
  return (reserveHoursPerDay * windowHours) / 24;
}

/** Crew hours left after the overhead reserve is taken out of capacity. */
export function availableCrewHours(
  capacity: PhaseCapacity,
  reserveHoursPerDay: number,
): number {
  return Math.max(
    0,
    Math.round(
      (capacity.crewHours -
        reservePhaseShareHours(reserveHoursPerDay, capacity.windowHours)) *
        1000,
    ) / 1000,
  );
}

/**
 * Crew hours after the rostered reserve and the overhead reserve. The roster
 * claim is subtracted from hours by `crewHoursAfterReserve`, so it never
 * consumes a whole worker slot.
 */
export function crewHoursAfterReserves(
  state: FarmState,
  capacity: PhaseCapacity,
  reserveHoursPerDay: number,
): number {
  const afterRoster = availableCrewHours(
    {
      ...capacity,
      crewHours: crewHoursAfterReserve(state, capacity.crewHours),
    },
    reserveHoursPerDay,
  );
  return Math.max(
    0,
    Math.round(
      (afterRoster -
        reservePhaseShareHours(
          parlorHoursForState(state),
          capacity.windowHours,
        )) *
        1000,
    ) / 1000,
  );
}

/** Crew hours and schedulable slots after both reserves are applied. */
export interface CrewAfterReserves {
  readonly crewHours: number;
  readonly slots: number;
}

/**
 * Free crew/machine slots after existing bindings and the reserve: the one
 * dispatch-slot formula shared by binding and the capacity truth view.
 */
export function availableSlotsFor(
  resources: CapacityResources,
  usedMachines: number,
  usedOperators: number,
  crewSlots = resources.crew ?? 1,
): number {
  return Math.max(
    0,
    Math.min(resources.machines - usedMachines, crewSlots - usedOperators),
  );
}

/** One order competing for a shared crew slot, tagged with its squad. */
export interface SquadSlotClaim {
  /** Real foreman/squad id the competing operator belongs to. */
  readonly squadId: string;
  /** Higher priorities win when two squads are equally starved. */
  readonly priority: number;
  /** Tick the squad last worked, or null when it has never had a slot. */
  readonly lastRunTick: number | null;
  /** Deterministic tie-break inside a squad (usually the order id). */
  readonly tieBreak: string;
}

/** Priority first, then least-recently-run, then the stable tie-break. */
function compareSquadSlotClaims(
  left: SquadSlotClaim,
  right: SquadSlotClaim,
): number {
  if (left.priority !== right.priority) return right.priority - left.priority;
  const leftRun = left.lastRunTick ?? Number.NEGATIVE_INFINITY;
  const rightRun = right.lastRunTick ?? Number.NEGATIVE_INFINITY;
  if (leftRun !== rightRun) return leftRun - rightRun;
  return left.tieBreak < right.tieBreak
    ? -1
    : left.tieBreak > right.tieBreak
      ? 1
      : 0;
}

/**
 * Orders crew-slot claims so every squad gets a floor (least-recently-run first)
 * before any squad gets a second slot; past the floor, strict priority applies.
 */
export function orderSquadSlotClaims<T extends SquadSlotClaim>(
  claims: readonly T[],
  slots: number,
): T[] {
  if (!Number.isSafeInteger(slots) || slots < 0) {
    throw new RangeError('squad slots must be a non-negative integer');
  }
  const byPriority = [...claims].sort(compareSquadSlotClaims);
  if (claims.length <= 1 || slots === 0) return byPriority;
  const bySquad = new Map<string, T[]>();
  for (const claim of byPriority) {
    const queue = bySquad.get(claim.squadId);
    if (queue === undefined) bySquad.set(claim.squadId, [claim]);
    else queue.push(claim);
  }
  const squadIds = [...bySquad.keys()].sort((left, right) => {
    const a = bySquad.get(left)?.[0];
    const b = bySquad.get(right)?.[0];
    if (a === undefined || b === undefined) return 0;
    // Starvation first across squads, priority only to break a tie: this is
    // what rotates the scarce floor instead of pinning it to one squad.
    const aRun = a.lastRunTick ?? Number.NEGATIVE_INFINITY;
    const bRun = b.lastRunTick ?? Number.NEGATIVE_INFINITY;
    if (aRun !== bRun) return aRun - bRun;
    if (a.priority !== b.priority) return b.priority - a.priority;
    return left < right ? -1 : left > right ? 1 : 0;
  });
  const result: T[] = [];
  const cursors = new Map(squadIds.map((id) => [id, 0]));
  let remaining = Math.min(slots, claims.length);
  while (remaining > 0) {
    let dealt = false;
    for (const squadId of squadIds) {
      if (remaining === 0) break;
      const queue = bySquad.get(squadId) ?? [];
      const cursor = cursors.get(squadId) ?? 0;
      const claim = queue[cursor];
      if (claim === undefined) continue;
      result.push(claim);
      cursors.set(squadId, cursor + 1);
      remaining -= 1;
      dealt = true;
    }
    if (!dealt) break;
  }
  const taken = new Set<T>(result);
  result.push(...byPriority.filter((claim) => !taken.has(claim)));
  return result;
}

/**
 * Derives schedulable slots from the hours left after reserve claims. A held
 * reserve reduces crew hours, not the headcount: a one-hand farm still gets
 * its single binding as long as productive hours remain.
 */
export function crewSlotsAfterReserves(
  state: FarmState,
  capacity: PhaseCapacity,
  effectiveCrew: number,
  reserveHoursPerDay: number,
): CrewAfterReserves {
  const crewHours = crewHoursAfterReserves(state, capacity, reserveHoursPerDay);
  return { crewHours, slots: crewHours > 0 ? effectiveCrew : 0 };
}

/** Default productive hours in a crew shift used by the slot helper. */
const SCHEDULABLE_CREW_SHIFT_HOURS = 8;

/**
 * Crew slots schedulable under the overhead reserve alone. This is a pure
 * convenience wrapper over the same `availableCrewHours` budget dispatch
 * uses: a daily reserve that consumes every crew-hour of an eight-hour shift
 * leaves zero slots, while a modest reserve leaves the full crew schedulable.
 * Callers with state should use `crewSlotsAfterReserves`.
 */
export function schedulableCrewSlots(
  effectiveCrew: number,
  reserveHoursPerDay: number,
): number {
  if (!Number.isSafeInteger(effectiveCrew) || effectiveCrew < 0) {
    throw new RangeError('effective crew must be a non-negative integer');
  }
  if (!Number.isFinite(reserveHoursPerDay) || reserveHoursPerDay < 0) {
    throw new RangeError('daily reserve must be finite and non-negative');
  }
  if (effectiveCrew === 0) return 0;
  const windowHours = SCHEDULABLE_CREW_SHIFT_HOURS;
  const capacity: PhaseCapacity = {
    phase: 'morning',
    windowHours,
    daylightHours: windowHours,
    fieldHours: windowHours,
    overtimeHours: 0,
    crewHours: effectiveCrew * windowHours,
    machineHours: 0,
    truckHours: 0,
  };
  return availableCrewHours(capacity, reserveHoursPerDay) > 0
    ? effectiveCrew
    : 0;
}

/** Legacy environment fallback for runs without a chore-reserve run config. */
export const CHORE_RESERVE_OPT_IN_KEY = 'FARMBENCH_CHORE_RESERVE';

/** Chore hours stamped for the state's current day, derived from persisted worker seams. */
export function choreReserveHours(state: FarmState): number {
  let total = 0;
  for (const hours of choreHoursByOperatorForState(state).values()) {
    total += hours;
  }
  return Number.isFinite(total)
    ? Math.max(0, Math.round(total * 1000) / 1000)
    : 0;
}

/** Resources with chore hours held back from the schedulable crew-hour budget. */
export function capacityWithChoreReserve(
  resources: CapacityResources,
  state: FarmState,
  catalog?: CapacityMachineCatalog,
): CapacityResources {
  const choreHours = capacityTruthView(state, catalog).choreReserveHours;
  if (choreHours <= 0) return { ...resources };
  const base =
    resources.overheadReserveHours ?? overheadReserveHoursForState(state);
  return {
    ...resources,
    overheadReserveHours: Math.max(0, base) + choreHours,
  };
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Worker skill, authority, and standing rosters#Scheduler capacity and state invariants]]
/** Resolves the daily reserve: explicit override or the published farm figure. */
export function resolveOverheadReserveHours(
  state: FarmState,
  resources: CapacityResources,
): number {
  if (
    resources.overheadReserveHours !== undefined &&
    (!Number.isFinite(resources.overheadReserveHours) ||
      resources.overheadReserveHours < 0)
  ) {
    throw new RangeError('overhead reserve override must be non-negative');
  }
  if (resources.overheadReserveHours !== undefined) {
    return resources.overheadReserveHours;
  }
  const choreEnabled =
    state.runConfig?.choreReserveEnabled ??
    process.env[CHORE_RESERVE_OPT_IN_KEY] === '1';
  const choreHours = choreEnabled ? choreReserveHours(state) : 0;
  return overheadReserveHoursForState(state) + Math.max(0, choreHours);
}

/** The engine factor that currently limits one work order. */
export type GoverningConstraintKind =
  | 'implement'
  | 'tractor'
  | 'crop-scope'
  | 'fuel-buffer'
  | 'crew'
  | 'machine';

/**
 * One engine-resolved governing constraint for a work order, explaining why a job is
 * paced or held; every value comes from the resolution dispatch runs.
 */
export interface GoverningConstraint {
  readonly kind: GoverningConstraintKind;
  /**
   * The binding engine value: acres/hour for implement pace, offered hp for a
   * tractor shortfall, a crop id, tank litres at the reserve, or free slots.
   */
  readonly limitingValue: number | string;
  /** Plain-language engine explanation, derived from the verdict or slots. */
  readonly detail: string;
}

/** Optional already-resolved inputs for the governing-constraint readout. */
export interface GoverningConstraintOptions {
  /** Crew slots dispatch may book (defaults to `resources.crew`). */
  readonly crewSlots?: number;
  /** Machine units already held by live orders (defaults to state bindings). */
  readonly usedMachines?: number;
  /** Operators already held by live orders (defaults to state bindings). */
  readonly usedOperators?: number;
}

/** Maps a failing machine-capability verdict onto its governing kind. */
function capabilityConstraint(
  order: WorkOrderState,
  verdict: MachineCapabilityVerdict,
): GoverningConstraint {
  const data = verdict.data;
  switch (verdict.code) {
    case 'CROP_SCOPE_MISMATCH':
      return {
        kind: 'crop-scope',
        limitingValue: data.cropId ?? 'unknown-crop',
        detail:
          data.reason ??
          `${order.operation} implement does not cover ${data.cropId ?? 'the crop'}`,
      };
    case 'FUEL_EMPTY':
      return {
        kind: 'fuel-buffer',
        limitingValue: data.fuelTankL ?? 0,
        detail:
          `onboard tank holds ${data.fuelTankL ?? 0} L, at or below the ` +
          `${data.reserveL ?? 0} L reserve; refuel before dispatch`,
      };
    case 'FUEL_REQUIRED':
      return {
        kind: 'fuel-buffer',
        limitingValue: 0,
        detail: `${order.operation} needs an onboard fuel tank; refuel before dispatch`,
      };
    case 'COLD_START_REFUSED':
      return {
        kind: 'fuel-buffer',
        limitingValue: data.temperatureC ?? 0,
        detail: data.reason ?? 'summer diesel cannot start a cold machine',
      };
    case 'IMPLEMENT_INCOMPATIBLE': {
      // The verdict publishes no numeric hp field, so the offered hp comes
      // from the engine's own reason string, never from a caller label.
      const offeredHp = /offers (\d+(?:\.\d+)?) hp/.exec(data.reason ?? '');
      if (offeredHp !== null) {
        return {
          kind: 'tractor',
          limitingValue: Number(offeredHp[1]),
          detail: data.reason ?? 'power unit cannot pull the implement',
        };
      }
      return {
        kind: 'implement',
        limitingValue:
          data.attachmentId ?? data.machineId ?? order.machineId ?? 'unbound',
        detail:
          data.reason ??
          `configured implement cannot perform ${order.operation}`,
      };
    }
    default:
      return {
        kind: 'machine',
        limitingValue: data.machineId ?? order.machineId ?? 'unassigned',
        detail: data.reason ?? verdict.code,
      };
  }
}

/** Explains the machine/crew slot bound with the same formula dispatch uses. */
function slotConstraint(
  resources: CapacityResources,
  usedMachines: number,
  usedOperators: number,
  crewSlots: number,
): GoverningConstraint {
  const machineSlots = resources.machines - usedMachines;
  const crewLeft = crewSlots - usedOperators;
  const dispatchable = availableSlotsFor(
    resources,
    usedMachines,
    usedOperators,
    crewSlots,
  );
  return machineSlots <= crewLeft
    ? {
        kind: 'machine',
        limitingValue: machineSlots,
        detail:
          `${resources.machines} serviceable machine(s) minus ` +
          `${usedMachines} bound leaves ${dispatchable} dispatchable slot(s)`,
      }
    : {
        kind: 'crew',
        limitingValue: crewLeft,
        detail:
          `${crewSlots} crew slot(s) minus ${usedOperators} bound leaves ` +
          `${dispatchable} dispatchable slot(s)`,
      };
}

/**
 * Machine/crew constraint that governs the next dispatchable slot right now.
 * Purpose: publish the same binding formula dispatch books so an agent can read
 * "crew-bound" vs "machine-bound" instead of comparing counters itself. Owner:
 * engine/scheduler/capacity; Sync: delegates to the shared `slotConstraint`.
 */
export function bindingConstraintForCapacity(
  resources: CapacityResources,
  usedMachines: number,
  usedOperators: number,
  crewSlots: number = resources.crew ?? 1,
): GoverningConstraint {
  return slotConstraint(resources, usedMachines, usedOperators, crewSlots);
}

/**
 * Returns the one engine factor governing a work order right now, naming what the
 * capacity resolution already decided so an equipment card can explain it.
 */
export function governingConstraintForWorkOrder(
  state: FarmState,
  order: WorkOrderState,
  resources: CapacityResources,
  verdict: MachineCapabilityVerdict,
  options: GoverningConstraintOptions = {},
): GoverningConstraint {
  if (!verdict.ok) return capabilityConstraint(order, verdict);
  const usedMachines =
    options.usedMachines ?? boundMachineIds(state.workOrders).length;
  const usedOperators =
    options.usedOperators ?? boundOperatorIds(state.workOrders).length;
  const crewSlots = options.crewSlots ?? resources.crew ?? 1;
  const slots = availableSlotsFor(
    resources,
    usedMachines,
    usedOperators,
    crewSlots,
  );
  if (slots <= 0) {
    return slotConstraint(resources, usedMachines, usedOperators, crewSlots);
  }
  const machine =
    order.machineId === null
      ? undefined
      : state.machinery.machines.find(
          (candidate) => candidate.machineId === order.machineId,
        );
  const implementId =
    order.configuredHeaderId ??
    order.configuredAttachmentId ??
    machine?.headerId ??
    machine?.attachmentId ??
    machine?.configure?.headerId ??
    machine?.configure?.attachmentId;
  if (implementId !== undefined) {
    return {
      kind: 'implement',
      limitingValue: order.areaRateAcH,
      detail:
        'pace is implement-governed: the bound implement sets ' +
        `${order.areaRateAcH} ac/h; the tractor supplies power only`,
    };
  }
  return slotConstraint(resources, usedMachines, usedOperators, crewSlots);
}

/** Per-order readout accepted by `capacityTruthView`. */
export interface CapacityOrderReadout extends GoverningConstraintOptions {
  readonly order: WorkOrderState;
  /** Engine verdict for the order's machine, from machineCapabilityVerdict. */
  readonly verdict: MachineCapabilityVerdict;
}

export interface CapacityTruthView {
  readonly crewHours: number;
  readonly choreReserveHours: number;
  readonly slots: number;
  /**
   * Slots dispatch can actually bind right now: the shared machine/crew
   * formula after live order bindings and the reserve. `slots` stays the raw
   * crew bound for backward compatibility; this is the binding truth.
   */
  readonly dispatchSlots: number;
  /**
   * Why the supplied order is limited, when a readout is passed: the same
   * machine-capability and slot resolution dispatch runs, named.
   */
  readonly governingConstraint?: GoverningConstraint;
}

export function capacityTruthView(
  state: FarmState,
  catalog?: CapacityMachineCatalog,
  orderReadout?: CapacityOrderReadout,
): CapacityTruthView {
  const resources = capacityResourcesForState(state, undefined, catalog);
  const capacity = phaseCapacity(state.clock, resources);
  const reserveHours = resolveOverheadReserveHours(state, resources);
  const afterReserves = crewSlotsAfterReserves(
    state,
    capacity,
    resources.crew ?? 1,
    reserveHours,
  );
  const view = {
    crewHours: afterReserves.crewHours,
    choreReserveHours: choreReserveHours(state),
    slots: afterReserves.slots,
    dispatchSlots: availableSlotsFor(
      resources,
      boundMachineIds(state.workOrders).length,
      boundOperatorIds(state.workOrders).length,
      afterReserves.slots,
    ),
  };
  if (orderReadout === undefined) return view;
  return {
    ...view,
    governingConstraint: governingConstraintForWorkOrder(
      state,
      orderReadout.order,
      resources,
      orderReadout.verdict,
      {
        crewSlots: orderReadout.crewSlots ?? afterReserves.slots,
        ...(orderReadout.usedMachines === undefined
          ? {}
          : { usedMachines: orderReadout.usedMachines }),
        ...(orderReadout.usedOperators === undefined
          ? {}
          : { usedOperators: orderReadout.usedOperators }),
      },
    ),
  };
}

/** Returns the overlap in hours between a phase window and daylight. */
export function overlapWithDaylight(
  startHour: number,
  endHour: number,
  daylightHours: number,
): number {
  if (daylightHours <= 0) {
    return 0;
  }
  const sunrise = 12 - daylightHours / 2;
  const sunset = 12 + daylightHours / 2;
  const start = startHour;
  const end = endHour < startHour ? endHour + 24 : endHour;
  const daylightEnd = sunset;
  return Math.max(0, Math.min(end, daylightEnd) - Math.max(start, sunrise));
}
