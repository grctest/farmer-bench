/** Shared machine capability and harvest-header gates for work-order binding. */
import { headerCompatibilityForCrop } from '../application-constraints.ts';
import { headerMismatchOutcome } from '../harvest.ts';
import {
  headerCoversCrop,
  machineDelivered,
  machineGrounded,
} from '../machinery.ts';
import type { MachineState } from '../state/land-state.ts';
import type { FarmState } from '../state/types.ts';
import type { WorkOrderState } from './work-orders.ts';

/** Catalog view required by the shared capability/header binding gate. */
export interface MachineCapabilityCatalog {
  readonly machines: readonly {
    readonly id: string;
    readonly capabilities: readonly string[];
    readonly kind?: string;
    readonly crop_scope?: readonly string[];
  }[];
  readonly crops?: {
    readonly crops: readonly {
      readonly id: string;
      readonly base_price?: { readonly amount_cents: number } | null;
    }[];
  };
}

/** Result of the shared capability/header gate. */
export interface MachineCapabilityVerdict {
  readonly ok: boolean;
  readonly code: string;
  readonly data: {
    readonly operation?: string;
    readonly machineId?: string;
    readonly headerId?: string;
    readonly cropId?: string;
    readonly reason?: string;
    readonly detail?: string;
    readonly mismatchLossPct?: number;
    readonly mismatchDockageCentsPerBu?: number;
    readonly availableDay?: number | null;
    readonly availableYearIndex?: number | null;
    readonly condition?: number;
  };
}

const OK_VERDICT: MachineCapabilityVerdict = { ok: true, code: 'OK', data: {} };

/** True when a catalog implement is a scoped header or crop lifter. */
export function harvestImplementCoversCrop(
  entry: MachineCapabilityCatalog['machines'][number] | undefined,
  cropId: string,
): boolean {
  if (entry === undefined) return false;
  if (!headerCoversCrop(entry.crop_scope ?? [], cropId)) return false;
  if (!entry.capabilities.includes('harvest')) return false;
  return entry.kind === 'header' || entry.kind === 'specialist';
}

/**
 * The one gate used by both `activate_work_order` and scheduler auto-dispatch.
 *
 * Fleet capability, bound-implement capability and harvest header crop scope
 * all come from state/catalog, never from caller labels. With no catalog the
 * gate is neutral so direct engine callers keep their legacy behaviour.
 */
export function machineCapabilityVerdict(
  state: FarmState,
  order: WorkOrderState,
  machine: MachineState,
  catalog?: MachineCapabilityCatalog,
): MachineCapabilityVerdict {
  if (machine.condition <= 0 || machine.outOfService === true) {
    return {
      ok: false,
      code: 'MACHINE_OUT_OF_SERVICE',
      data: { operation: order.operation, machineId: machine.machineId },
    };
  }
  if (machineGrounded(machine)) {
    return {
      ok: false,
      code: 'MACHINE_OUT_OF_SERVICE',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        reason: 'grounded_until_serviced',
        condition: machine.condition,
      },
    };
  }
  if (!machineDelivered(machine, state.clock.yearIndex, state.clock.day)) {
    return {
      ok: false,
      code: 'MACHINE_NOT_DELIVERED',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        availableDay: machine.availableDay ?? null,
        availableYearIndex: machine.availableYearIndex ?? null,
      },
    };
  }
  if (catalog === undefined) return OK_VERDICT;

  const machines = catalog.machines;
  const fleetCaps = new Set<string>();
  for (const entry of machines) {
    for (const capability of entry.capabilities) fleetCaps.add(capability);
  }
  if (!fleetCaps.has(order.operation) && order.operation !== 'custom_hire') {
    return {
      ok: false,
      code: 'NO_CAPABLE_EQUIPMENT',
      data: { operation: order.operation, machineId: machine.machineId },
    };
  }
  const boundEquip = machine.equipmentId
    ? machines.find((entry) => entry.id === machine.equipmentId)
    : undefined;
  if (
    boundEquip !== undefined &&
    !boundEquip.capabilities.includes(order.operation) &&
    (order.operation === 'spray' || order.operation === 'harvest')
  ) {
    const capableOwned = state.machinery.machines.some((owned) => {
      const entry = owned.equipmentId
        ? machines.find((candidate) => candidate.id === owned.equipmentId)
        : undefined;
      return entry?.capabilities.includes(order.operation) === true;
    });
    if (!capableOwned) {
      return {
        ok: false,
        code: 'NO_CAPABLE_EQUIPMENT',
        data: { operation: order.operation, machineId: machine.machineId },
      };
    }
  }

  if (
    order.operation === 'harvest' &&
    order.effectData?.kind === 'harvest_crop'
  ) {
    const { cropId } = order.effectData;
    const headerId =
      order.effectData.headerId ??
      order.configuredHeaderId ??
      machine.headerId ??
      machine.configure?.headerId;
    const headerRecord =
      headerId === undefined
        ? undefined
        : machines.find((entry) => entry.id === headerId);
    if (headerId !== undefined && headerRecord === undefined) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          headerId,
          cropId,
          reason: 'unknown header',
        },
      };
    }
    if (headerRecord !== undefined) {
      const decision = headerCompatibilityForCrop(
        headerRecord.crop_scope,
        cropId,
        headerRecord.id,
      );
      if (!decision.compatible) {
        const referencePriceCentsPerBu = Math.max(
          0,
          Math.round(
            catalog.crops?.crops.find((entry) => entry.id === cropId)
              ?.base_price?.amount_cents ?? 500,
          ),
        );
        const priced = headerMismatchOutcome(
          decision.compatible,
          referencePriceCentsPerBu,
        );
        return {
          ok: false,
          code: 'IMPLEMENT_INCOMPATIBLE',
          data: {
            operation: order.operation,
            machineId: machine.machineId,
            headerId: headerRecord.id,
            cropId,
            detail: decision.detail,
            mismatchLossPct: priced.lossPct,
            mismatchDockageCentsPerBu: priced.dockageCentsPerBu,
          },
        };
      }
    }
    if (
      headerId === undefined &&
      (machine.headerId ?? machine.configure?.headerId) === undefined &&
      !machines.some((entry) => harvestImplementCoversCrop(entry, cropId))
    ) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          cropId,
          reason: 'no capable harvest implement for this crop',
        },
      };
    }
  }
  return OK_VERDICT;
}
