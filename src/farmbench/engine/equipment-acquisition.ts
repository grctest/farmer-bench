// @intentional-unwired: acquisition helpers are consumed by machinery tools/tests, not by the tick loop.
/** Handles machinery acquisition choices, including purchase and financed purchase. */
import type { FarmState, MachineState } from './state/types.ts';

// @lat: [[machinery-labor#Machinery, labor, and stores#Acquisition and auctions]]
/** Adds a purchased machine to farm assets and records its acquisition cost. */
export function buyMachine(
  state: FarmState,
  machine: MachineState,
  costCents: number,
): FarmState {
  if (costCents > state.finance.cashCents) {
    throw new RangeError('insufficient cash');
  }
  return {
    ...state,
    machinery: { machines: [...state.machinery.machines, machine] },
    finance: {
      ...state.finance,
      cashCents: state.finance.cashCents - costCents,
    },
  };
}

/** Removes a machine from farm assets and credits its resale proceeds. */
export function sellMachine(
  state: FarmState,
  machineId: string,
  proceedsCents: number,
): FarmState {
  return {
    ...state,
    machinery: {
      machines: state.machinery.machines.filter(
        (machine) => machine.machineId !== machineId,
      ),
    },
    finance: {
      ...state.finance,
      cashCents: state.finance.cashCents + proceedsCents,
    },
  };
}

/** Calculates the cost of leasing a machine for the requested term. */
export function leaseMachineCostCents(
  monthlyLeaseCents: number,
  months: number,
): number {
  return monthlyLeaseCents * months;
}

/** Calculates the charge for hiring a contractor to complete farm work. */
export function contractorHireCents(
  acres: number,
  rateCentsPerAcre: number,
): number {
  return acres * rateCentsPerAcre;
}
