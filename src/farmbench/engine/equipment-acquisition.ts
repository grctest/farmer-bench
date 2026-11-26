// @intentional-unwired: acquisition helpers are consumed by machinery tools/tests, not by the tick loop.
/** Handles machinery acquisition choices, including purchase and financed purchase. */
import type { FarmState, MachineState } from './state/types.ts';
import { recordPurchaseBasis } from './tax.ts';

// @lat: [[machinery-labor#Machinery, labor, and stores#Acquisition and auctions]]
/**
 * Ledger-aware callers post the cash leg with `applyEffects`, which recomputes
 * `finance.cashCents` from the ledger; they use `cashAlreadyPosted` so this
 * helper owns the asset side without a second cash mutation.
 */
export interface AcquisitionLedgerOptions {
  readonly cashAlreadyPosted?: boolean;
}

/** Adds a purchased machine to farm assets and records its acquisition cost. */
export function buyMachine(
  state: FarmState,
  machine: MachineState,
  costCents: number,
  options?: AcquisitionLedgerOptions,
): FarmState {
  if (
    options?.cashAlreadyPosted !== true &&
    costCents > state.finance.cashCents
  ) {
    throw new RangeError('insufficient cash');
  }
  return recordPurchaseBasis(
    {
      ...state,
      machinery: { machines: [...state.machinery.machines, machine] },
      finance:
        options?.cashAlreadyPosted === true
          ? state.finance
          : {
              ...state.finance,
              cashCents: state.finance.cashCents - costCents,
            },
    },
    machine.machineId,
    costCents,
  );
}

/** Removes a machine from farm assets and credits its resale proceeds. */
export function sellMachine(
  state: FarmState,
  machineId: string,
  proceedsCents: number,
  options?: AcquisitionLedgerOptions,
): FarmState {
  return {
    ...state,
    machinery: {
      machines: state.machinery.machines.filter(
        (machine) => machine.machineId !== machineId,
      ),
    },
    finance:
      options?.cashAlreadyPosted === true
        ? state.finance
        : {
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
