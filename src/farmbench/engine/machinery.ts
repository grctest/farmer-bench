/** Calculates machine operation, fuel use, wear, repair, and condition changes. */
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { MachineState } from './state/types.ts';

export interface MachineWearInput {
  readonly hours: number;
  readonly wearFactor: number;
}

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
  const wearPoints = Math.min(5, hours * input.wearFactor * 0.1);
  const condition = Math.max(0, machine.condition - wearPoints);
  const engineHours =
    machine.engineHours === null ? hours : machine.engineHours + hours;
  return {
    ...machine,
    engineHours,
    condition,
    resaleValueCents: resaleValueAtCondition(machine, condition),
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
  const condition = Math.min(100, machine.condition + conditionGain);
  return {
    machine: {
      ...machine,
      condition,
      resaleValueCents: resaleValueAtCondition(machine, condition),
    },
    costCents: Math.max(0, Math.round(costCents)),
  };
}

/** Estimates machinery resale value after accounting for its current condition. */
function resaleValueAtCondition(
  machine: MachineState,
  condition: number,
): number {
  if (machine.condition <= 0) return machine.resaleValueCents;
  return Math.max(
    0,
    Math.round(machine.resaleValueCents * (condition / machine.condition)),
  );
}

/** Refuels a tank without exceeding capacity. */
export function refuelTank(
  currentLitres: number,
  amountLitres: number,
  capacityLitres: number,
): number {
  return Math.max(0, Math.min(capacityLitres, currentLitres + amountLitres));
}
