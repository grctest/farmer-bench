/** Shared machine capability and harvest-header gates for work-order binding. */
import {
  type ConstructSubTask,
  constructAttachmentGate,
  flowerHarvestHeaderAllowed,
  headerCompatibilityForCrop,
  loaderOverloadWearUpliftPct,
  loaderTipHazardPct,
} from '../application-constraints.ts';
import { isFlowerCropId } from '../flower-contract.ts';
import { headerMismatchOutcome } from '../harvest.ts';
import { loaderOperatorSafetyGate } from '../labor.ts';
import {
  coldStartFailureRisk,
  FUEL_TANK_RESERVE_L,
  headerCoversCrop,
  isFreezingSeason,
  machineDelivered,
  machineGrounded,
  machineLaidUpForYear,
  machineServiceOverdue,
} from '../machinery.ts';
import type { MachineState } from '../state/land-state.ts';
import type { FarmState } from '../state/types.ts';
import { isTruckOperation, truckDoubleBookingRefusal } from './capacity.ts';
import type { WorkOrderState } from './work-orders.ts';

// @lat: [[machinery-labor#Machinery, labor, and stores#Equipment cross-cutting behavior]]
/** Catalog view required by the shared capability/header binding gate. */
export interface MachineCapabilityCatalog {
  readonly machines: readonly {
    readonly id: string;
    readonly capabilities: readonly string[];
    readonly kind?: string;
    readonly mount?: string;
    readonly power_hp?: number | null;
    readonly required_power_hp?: number | null;
    readonly crop_scope?: readonly string[];
    /** Published payload in short tons; consumed by the haul compliance gate. */
    readonly payload_tons?: number | null;
    /** Unladen truck + trailer tare weight in pounds; counted in the GVW gate. */
    readonly tare_lb?: number | null;
    /** Rated loader lift in short tons; never a caller-supplied rating. */
    readonly ratedLoadT?: number | null;
    /** Published loader construct sub-tasks; prices the suitability gate. */
    readonly suitableConstructTasks?: readonly string[];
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
    readonly attachmentId?: string;
    readonly requiredAttachmentId?: string;
    readonly attachmentKind?: string;
    readonly cropId?: string;
    readonly cropScope?: readonly string[];
    readonly fieldId?: string;
    readonly installedFieldId?: string;
    readonly reason?: string;
    readonly detail?: string;
    readonly mismatchLossPct?: number;
    readonly mismatchDockageCentsPerBu?: number;
    readonly availableDay?: number | null;
    readonly availableYearIndex?: number | null;
    readonly layUpYearIndex?: number | null;
    readonly condition?: number;
    readonly fuelTankL?: number;
    readonly reserveL?: number;
    readonly temperatureC?: number;
    readonly grainTankBu?: number;
    readonly grainTankCapacityBu?: number;
    readonly enablingTool?: string;
    readonly overloadRatio?: number;
    readonly wearUpliftPct?: number;
    readonly tipHazardPct?: number;
    readonly injuryRiskPct?: number;
  };
}

const OK_VERDICT: MachineCapabilityVerdict = { ok: true, code: 'OK', data: {} };

/**
 * Hand/specialty harvests the catalog publishes no scoped header for. They bind
 * the fleet's general harvest-capable implement instead of minting a machine;
 * a fleet with no such implement fails closed with an actionable remedy.
 */
const SPECIALTY_HAND_HARVEST_CROPS: ReadonlySet<string> = new Set([
  'pumpkin',
  'fish',
]);

function specialtyHarvestHeader(
  catalog: MachineCapabilityCatalog,
): MachineCapabilityCatalog['machines'][number] | undefined {
  return catalog.machines.find(
    (entry) =>
      entry.capabilities.includes('harvest') &&
      (entry.kind === 'header' ||
        entry.kind === 'specialist' ||
        entry.kind === 'mower'),
  );
}

/** True when a catalog implement is a scoped header, lifter or forage mower. */
export function harvestImplementCoversCrop(
  entry: MachineCapabilityCatalog['machines'][number] | undefined,
  cropId: string,
): boolean {
  if (entry === undefined) return false;
  if (!headerCoversCrop(entry.crop_scope ?? [], cropId)) return false;
  if (!entry.capabilities.includes('harvest')) return false;
  return (
    entry.kind === 'header' ||
    entry.kind === 'specialist' ||
    entry.kind === 'mower'
  );
}

// @lat: [[scheduler#Work scheduling#Work orders]]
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
  /**
   * Implement resolved at activation time, before the state stamps are
   * written. Dispatch/auto-resume leave it out and read the persisted stamps.
   */
  binding?: {
    readonly attachmentId?: string;
    readonly headerId?: string;
  },
): MachineCapabilityVerdict {
  if (machine.condition <= 0 || machine.outOfService === true) {
    return {
      ok: false,
      code: 'MACHINE_OUT_OF_SERVICE',
      data: { operation: order.operation, machineId: machine.machineId },
    };
  }
  // Second-truck double-booking is binding refusal, not single binding: a truck
  // already holding a live truck order fails closed, so two orders never share one trailer.
  if (isTruckOperation(order.operation)) {
    const refusal = truckDoubleBookingRefusal(
      state.workOrders,
      order.id,
      machine.machineId,
    );
    if (refusal !== null) {
      return {
        ok: false,
        code: refusal.code,
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          reason: `truck already bound to haul order ${refusal.boundOrderId}`,
          enablingTool: refusal.enablingTool,
        },
      };
    }
  }
  // A lease that has run its term is no longer a farm asset: the Night pass
  // removes it, and any direct/delayed binding still fails closed rather than
  // granting a free permanent machine.
  if (
    machine.leased === true &&
    machine.leaseExpiryYearIndex !== undefined &&
    machine.leaseExpiryDay !== undefined &&
    (machine.leaseExpiryYearIndex < state.clock.yearIndex ||
      (machine.leaseExpiryYearIndex === state.clock.yearIndex &&
        machine.leaseExpiryDay <= state.clock.day))
  ) {
    return {
      ok: false,
      code: 'MACHINE_NOT_DELIVERED',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        reason: 'lease_expired',
        enablingTool: 'buy_machine',
      },
    };
  }
  if (machineLaidUpForYear(machine, state.clock.yearIndex)) {
    return {
      ok: false,
      code: 'MACHINE_LAID_UP',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        layUpYearIndex: machine.layUpYearIndex ?? null,
        enablingTool: 'unlay_machine',
      },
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
        enablingTool: 'repair_machine',
        condition: machine.condition,
      },
    };
  }
  // A separately inventoried header is part of usable harvest capacity: a
  // grounded or broken header must block the combine just like a grounded
  // power unit. Read the fleet record, never the catalog's condition-free row.
  const harvestHeaderId =
    order.operation === 'harvest' && order.effectData?.kind === 'harvest_crop'
      ? (order.effectData.headerId ??
        order.configuredHeaderId ??
        binding?.headerId ??
        machine.headerId ??
        machine.configure?.headerId)
      : undefined;
  const harvestHeaderMachine =
    harvestHeaderId === undefined
      ? undefined
      : state.machinery.machines.find(
          (candidate) =>
            candidate.machineId === harvestHeaderId ||
            candidate.equipmentId === harvestHeaderId,
        );
  // Fail closed when a header id is named but no owned fleet record backs it:
  // the catalog row has no condition and must never stand in for a real header
  // (CH-01).
  if (harvestHeaderId !== undefined && harvestHeaderMachine === undefined) {
    return {
      ok: false,
      code: 'UNKNOWN_MACHINE',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        headerId: harvestHeaderId,
        reason: 'header is not owned',
        enablingTool: 'buy_machine',
      },
    };
  }
  if (
    harvestHeaderMachine !== undefined &&
    (harvestHeaderMachine.condition <= 0 ||
      harvestHeaderMachine.outOfService === true ||
      machineGrounded(harvestHeaderMachine))
  ) {
    return {
      ok: false,
      code: 'MACHINE_OUT_OF_SERVICE',
      data: {
        operation: order.operation,
        machineId: harvestHeaderMachine.machineId,
        reason: 'header grounded until serviced',
        enablingTool: 'repair_machine',
        condition: harvestHeaderMachine.condition,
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
  if (machineServiceOverdue(machine)) {
    return {
      ok: false,
      code: 'DUE_SERVICE',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        enablingTool: 'schedule_maintenance',
      },
    };
  }
  const workField =
    order.fieldId.length > 0
      ? state.fields.find((field) => field.id === order.fieldId)
      : undefined;
  const soilTemperatureC = workField?.soil?.temperatureC;
  const temperatureC =
    typeof soilTemperatureC === 'number' && Number.isFinite(soilTemperatureC)
      ? soilTemperatureC
      : undefined;
  // Cold-start refusal needs an onboard fuel seam: a tractor-fed implement
  // without a tank cannot be winterised itself and freezes through the
  // water-exposure path instead, so it must not be permanently refused in
  // winter while its power unit carries the fuel decision.
  if (
    machine.fuelTankL !== undefined &&
    machine.winterDiesel !== true &&
    coldStartFailureRisk(
      false,
      isFreezingSeason(state.clock.day, temperatureC),
    ) > 0
  ) {
    return {
      ok: false,
      code: 'COLD_START_REFUSED',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        ...(temperatureC === undefined ? {} : { temperatureC }),
        reason: 'summer diesel cannot start a cold machine',
        enablingTool: 'refuel',
        operationalHint:
          'winter grade is sold at the elevator pump; pass refuel { grade: "winter", drainFirst: true } to switch a full summer tank',
        trafficOverrideCannotBypass: true,
      },
    };
  }
  if (
    machine.fuelTankL !== undefined &&
    machine.fuelTankL <= FUEL_TANK_RESERVE_L
  ) {
    return {
      ok: false,
      code: 'FUEL_EMPTY',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        fuelTankL: machine.fuelTankL,
        reserveL: FUEL_TANK_RESERVE_L,
        enablingTool: 'refuel',
      },
    };
  }
  // A tractor-mounted implement (the mulcher) has no tank of its own: the power
  // unit carries the fuel decision, so a caller who binds the implement alone
  // must fall through to the implement gate and name configure_machine instead
  // of a refuel dead end it can never clear (MULCHER-L-02).
  const boundCatalogEntry = catalog?.machines.find(
    (entry) => entry.id === machine.equipmentId,
  );
  const tanklessImplement =
    boundCatalogEntry?.mount === 'tractor' &&
    boundCatalogEntry.required_power_hp !== undefined &&
    boundCatalogEntry.required_power_hp !== null;
  if (
    (order.operation === 'mulch' || order.operation === 'terminate_cover') &&
    machine.fuelTankL === undefined &&
    !tanklessImplement
  ) {
    return {
      ok: false,
      code: 'FUEL_REQUIRED',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        reserveL: FUEL_TANK_RESERVE_L,
        enablingTool: 'refuel',
      },
    };
  }
  if (
    order.operation === 'harvest' &&
    machine.grainTankCapacityBu !== undefined &&
    (machine.grainTankBu ?? 0) >= machine.grainTankCapacityBu
  ) {
    return {
      ok: false,
      code: 'GRAIN_TANK_FULL',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        grainTankBu: machine.grainTankBu ?? 0,
        grainTankCapacityBu: machine.grainTankCapacityBu,
        enablingTool: 'unload_grain',
      },
    };
  }
  // An irrigation pivot is installed per field: it must be bound to a real
  // field with configure_machine before it can run an irrigation pass. A
  // missing install stamp is refused rather than treated as "matches any
  // field" (F-02). Non-irrigation kit falls through to its capability gate.
  if (
    (order.operation === 'irrigate_run' ||
      order.operation === 'winterise_irrigation') &&
    machine.installedFieldId === undefined
  ) {
    const irrigationKit =
      machine.equipmentId === 'irrigation_pivot' ||
      catalog === undefined ||
      catalog.machines.find((entry) => entry.id === machine.equipmentId)
        ?.kind === 'irrigation';
    if (irrigationKit) {
      return {
        ok: false,
        code: 'IRRIGATION_NOT_INSTALLED',
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          fieldId: order.fieldId,
          reason: 'irrigation kit must be installed on its field first',
          enablingTool: 'configure_machine',
        },
      };
    }
  }
  // A pivot installed on one field cannot work another field's order without
  // an explicit reinstall; the stamp is state-derived from configure_machine.
  if (
    machine.installedFieldId !== undefined &&
    order.fieldId !== undefined &&
    machine.installedFieldId !== order.fieldId
  ) {
    return {
      ok: false,
      code: 'WRONG_FIELD',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        fieldId: order.fieldId,
        installedFieldId: machine.installedFieldId,
        enablingTool: 'configure_machine',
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
  const attachmentId =
    binding?.attachmentId ??
    order.configuredAttachmentId ??
    machine.attachmentId ??
    machine.configure?.attachmentId;
  const attachment = attachmentId
    ? machines.find((entry) => entry.id === attachmentId)
    : undefined;
  // A loader bucket/blade/forks is an implement, not a power unit: it must be
  // mounted on a loader machine, never bound directly as the working machine.
  if (boundEquip?.mount === 'loader') {
    return {
      ok: false,
      code: 'IMPLEMENT_INCOMPATIBLE',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        attachmentId: boundEquip.id,
        reason: 'loader attachment requires a loader power unit',
        enablingTool: 'configure_machine',
      },
    };
  }
  // A loader bucket/blade/forks is a loader implement, not a generic tractor
  // attachment: without a loader power unit the pairing has no mount and must
  // fail closed instead of granting a construct capability.
  if (
    attachment !== undefined &&
    attachment.kind === 'loader' &&
    boundEquip !== undefined &&
    boundEquip.kind !== 'loader'
  ) {
    return {
      ok: false,
      code: 'IMPLEMENT_INCOMPATIBLE',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        attachmentId: attachment.id,
        reason: 'loader attachment requires a loader power unit',
        enablingTool: 'configure_machine',
      },
    };
  }
  // A construct job can name the exact catalog attachment (or its kind) it was
  // priced for. Fleet-wide `construct` capability is not enough: a grading
  // blade cannot silently stand in for a bucket on a bucket-scoped job.
  if (order.effectData?.kind === 'construct_structure') {
    const { requiredAttachmentId, attachmentKind } = order.effectData;
    const effectiveId = attachment?.id ?? boundEquip?.id;
    const effectiveKind = attachment?.kind ?? boundEquip?.kind;
    if (
      requiredAttachmentId !== undefined &&
      effectiveId !== requiredAttachmentId
    ) {
      // Point the caller at the live remedy: buy the named attachment when the
      // farm does not own it yet, otherwise bind it with configure_machine.
      const requiredAttachmentOwned = state.machinery.machines.some(
        (candidate) =>
          candidate.machineId === requiredAttachmentId ||
          candidate.equipmentId === requiredAttachmentId,
      );
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          ...(effectiveId === undefined ? {} : { attachmentId: effectiveId }),
          requiredAttachmentId,
          reason: `construct job requires attachment ${requiredAttachmentId}`,
          enablingTool: requiredAttachmentOwned
            ? 'configure_machine'
            : 'buy_machine',
        },
      };
    }
    if (
      requiredAttachmentId === undefined &&
      attachmentKind !== undefined &&
      effectiveKind !== attachmentKind
    ) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          ...(effectiveId === undefined ? {} : { attachmentId: effectiveId }),
          attachmentKind,
          reason: `construct job requires a ${attachmentKind} attachment`,
          enablingTool: 'buy_machine',
        },
      };
    }
  }
  // Loader construct work reads suitability, rating and operator readiness from
  // catalog/crew state: a caller label or a fronted quote cannot make forks
  // grade, make an overload safe, or qualify a tired/untrained operator.
  let loaderDiagnostics: MachineCapabilityVerdict['data'] | undefined;
  const constructEffect =
    order.effectData?.kind === 'construct_structure'
      ? order.effectData
      : undefined;
  const isLoader =
    attachment?.kind === 'loader' || boundEquip?.kind === 'loader';
  // A loader construct order without a stamped sub-task still carries the
  // loader gate: unless the caller scoped the job to a sub-task, derive the
  // first task the bound attachment publishes so overload/training stay live.
  const constructSubTask =
    constructEffect?.subTask ??
    (isLoader
      ? (() => {
          const published = (attachment ?? boundEquip)?.suitableConstructTasks;
          const first = published?.[0];
          return first === 'grade' ||
            first === 'dig' ||
            first === 'lift' ||
            first === 'carry'
            ? first
            : undefined;
        })()
      : undefined);
  if (
    order.operation === 'construct' &&
    isLoader &&
    constructSubTask !== undefined
  ) {
    const loaderAttachmentId = attachment?.id ?? boundEquip?.id;
    const ratedLoadT = attachment?.ratedLoadT ?? boundEquip?.ratedLoadT;
    const worker = state.labour?.workers.find(
      (candidate) => candidate.id === order.operatorId,
    );
    const trained =
      worker?.certifications?.includes('loader_operation') === true;
    const gate = constructAttachmentGate({
      attachmentId: loaderAttachmentId ?? machine.machineId,
      subTask: constructSubTask,
      ...(attachment?.suitableConstructTasks === undefined
        ? {}
        : {
            suitableConstructTasks:
              attachment.suitableConstructTasks as readonly ConstructSubTask[],
          }),
      ...(order.actualLoadT === undefined
        ? {}
        : { actualLoadT: order.actualLoadT }),
      ...(ratedLoadT === undefined || ratedLoadT === null
        ? {}
        : { ratedLoadT }),
    });
    if (!gate.allowed) {
      return {
        ok: false,
        code: gate.code ?? 'IMPLEMENT_INCOMPATIBLE',
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          ...(loaderAttachmentId === undefined
            ? {}
            : { attachmentId: loaderAttachmentId }),
          reason: gate.detail ?? 'loader attachment refused',
          enablingTool: 'configure_machine',
          overloadRatio: gate.overloadRatio ?? 0,
          wearUpliftPct: loaderOverloadWearUpliftPct(
            order.actualLoadT,
            ratedLoadT ?? undefined,
          ),
          tipHazardPct: loaderTipHazardPct({
            overloadRatio: gate.overloadRatio ?? 0,
            trained,
            machineCondition: machine.condition,
          }),
        },
      };
    }
    const overloadRatio = gate.overloadRatio ?? 0;
    const safety =
      worker === undefined
        ? undefined
        : loaderOperatorSafetyGate(worker, {
            machineCondition: machine.condition,
            overloadRatio,
          });
    if (safety !== undefined && !safety.available) {
      return {
        ok: false,
        code: safety.code ?? 'LOADER_UNSAFE_CONDITION',
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          reason: safety.detail ?? 'loader operator unavailable',
          enablingTool:
            safety.code === 'LOADER_TRAINING_REQUIRED'
              ? 'train_worker'
              : 'repair_machine',
          overloadRatio,
        },
      };
    }
    loaderDiagnostics = {
      overloadRatio,
      wearUpliftPct: loaderOverloadWearUpliftPct(
        order.actualLoadT,
        ratedLoadT ?? undefined,
      ),
      tipHazardPct: loaderTipHazardPct({
        overloadRatio,
        trained,
        machineCondition: machine.condition,
      }),
      ...(safety === undefined ? {} : { injuryRiskPct: safety.injuryRiskPct }),
    };
  }
  // Crop scope belongs to the bound implement, never a caller label: mow, rake,
  // cover termination and headerless harvest refuse an uncovered crop instead of stranding it.
  const cropScopedOperation =
    order.operation === 'mow_forage' ||
    order.operation === 'rake_forage' ||
    order.operation === 'terminate_cover' ||
    order.operation === 'harvest';
  const configuredHeader =
    order.effectData?.kind === 'harvest_crop'
      ? (order.effectData.headerId ??
        order.configuredHeaderId ??
        machine.headerId ??
        machine.configure?.headerId)
      : undefined;
  // Scope owner for a headerless operation is the implement actually bound to
  // the machine, never a caller label.
  const scopeEntry = attachment ?? boundEquip;
  if (cropScopedOperation && configuredHeader === undefined) {
    const effectCrop =
      order.effectData?.kind === 'harvest_crop' ||
      order.effectData?.kind === 'forage_field'
        ? order.effectData.cropId
        : undefined;
    const cropId = workField?.cropStand?.cropId ?? effectCrop;
    // Pumpkin/fish are hand-harvest specialties with no scoped header; the
    // crop-scope rule must not strand them before the specialty mapping below.
    if (
      cropId !== undefined &&
      !SPECIALTY_HAND_HARVEST_CROPS.has(cropId) &&
      scopeEntry?.crop_scope !== undefined &&
      !headerCoversCrop(scopeEntry.crop_scope, cropId)
    ) {
      return {
        ok: false,
        code: 'CROP_SCOPE_MISMATCH',
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          cropId,
          cropScope: [...scopeEntry.crop_scope],
          reason: `${order.operation} implement does not cover ${cropId}`,
          enablingTool: 'configure_machine',
        },
      };
    }
  }
  // Deep tillage, rolling and mechanical weeding are only possible through a
  // mounted implement. A bare tractor must not be auto-dispatched just because
  // the fleet owns one; the bound implement supplies both the operation and
  // its published horsepower requirement.
  const mountedOperation =
    (order.operation === 'till' ||
      order.operation === 'roll' ||
      order.operation === 'weed' ||
      order.operation === 'stone_pick' ||
      order.operation === 'mulch' ||
      order.operation === 'terminate_cover') &&
    machines.some(
      (entry) =>
        entry.mount === 'tractor' &&
        entry.capabilities.includes(order.operation),
    );
  if (
    mountedOperation &&
    attachment === undefined &&
    boundEquip?.capabilities.includes(order.operation) !== true
  ) {
    return {
      ok: false,
      code: 'IMPLEMENT_INCOMPATIBLE',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        reason: `${order.operation} requires a mounted implement on a tractor with enough horsepower`,
        enablingTool: 'configure_machine',
      },
    };
  }
  // A tractor-mounted implement cannot power its own order: without a real
  // power unit the published required_power_hp has no engine to draw from.
  if (
    attachment === undefined &&
    boundEquip?.mount === 'tractor' &&
    boundEquip.required_power_hp !== undefined &&
    boundEquip.required_power_hp !== null
  ) {
    return {
      ok: false,
      code: 'IMPLEMENT_INCOMPATIBLE',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        reason:
          `implement needs ${boundEquip.required_power_hp} hp but the power unit offers ` +
          `${boundEquip.power_hp ?? 'unknown'} hp`,
        requiredPowerHp: boundEquip.required_power_hp,
        offeredPowerHp: boundEquip.power_hp ?? null,
        enablingTool: 'configure_machine',
      },
    };
  }
  const attachmentMachine =
    attachmentId === undefined
      ? undefined
      : state.machinery.machines.find(
          (candidate) =>
            candidate.machineId === attachmentId ||
            candidate.equipmentId === attachmentId,
        );
  if (
    attachmentMachine !== undefined &&
    machineLaidUpForYear(attachmentMachine, state.clock.yearIndex)
  ) {
    return {
      ok: false,
      code: 'MACHINE_LAID_UP',
      data: {
        operation: order.operation,
        machineId: attachmentMachine.machineId,
        layUpYearIndex: attachmentMachine.layUpYearIndex ?? null,
        enablingTool: 'unlay_machine',
      },
    };
  }
  if (
    attachmentMachine !== undefined &&
    attachmentMachine.machineId !== machine.machineId
  ) {
    if (
      attachmentMachine.condition <= 0 ||
      attachmentMachine.outOfService === true ||
      machineGrounded(attachmentMachine)
    ) {
      return {
        ok: false,
        code: 'MACHINE_OUT_OF_SERVICE',
        data: {
          operation: order.operation,
          machineId: attachmentMachine.machineId,
          ...(attachmentMachine.equipmentId === undefined
            ? {}
            : { attachmentId: attachmentMachine.equipmentId }),
          reason: 'attachment is grounded or out of service',
          enablingTool: 'repair_machine',
          condition: attachmentMachine.condition,
        },
      };
    }
    if (
      attachmentMachine.leased === true &&
      attachmentMachine.leaseExpiryYearIndex !== undefined &&
      attachmentMachine.leaseExpiryDay !== undefined &&
      (attachmentMachine.leaseExpiryYearIndex < state.clock.yearIndex ||
        (attachmentMachine.leaseExpiryYearIndex === state.clock.yearIndex &&
          attachmentMachine.leaseExpiryDay <= state.clock.day))
    ) {
      return {
        ok: false,
        code: 'MACHINE_NOT_DELIVERED',
        data: {
          operation: order.operation,
          machineId: attachmentMachine.machineId,
          ...(attachmentMachine.equipmentId === undefined
            ? {}
            : { attachmentId: attachmentMachine.equipmentId }),
          reason: 'lease_expired',
          enablingTool: 'buy_machine',
        },
      };
    }
    if (
      !machineDelivered(
        attachmentMachine,
        state.clock.yearIndex,
        state.clock.day,
      )
    ) {
      return {
        ok: false,
        code: 'MACHINE_NOT_DELIVERED',
        data: {
          operation: order.operation,
          machineId: attachmentMachine.machineId,
          ...(attachmentMachine.equipmentId === undefined
            ? {}
            : { attachmentId: attachmentMachine.equipmentId }),
          availableDay: attachmentMachine.availableDay ?? null,
          availableYearIndex: attachmentMachine.availableYearIndex ?? null,
        },
      };
    }
    if (machineServiceOverdue(attachmentMachine)) {
      return {
        ok: false,
        code: 'DUE_SERVICE',
        data: {
          operation: order.operation,
          machineId: attachmentMachine.machineId,
          ...(attachmentMachine.equipmentId === undefined
            ? {}
            : { attachmentId: attachmentMachine.equipmentId }),
          enablingTool: 'schedule_maintenance',
        },
      };
    }
  }
  // Lime settles on the bound spreader, never on the fleet-wide `fertilize`
  // capability: a bare tractor (or an un-kitted spreader) must not execute a
  // lime order just because some other machine in the fleet could.
  if (order.effectData?.kind === 'lime_soil') {
    const spreaderRef = order.effectData.spreaderId ?? attachmentId;
    const spreaderState =
      spreaderRef === undefined
        ? undefined
        : state.machinery.machines.find(
            (candidate) =>
              candidate.machineId === spreaderRef ||
              candidate.equipmentId === spreaderRef,
          );
    const spreaderCatalog =
      spreaderState === undefined
        ? undefined
        : machines.find((entry) => entry.id === spreaderState.equipmentId);
    const kitted =
      spreaderState?.configure?.installedOptions?.includes(
        'lime_spreader_kit',
      ) === true;
    const spreaderBound =
      spreaderState !== undefined &&
      (spreaderState.machineId === machine.machineId ||
        (attachmentId !== undefined &&
          (spreaderState.machineId === attachmentId ||
            spreaderState.equipmentId === attachmentId)));
    if (
      spreaderState === undefined ||
      spreaderCatalog === undefined ||
      spreaderCatalog.kind !== 'spreader' ||
      !spreaderCatalog.capabilities.includes('fertilize') ||
      !kitted ||
      !spreaderBound
    ) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          reason: 'lime requires a lime-capable spreader',
          enablingTool:
            spreaderState === undefined ? 'buy_machine' : 'configure_machine',
        },
      };
    }
  }
  if (
    attachment !== undefined &&
    order.operation !== 'transport_machine' &&
    order.operation !== 'custom_hire'
  ) {
    if (!attachment.capabilities.includes(order.operation)) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          attachmentId: attachment.id,
          reason: `configured implement cannot perform ${order.operation}`,
        },
      };
    }
    const requiredHp = attachment.required_power_hp;
    if (requiredHp !== null && requiredHp !== undefined) {
      const powerHp = boundEquip?.power_hp ?? null;
      if (powerHp === null || powerHp < requiredHp) {
        return {
          ok: false,
          code: 'IMPLEMENT_INCOMPATIBLE',
          data: {
            operation: order.operation,
            machineId: machine.machineId,
            attachmentId: attachment.id,
            reason:
              `implement needs ${requiredHp} hp but the power unit offers ` +
              `${powerHp ?? 'unknown'} hp`,
            requiredPowerHp: requiredHp,
            offeredPowerHp: powerHp,
            enablingTool: 'configure_machine',
          },
        };
      }
    }
  }

  // A scoped planter fails closed when the ordered crop is outside its catalog
  // crop_scope (empty is unrestricted), in the one verdict activation and dispatch share.
  if (order.operation === 'plant' && order.effectData?.kind === 'plant_crop') {
    const plannedCropId = order.effectData.cropId;
    const scopedPlanter =
      boundEquip?.capabilities.includes('plant') === true
        ? boundEquip
        : attachment?.capabilities.includes('plant') === true
          ? attachment
          : undefined;
    if (
      scopedPlanter !== undefined &&
      (scopedPlanter.crop_scope?.length ?? 0) > 0 &&
      !headerCoversCrop(scopedPlanter.crop_scope ?? [], plannedCropId)
    ) {
      return {
        ok: false,
        code: 'CROP_SCOPE_MISMATCH',
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          cropId: plannedCropId,
          reason: 'planter crop scope does not cover this crop',
          enablingTool: 'plant_field',
        },
      };
    }
  }

  let harvestHeaderCapable = false;
  if (
    order.operation === 'harvest' &&
    order.effectData?.kind === 'harvest_crop'
  ) {
    const { cropId } = order.effectData;
    if (SPECIALTY_HAND_HARVEST_CROPS.has(cropId)) {
      // No catalog header scopes pumpkin or fish, so the scoped-implement rule
      // below would strand the order with a dead refusal. Map it to an owned
      // harvest-capable implement (never mint one); if none exists, refuse with
      // the exact acquisition remedy.
      const mapped = specialtyHarvestHeader(catalog);
      if (mapped === undefined) {
        return {
          ok: false,
          code: 'IMPLEMENT_INCOMPATIBLE',
          data: {
            operation: order.operation,
            machineId: machine.machineId,
            cropId,
            reason: `${cropId} harvest needs an owned harvest-capable header; none is available`,
            enablingTool: 'buy_machine',
          },
        };
      }
      return {
        ok: true,
        code: 'OK',
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          cropId,
          headerId: mapped.id,
        },
      };
    }
    // An order created with `mismatchOverride` carries an acknowledged header
    // mismatch. The gate then permits binding and the priced field loss is
    // settled onto the lot instead of the order being a dead refusal.
    const mismatchAcknowledged = order.effectData.headerMismatch === true;
    const headerId =
      order.effectData.headerId ??
      order.configuredHeaderId ??
      binding?.headerId ??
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
    // A scoped forage mower bound as the harvest header carries the `harvest`
    // capability on the tractor's behalf; the gate below must not refuse it for
    // lacking it on the power unit (F-04). Grain headers still require a combine.
    harvestHeaderCapable =
      headerRecord !== undefined &&
      headerRecord.kind === 'mower' &&
      harvestImplementCoversCrop(headerRecord, cropId);
    // Ornamental cuts are a flower-cutter job: a grain combine header cannot cover them,
    // even under an acknowledged mismatch override, so `flower_cutter` scope stays authoritative.
    if (isFlowerCropId(cropId)) {
      if (
        headerRecord !== undefined &&
        !flowerHarvestHeaderAllowed(headerRecord.crop_scope, cropId)
      ) {
        return {
          ok: false,
          code: 'IMPLEMENT_INCOMPATIBLE',
          data: {
            operation: order.operation,
            machineId: machine.machineId,
            headerId: headerRecord.id,
            cropId,
            cropScope: [...(headerRecord.crop_scope ?? [])],
            reason: 'grain combine header cannot harvest ornamental flowers',
            enablingTool: 'configure_machine',
          },
        };
      }
      const flowerCutterBound = [boundEquip, attachment, headerRecord].some(
        (entry) =>
          entry?.capabilities.includes('harvest') === true &&
          (entry.crop_scope ?? []).includes(cropId),
      );
      if (!flowerCutterBound) {
        return {
          ok: false,
          code: 'IMPLEMENT_INCOMPATIBLE',
          data: {
            operation: order.operation,
            machineId: machine.machineId,
            cropId,
            reason: 'flower harvest requires a bound flower-scoped cutter',
            enablingTool: 'configure_machine',
          },
        };
      }
    }
    if (headerRecord !== undefined) {
      const decision = headerCompatibilityForCrop(
        headerRecord.crop_scope,
        cropId,
        headerRecord.id,
      );
      if (!decision.compatible && !mismatchAcknowledged) {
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
    // A combine cannot harvest grain without a matched header: the header is
    // the scoped cutting implement, and omitting it must not bypass the
    // crop-scope and 18% mismatch gates. The header may arrive through the
    // explicit order stamp, the machine binding or the activation attachment.
    const effectiveHeaderRecord =
      headerRecord ?? (attachment?.kind === 'header' ? attachment : undefined);
    const cropHasScopedHeader = machines.some(
      (entry) =>
        entry.kind === 'header' && harvestImplementCoversCrop(entry, cropId),
    );
    if (
      boundEquip?.kind === 'combine' &&
      effectiveHeaderRecord === undefined &&
      cropHasScopedHeader
    ) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          cropId,
          reason: 'combine harvest requires a matched header',
          enablingTool: 'configure_machine',
        },
      };
    }
    // BDL-001: the effective harvest implement — an explicit/configured header,
    // the bound attachment, or the machine's own catalog row — must itself cover
    // this crop and carry the `harvest` capability. A scoped lifter owned
    // elsewhere in the fleet cannot legitimize an incompatible bound implement.
    const effectiveImplement = headerRecord ?? attachment ?? boundEquip;
    if (
      !mismatchAcknowledged &&
      effectiveImplement !== undefined &&
      (effectiveImplement.kind === 'header' ||
        effectiveImplement.kind === 'specialist' ||
        effectiveImplement.kind === 'mower') &&
      !(
        effectiveImplement.capabilities.includes('harvest') &&
        headerCoversCrop(effectiveImplement.crop_scope ?? [], cropId)
      )
    ) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          cropId,
          reason: 'bound harvest implement does not cover this crop',
          enablingTool: 'configure_machine',
        },
      };
    }
    const rootCrop = cropId === 'sugar_beet' || cropId === 'potato';
    // A scoped lifter owned elsewhere in the fleet cannot make an
    // incompatible bound unit legal: the bound machine, its configured
    // attachment or its explicit header must itself cover the root crop.
    const boundScopedImplement =
      harvestImplementCoversCrop(boundEquip, cropId) ||
      harvestImplementCoversCrop(attachment, cropId) ||
      harvestImplementCoversCrop(headerRecord, cropId);
    const catalogScopedImplement = machines.some((entry) =>
      harvestImplementCoversCrop(entry, cropId),
    );
    // Root crops need the bound scoped lifter (or an explicitly bound header); a
    // catalog-wide implement owned elsewhere is not enough. Other crops keep the legacy fallback.
    if (
      headerId === undefined &&
      (machine.headerId ?? machine.configure?.headerId) === undefined &&
      (rootCrop ? !boundScopedImplement : !catalogScopedImplement)
    ) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          operation: order.operation,
          machineId: machine.machineId,
          cropId,
          reason: rootCrop
            ? 'root-crop harvest requires an owned scoped lifter or an explicitly bound header'
            : 'no capable harvest implement for this crop',
          ...(rootCrop ? { enablingTool: 'buy_machine' } : {}),
        },
      };
    }
  }
  // The fleet-wide `fleetCaps` check above is only a catalog diagnostic: a capable
  // machine owned elsewhere cannot legalize an incapable bound unit, which must carry it itself.
  if (
    (order.operation === 'spray' ||
      order.operation === 'harvest' ||
      order.operation === 'haul' ||
      order.operation === 'unload_grain' ||
      order.operation === 'transport_machine') &&
    boundEquip !== undefined &&
    !boundEquip.capabilities.includes(order.operation) &&
    attachment?.capabilities.includes(order.operation) !== true &&
    !(order.operation === 'harvest' && harvestHeaderCapable)
  ) {
    return {
      ok: false,
      code: 'NO_CAPABLE_EQUIPMENT',
      data: { operation: order.operation, machineId: machine.machineId },
    };
  }
  // Irrigation is a self-propelled capability too: a tractor with an operator
  // must not perform an irrigate_run/winterise_irrigation order. The bound
  // machine's own catalog row is authoritative, never a caller-supplied label.
  if (
    (order.operation === 'irrigate_run' ||
      order.operation === 'winterise_irrigation') &&
    boundEquip !== undefined &&
    !boundEquip.capabilities.includes(order.operation)
  ) {
    return {
      ok: false,
      code: 'IMPLEMENT_INCOMPATIBLE',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        reason: `machine lacks ${order.operation} capability`,
      },
    };
  }
  // Every other operation follows the same per-machine rule: a fleet-wide
  // catalog entry never makes an incapable bound unit legal. The machine's own
  // catalog row, or an explicitly attached implement, must carry the job.
  const alreadyBoundGated =
    order.operation === 'till' ||
    order.operation === 'spray' ||
    order.operation === 'harvest' ||
    order.operation === 'haul' ||
    order.operation === 'unload_grain' ||
    order.operation === 'transport_machine' ||
    order.operation === 'irrigate_run' ||
    order.operation === 'winterise_irrigation';
  if (
    !alreadyBoundGated &&
    order.operation !== 'custom_hire' &&
    boundEquip !== undefined &&
    !boundEquip.capabilities.includes(order.operation) &&
    attachment?.capabilities.includes(order.operation) !== true
  ) {
    return {
      ok: false,
      code: 'NO_CAPABLE_EQUIPMENT',
      data: {
        operation: order.operation,
        machineId: machine.machineId,
        enablingTool: 'configure_machine',
      },
    };
  }
  return loaderDiagnostics === undefined
    ? OK_VERDICT
    : { ok: true, code: 'OK', data: loaderDiagnostics };
}
