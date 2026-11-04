import type { FarmState, MachineState } from './state/types.ts';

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

export function leaseMachineCostCents(
  monthlyLeaseCents: number,
  months: number,
): number {
  return monthlyLeaseCents * months;
}

export function contractorHireCents(
  acres: number,
  rateCentsPerAcre: number,
): number {
  return acres * rateCentsPerAcre;
}
