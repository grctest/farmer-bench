// @intentional-unwired: acquisition helpers are consumed by machinery tools/tests, not by the tick loop.
/** Handles machinery acquisition choices, including purchase and financed purchase. */
import equipmentCatalogData from '../catalog/data/equipment.json' with {
  type: 'json',
};
import { releaseSprayerRegistration } from './sprayer-hygiene.ts';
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
  /**
   * Headers are fungible attachments: a farm may stock more than one copy (for
   * extra capacity or a second combine) so the duplicate-acquisition guard is
   * bypassed for them.
   */
  readonly allowDuplicate?: boolean;
}

/**
 * Published owner hours charged for each equipment acquisition kind.
 * Purpose: the buy tool debits these through the same wellbeing seam as advice,
 * so a real transaction is not time-free. Owner: equipment-acquisition domain.
 * Sync: kinds must match the registered machinery tools; values are provisional
 * estimates and are never read from caller-supplied arguments.
 */
export const EQUIPMENT_ACQUISITION_OWNER_HOURS: Readonly<
  Record<'buy' | 'lease', number>
> = {
  buy: 0.25,
  lease: 0.25,
};

/** Persisted operator/machinery qualification for a catalog equipment tier:
 * specialist (T2/T3) kit must not be acquirable by an unqualified operator, so
 * the gate reads only saved operator state, never caller args. */
export function machineTierAllowedFor(state: FarmState, tier: string): boolean {
  if (tier !== 'T2' && tier !== 'T3') return true;
  if (state.machinery.operatorQualifiedTiers?.includes(tier) === true) {
    return true;
  }
  return (
    state.labour?.workers.some(
      (worker) =>
        worker.employed !== false &&
        worker.certifications?.includes('equipment_training') === true,
    ) === true
  );
}

/** True when the farm already owns a machine with this catalog equipment id. */
export function duplicateEquipmentAcquisition(
  state: FarmState,
  equipmentId: string,
): boolean {
  return state.machinery.machines.some(
    (item) => item.equipmentId === equipmentId,
  );
}

/** Published catalog tier for an equipment id, or undefined when unlisted. */
function catalogEquipmentTierFor(
  equipmentId: string | undefined,
): string | undefined {
  if (equipmentId === undefined) return undefined;
  const rows = (
    equipmentCatalogData as {
      readonly machines: readonly {
        readonly id: string;
        readonly tier?: string;
      }[];
    }
  ).machines;
  return rows.find((row) => row.id === equipmentId)?.tier;
}

/** Adds a purchased machine to farm assets and records its acquisition cost. */
export function buyMachine(
  state: FarmState,
  machine: MachineState,
  costCents: number,
  options?: AcquisitionLedgerOptions,
): FarmState {
  if (
    options?.allowDuplicate !== true &&
    machine.equipmentId !== undefined &&
    duplicateEquipmentAcquisition(state, machine.equipmentId)
  ) {
    throw new RangeError('duplicate equipment');
  }
  const equipmentTier = catalogEquipmentTierFor(machine.equipmentId);
  if (
    equipmentTier !== undefined &&
    !machineTierAllowedFor(state, equipmentTier)
  ) {
    throw new RangeError('tier not qualified');
  }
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

/**
 * Clears a sold machine's ids from every surviving machine's attachment/header
 * bindings so a dispatched order cannot keep a capability the farm no longer
 * owns. `configure_machine` stamps bindings with the attachment's equipment id
 * while a fleet record may be referenced by machine id, so both are matched.
 */
function detachSoldMachine(
  machine: MachineState,
  soldIds: readonly string[],
): MachineState {
  const matches = (id: string | undefined): boolean =>
    id !== undefined && soldIds.includes(id);
  const clearAttachment = matches(machine.attachmentId);
  const clearHeader = matches(machine.headerId);
  const configure = machine.configure;
  const clearConfigureAttachment = matches(configure?.attachmentId);
  const clearConfigureHeader = matches(configure?.headerId);
  if (
    !clearAttachment &&
    !clearHeader &&
    !clearConfigureAttachment &&
    !clearConfigureHeader
  ) {
    return machine;
  }
  const {
    attachmentId: _attachmentId,
    headerId: _headerId,
    configure: _configure,
    ...restMachine
  } = machine;
  const nextConfigure =
    configure === undefined ||
    (!clearConfigureAttachment && !clearConfigureHeader)
      ? configure
      : (() => {
          const {
            attachmentId: _configureAttachmentId,
            headerId: _configureHeaderId,
            ...restConfigure
          } = configure;
          return {
            ...restConfigure,
            ...(clearConfigureAttachment
              ? {}
              : { attachmentId: configure.attachmentId }),
            ...(clearConfigureHeader ? {} : { headerId: configure.headerId }),
          };
        })();
  return {
    ...restMachine,
    ...(clearAttachment ? {} : { attachmentId: machine.attachmentId }),
    ...(clearHeader ? {} : { headerId: machine.headerId }),
    ...(nextConfigure === undefined ? {} : { configure: nextConfigure }),
  };
}

/** Removes a machine from farm assets and credits its resale proceeds. */
export function sellMachine(
  state: FarmState,
  machineId: string,
  proceedsCents: number,
  options?: AcquisitionLedgerOptions,
): FarmState {
  const soldMachine = state.machinery.machines.find(
    (machine) => machine.machineId === machineId,
  );
  const soldIds =
    soldMachine?.equipmentId === undefined
      ? [machineId]
      : [machineId, soldMachine.equipmentId];
  const remaining: FarmState = {
    ...state,
    machinery: {
      machines: state.machinery.machines
        .filter((machine) => machine.machineId !== machineId)
        .map((machine) => detachSoldMachine(machine, soldIds)),
    },
    finance:
      options?.cashAlreadyPosted === true
        ? state.finance
        : {
            ...state.finance,
            cashCents: state.finance.cashCents + proceedsCents,
          },
  };
  // The hygiene record (and its cap slot) belongs to the asset: a sold
  // sprayer must not leave residue or contamination behind.
  return releaseSprayerRegistration(remaining, machineId);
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
  return Math.round(acres * rateCentsPerAcre);
}
