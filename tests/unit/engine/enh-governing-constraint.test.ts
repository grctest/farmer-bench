/**
 * Governing-constraint authority: the label for a work order comes from the
 * same machine-capability verdict and slot formula dispatch runs, never from a
 * caller or a UI guess.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  availableSlotsFor,
  capacityResourcesForState,
  capacityTruthView,
  type GoverningConstraintKind,
  governingConstraintForWorkOrder,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  createWorkOrder,
  type WorkOrderOperation,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const capabilityCatalog = {
  machines: catalog.equipment.machines,
  crops: catalog.crops,
};
const base = buildStartingState(catalog);
const fieldId = base.fields[0]?.id ?? 'F-001';

function machineFor(
  equipmentId: string,
  patch: Partial<MachineState> = {},
): MachineState {
  return {
    machineId: equipmentId,
    equipmentId,
    condition: 100,
    engineHours: null,
    resaleValueCents: 0,
    winterDiesel: true,
    ...patch,
  };
}

function withMachines(...machines: MachineState[]): FarmState {
  return { ...base, workOrders: [], machinery: { machines } };
}

function orderFor(
  operation: WorkOrderOperation,
  extra: Partial<WorkOrderState> = {},
): WorkOrderState {
  const plan = planOperation(
    { acres: 10, widthM: 200, lengthM: 1_600 },
    { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
  );
  return {
    ...createWorkOrder({
      id: `WO-GOV-${operation}`,
      operation,
      fieldId,
      acres: 10,
      plan,
      createdTick: 0,
    }),
    ...extra,
  };
}

function constraintFor(
  state: FarmState,
  order: WorkOrderState,
  machine: MachineState,
  resources = capacityResourcesForState(state),
) {
  const verdict = machineCapabilityVerdict(
    state,
    order,
    machine,
    capabilityCatalog,
  );
  return {
    verdict,
    constraint: governingConstraintForWorkOrder(
      state,
      order,
      resources,
      verdict,
    ),
  };
}

// @lat: [[unit-engine#Engine unit tests#Governing constraint authority]]
describe('governing constraint authority', () => {
  test('implement: the configured implement cannot perform the operation', () => {
    const machine = machineFor('utility_tractor_75', {
      attachmentId: 'mulcher',
    });
    const state = withMachines(machine);
    const order = orderFor('roll', {
      machineId: machine.machineId,
      configuredAttachmentId: 'mulcher',
    });
    const { verdict, constraint } = constraintFor(state, order, machine);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(constraint.kind).toBe('implement');
    expect(constraint.limitingValue).toBe('mulcher');
    expect(constraint.detail).toBe(verdict.data.reason ?? '');
  });

  test('tractor: the power unit cannot pull the implement', () => {
    const machine = machineFor('utility_tractor_75');
    const state = withMachines(machine);
    const order = orderFor('plant', {
      machineId: machine.machineId,
      configuredAttachmentId: 'planter_16row',
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 20,
        seedUnit: 'lb',
        populationFactor: 1,
      },
    });
    const { verdict, constraint } = constraintFor(state, order, machine);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(verdict.data.reason).toContain('hp');
    expect(constraint.kind).toBe('tractor');
    expect(constraint.limitingValue).toBe(75);
  });

  test('crop-scope: the bound forage implement does not cover the crop', () => {
    const machine = machineFor('utility_tractor_75', {
      attachmentId: 'forage_cutter',
    });
    const state = withMachines(machine);
    const order = orderFor('mow_forage', {
      machineId: machine.machineId,
      configuredAttachmentId: 'forage_cutter',
      effectData: {
        kind: 'forage_field',
        operation: 'mow_forage',
        cropId: 'corn',
      },
    });
    const { verdict, constraint } = constraintFor(state, order, machine);
    expect(verdict.code).toBe('CROP_SCOPE_MISMATCH');
    expect(constraint.kind).toBe('crop-scope');
    expect(constraint.limitingValue).toBe('corn');
  });

  test('fuel-buffer: the onboard tank is at the engine reserve', () => {
    const machine = machineFor('utility_tractor_75', { fuelTankL: 3 });
    const state = withMachines(machine);
    const order = orderFor('mulch', { machineId: machine.machineId });
    const { verdict, constraint } = constraintFor(state, order, machine);
    expect(verdict.code).toBe('FUEL_EMPTY');
    expect(constraint.kind).toBe('fuel-buffer');
    expect(constraint.limitingValue).toBe(3);
    expect(constraint.detail).toContain('reserve');
  });

  test('crew: the crew-slot term is the smaller bound', () => {
    const truck = base.machinery.machines.find((candidate) =>
      candidate.equipmentId?.startsWith('grain_truck'),
    );
    if (truck === undefined) throw new Error('starting fleet has no truck');
    const truckMachine = { ...truck, winterDiesel: true };
    const state = withMachines(truckMachine);
    const order = orderFor('haul', { machineId: truckMachine.machineId });
    const resources = { ...capacityResourcesForState(state), crew: 0 };
    const { verdict, constraint } = constraintFor(
      state,
      order,
      truckMachine,
      resources,
    );
    expect(verdict.ok).toBe(true);
    expect(constraint.kind).toBe('crew');
    expect(constraint.limitingValue).toBe(0);
    expect(availableSlotsFor(resources, 0, 0, resources.crew)).toBe(0);
  });

  test('machine: the machine-slot term is the smaller bound', () => {
    const truck = base.machinery.machines.find((candidate) =>
      candidate.equipmentId?.startsWith('grain_truck'),
    );
    if (truck === undefined) throw new Error('starting fleet has no truck');
    const truckMachine = { ...truck, winterDiesel: true };
    const state = withMachines(truckMachine);
    const order = orderFor('haul', { machineId: truckMachine.machineId });
    const resources = { ...capacityResourcesForState(state), machines: 0 };
    const { verdict, constraint } = constraintFor(
      state,
      order,
      truckMachine,
      resources,
    );
    expect(verdict.ok).toBe(true);
    expect(constraint.kind).toBe('machine');
    expect(constraint.limitingValue).toBe(0);
    expect(availableSlotsFor(resources, 0, 0, resources.crew)).toBe(0);
  });

  test('implement pace: a healthy bound implement governs the field rate', () => {
    const machine = machineFor('utility_tractor_75', {
      attachmentId: 'roller',
    });
    const state = withMachines(machine);
    const order = orderFor('roll', {
      machineId: machine.machineId,
      configuredAttachmentId: 'roller',
    });
    const { verdict, constraint } = constraintFor(state, order, machine);
    expect(verdict.ok).toBe(true);
    expect(constraint.kind).toBe('implement');
    expect(constraint.limitingValue).toBe(order.areaRateAcH);
  });

  test('capacityTruthView publishes the same constraint dispatch resolves', () => {
    const truck = base.machinery.machines.find((candidate) =>
      candidate.equipmentId?.startsWith('grain_truck'),
    );
    if (truck === undefined) throw new Error('starting fleet has no truck');
    const truckMachine = { ...truck, winterDiesel: true };
    const state = withMachines(truckMachine);
    const order = orderFor('haul', { machineId: truckMachine.machineId });
    const verdict = machineCapabilityVerdict(
      state,
      order,
      truckMachine,
      capabilityCatalog,
    );
    const view = capacityTruthView(state, catalog.equipment, {
      order,
      verdict,
    });
    expect(view.governingConstraint).toBeDefined();
    const resources = capacityResourcesForState(state);
    expect(availableSlotsFor(resources, 0, 0, view.slots)).toBe(
      view.dispatchSlots,
    );
    expect(view.governingConstraint?.kind).toBe('machine');
    expect(view.governingConstraint?.limitingValue).toBe(view.dispatchSlots);
  });

  test('every published kind is one of the closed set', () => {
    const kinds: readonly GoverningConstraintKind[] = [
      'implement',
      'tractor',
      'crop-scope',
      'fuel-buffer',
      'crew',
      'machine',
    ];
    const machine = machineFor('utility_tractor_75', { fuelTankL: 3 });
    const state = withMachines(machine);
    const order = orderFor('mulch', { machineId: machine.machineId });
    const { constraint } = constraintFor(state, order, machine);
    expect(kinds).toContain(constraint.kind);
  });
});
