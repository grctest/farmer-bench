/** Acceptance regressions for the grain truck + trailer findings (GT-001..011). */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  accumulateMachineOdometerKm,
  FUEL_TANK_RESERVE_L,
  fuelBurnAgainstReserve,
  lowFuelReserveObservation,
  machineServiceOverdue,
  resolveFactoryOptions,
} from '../../../src/farmbench/engine/machinery.ts';
import { workOrderFuelBurnL } from '../../../src/farmbench/engine/machinery-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  capacityResourcesForState,
  isTruckMachine,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';
import {
  boundTruckSlots,
  haulComplianceVerdict,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { ELEVATOR_RECEIVING_STRUCTURE_ID } from '../../../src/farmbench/engine/state/invariants.ts';
import { haulDistanceKmForDest } from '../../../src/farmbench/engine/task-assignments.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { CANONICAL_TOOL_ERROR_CODES } from '../../../src/farmbench/tools/tool-codes.ts';

const catalog = await loadCatalogBundle();
const truckEquipmentId = 'grain_truck_25t';

/** Opening farm state on a fixed summer day so terrain uplift is neutral. */
function baseState(day = 180) {
  const state = buildStartingState(catalog);
  return { ...state, clock: { ...state.clock, day } };
}

/** The opening-fleet grain truck. */
function truck(state: ReturnType<typeof baseState>) {
  const found = state.machinery.machines.find(
    (machine) => machine.equipmentId === truckEquipmentId,
  );
  if (found === undefined) throw new Error('missing grain truck');
  return found;
}

/** The opening-fleet utility tractor (a non-truck power unit). */
function tractor(state: ReturnType<typeof baseState>) {
  const found = state.machinery.machines.find((machine) =>
    machine.equipmentId?.includes('tractor'),
  );
  if (found === undefined) throw new Error('missing tractor');
  return found;
}

/** Minimal haul work order with a persisted grain effect. */
function haulOrder(state: ReturnType<typeof baseState>, bushels: number) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    id: 'WO-GT-TEST',
    operation: 'haul' as const,
    fieldId: field.id,
    acres: 1,
    machineId: truck(state).machineId,
    operatorId: 'W-owner',
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'active' as const,
    progressPct: 0,
    totalDistanceKm: 100,
    remainingDistanceKm: 100,
    areaRateAcH: 1,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'haul_grain' as const,
      lotId: 'L-GT-TEST',
      bushels,
      dest: 'processor',
    },
  };
}

/** Tool result payload. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Source text for static regressions on wiring/ordering-only fixes. */
function source(relativePath: string): string {
  return readFileSync(
    new URL(`../../../src/farmbench/${relativePath}`, import.meta.url),
    'utf8',
  );
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Fuel and logistics]]
describe('GT-001 catalog distance fuel reaches the haul burn', () => {
  test('a loaded truck haul burns the published 0.35 L/km, not 10 L/h', () => {
    const state = baseState();
    const burn = workOrderFuelBurnL({
      state,
      machineId: truck(state).machineId,
      operation: 'haul',
      hours: 1.25,
      clock: state.clock,
      fieldId: null,
      effectData: haulOrder(state, 893).effectData,
      equipment: catalog.equipment,
    });
    const distanceBurn =
      haulDistanceKmForDest('processor') *
      (catalog.equipment.machines.find((m) => m.id === truckEquipmentId)
        ?.fuel_l_per_km ?? 0);
    expect(burn).toBeGreaterThan(0);
    expect(burn).toBeLessThanOrEqual(distanceBurn * 1.06);
    expect(burn).toBeLessThan(20);
  });

  test('a zero-bushel haul and a truck with no per-km rate take the neutral path', () => {
    const state = baseState();
    expect(
      workOrderFuelBurnL({
        state,
        machineId: truck(state).machineId,
        operation: 'haul',
        hours: 1.25,
        clock: state.clock,
        fieldId: null,
        effectData: haulOrder(state, 0).effectData,
        equipment: catalog.equipment,
      }),
    ).toBe(0);
    const noRate = {
      machines: catalog.equipment.machines.map((machine) =>
        machine.id === truckEquipmentId
          ? { ...machine, fuel_l_per_km: null }
          : machine,
      ),
    };
    const hoursBurn = workOrderFuelBurnL({
      state,
      machineId: truck(state).machineId,
      operation: 'haul',
      hours: 1.25,
      clock: state.clock,
      fieldId: null,
      effectData: haulOrder(state, 893).effectData,
      equipment: noRate,
    });
    expect(hoursBurn).toBeGreaterThan(0);
    expect(hoursBurn).not.toBeCloseTo(14.7, 1);
  });

  test('the tank draw never crosses the 5 L reserve floor', () => {
    const draw = fuelBurnAgainstReserve(300, 900);
    expect(draw.tankAfterL).toBe(FUEL_TANK_RESERVE_L);
    expect(draw.dry).toBe(true);
    expect(fuelBurnAgainstReserve(300, 35).tankAfterL).toBe(265);
  });
});

// @lat: [[scheduler#Scheduler#Work-order binding]]
describe('GT-002 GVW, spring axle and payload are live haul gates', () => {
  test('a 25-ton July load is compliant; March, GVW and payload breaches are specific', () => {
    const state = baseState();
    const unit = truck(state);
    const catalogView = { machines: catalog.equipment.machines };
    expect(
      haulComplianceVerdict(state, haulOrder(state, 890), unit, catalogView),
    ).toMatchObject({ ok: true, code: 'OK' });
    expect(
      haulComplianceVerdict(
        { ...state, clock: { ...state.clock, day: 60 } },
        haulOrder(state, 893),
        unit,
        catalogView,
      ),
    ).toMatchObject({ ok: false, code: 'AXLE_FROST_LIMIT' });
    expect(
      haulComplianceVerdict(state, haulOrder(state, 1600), unit, catalogView),
    ).toMatchObject({ ok: false, code: 'GVW_BREACH' });
    expect(
      haulComplianceVerdict(state, haulOrder(state, 950), unit, catalogView),
    ).toMatchObject({ ok: false, code: 'PAYLOAD_EXCEEDED' });
  });

  test('the rejection codes are canonical tool codes', () => {
    expect(CANONICAL_TOOL_ERROR_CODES).toContain('GVW_BREACH');
    expect(CANONICAL_TOOL_ERROR_CODES).toContain('AXLE_FROST_LIMIT');
    expect(CANONICAL_TOOL_ERROR_CODES).toContain('PAYLOAD_EXCEEDED');
  });
});

describe('GT-003 both service intervals are live', () => {
  test('499 km with service hours left is not due; 500 km is', () => {
    const unit = truck(baseState());
    const near = {
      ...unit,
      engineHours: 20,
      lastServiceEngineHours: 0,
      odometerKm: 499,
    };
    expect(machineServiceOverdue(near)).toBe(false);
    expect(machineServiceOverdue({ ...near, odometerKm: 500 })).toBe(true);
    expect(accumulateMachineOdometerKm(near, 0)).toBe(near);
    expect(accumulateMachineOdometerKm(near, 2).odometerKm).toBe(519);
  });
});

describe('GT-004 binding checks the bound machine, not the fleet', () => {
  test('the truck binds to haul; an explicitly bound tractor is refused', () => {
    const state = baseState();
    const order = haulOrder(state, 500);
    const catalogView = { machines: catalog.equipment.machines };
    expect(
      machineCapabilityVerdict(state, order, truck(state), catalogView),
    ).toMatchObject({ ok: true });
    expect(
      machineCapabilityVerdict(state, order, tractor(state), catalogView),
    ).toMatchObject({ ok: false, code: 'NO_CAPABLE_EQUIPMENT' });
  });
});

describe('GT-005 failed work-order creation keeps the delivery booking', () => {
  test('the create call precedes and gates the booking consumption', () => {
    const text = source('tools/registry/logistics.ts');
    const createAt = text.indexOf('createOperationWorkOrder(');
    const bookedAt = text.indexOf('const bookedState = { ...result.state');
    expect(createAt).toBeGreaterThan(-1);
    expect(bookedAt).toBeGreaterThan(createAt);
    expect(text).toContain("if (result.code !== 'OK') return result;");
  });
});

describe('GT-006 contractor hauling moves a booked grain lot', () => {
  test('a contractor haul with no lot is refused without cash mutation', () => {
    const state = baseState();
    const tool = findTool('hire_contractor');
    if (tool === undefined) throw new Error('hire_contractor missing');
    const result = tool.invoke(
      state,
      { service: 'hauling', fieldId: state.fields[0]?.id, acres: 1 },
      { catalog },
    );
    expect(result.code).toBe('ENABLING_TOOL_REQUIRED');
    expect(dataOf(result)['enablingTool']).toBe('schedule_delivery');
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('a booked contractor lot moves into elevator receiving and posts one ticket', () => {
    const state = baseState();
    const lot = {
      id: 'L-GT-CONTRACT',
      productId: 'corn',
      quantity: 500,
      unit: 'bu',
      valueCents: 500_000,
      storageStructureId: 'BIN-1',
    };
    const staged = { ...state, inventory: [...state.inventory, lot] };
    const tool = findTool('hire_contractor');
    if (tool === undefined) throw new Error('hire_contractor missing');
    const result = tool.invoke(
      staged,
      {
        service: 'hauling',
        fieldId: state.fields[0]?.id,
        acres: 5,
        lotId: lot.id,
        bushels: 400,
        dest: 'elevator',
      },
      { catalog },
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['effect']).toBe('grain_hauled');
    const received = result.state.inventory.find(
      (candidate) => candidate.id === 'L-WO-CONTRACTOR-HAUL-ELEV',
    );
    expect(received?.quantity).toBe(400);
    expect(received?.storageStructureId).toBe(ELEVATOR_RECEIVING_STRUCTURE_ID);
    expect(result.state.elevator?.tickets).toBe(
      (staged.elevator?.tickets ?? 0) + 1,
    );
    expect(
      result.state.inventory.find((candidate) => candidate.id === lot.id)
        ?.quantity,
    ).toBe(100);
  });
});

// @lat: [[machinery-labor#Machinery, labor, and stores#Fuel and logistics]]
describe('GT-007 observation fuel view reads the real tank seams', () => {
  test('a full tank maps to 300/5 and is not low; a 5 L tank is low', () => {
    const full = lowFuelReserveObservation({ fuelTankL: 300 });
    expect(full.fuelTankL).toBe(300);
    expect(full.reserveL).toBe(FUEL_TANK_RESERVE_L);
    expect(full.lowReserve).toBe(false);
    expect(full.alertCode).toBeNull();
    const empty = lowFuelReserveObservation({ fuelTankL: 5 });
    expect(empty.usableL).toBe(0);
    expect(empty.lowReserve).toBe(true);
    expect(empty.alertCode).toBe('FUEL_RESERVE_LOW');
  });

  test('buildObservation counts low reserve from the real flag, not 0 <= reserve', () => {
    const text = source('engine/observe.ts');
    expect(text).toContain('lowFuelReserveObservation(machine)');
    expect(text).toMatch(
      /lowReserveCount: fuelReserveByMachine\.filter\(\(row\) => row\.lowReserve\)\s*\.length/,
    );
    expect(text).not.toContain('row.fuelL <= row.reserveL');
  });
});

describe('GT-008 lay_up_machine exposes aliases and a real dry run', () => {
  test('a dry run previews the cost without stamping the seam', () => {
    const state = baseState();
    const tool = findTool('lay_up_machine');
    if (tool === undefined) throw new Error('lay_up_machine missing');
    expect(
      validateToolArgs(tool, { machine_id: 'M-any', dry_run: true }).ok,
    ).toBe(true);
    const result = tool.invoke(
      state,
      { machine_id: truck(state).machineId, dry_run: true },
      { catalog },
    );
    expect(result.code).toBe('PREVIEW_ONLY');
    const preview = dataOf(result)['data'] as Record<string, unknown>;
    expect(preview['costCents']).toBe(8500);
    expect(preview['dryRun']).toBe(true);
    expect(result.state).toBe(state);
  });

  test('an unknown key is still rejected by the closed schema', () => {
    const tool = findTool('lay_up_machine');
    if (tool === undefined) throw new Error('lay_up_machine missing');
    expect(
      validateToolArgs(tool, { machine_id: 'M-any', nonsense: 1 }).ok,
    ).toBe(false);
  });
});

describe('GT-009 status publishes catalog payload, not a caller label', () => {
  test('the truck reports 25 t from the catalog and a tractor reports null', () => {
    const state = baseState();
    const tool = findTool('get_machinery_status');
    if (tool === undefined) throw new Error('get_machinery_status missing');
    expect(
      validateToolArgs(tool, { machineId: truck(state).machineId }).ok,
    ).toBe(true);
    const result = tool.invoke(
      state,
      { machineId: truck(state).machineId },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const rows = (dataOf(result)['machines'] ?? []) as {
      readonly machineId: string;
      readonly payloadTons: number | null;
    }[];
    expect(
      rows.find((row) => row.machineId === truck(state).machineId)?.payloadTons,
    ).toBe(25);
    expect(
      rows.find((row) => row.machineId === tractor(state).machineId)
        ?.payloadTons ?? null,
    ).toBeNull();
  });
});

describe('GT-010 truck slots follow the serviceable truck fleet', () => {
  test('one serviceable truck is one slot; an out-of-service truck is none', () => {
    const state = baseState();
    const unit = truck(state);
    expect(isTruckMachine(unit, state.clock.yearIndex, state.clock.day)).toBe(
      true,
    );
    expect(capacityResourcesForState(state).trucks).toBe(1);
    const grounded = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === unit.machineId
            ? { ...machine, outOfService: true }
            : machine,
        ),
      },
    };
    expect(isTruckMachine(unit, 0, 1)).toBe(true);
    expect(capacityResourcesForState(grounded).trucks).toBe(0);
    const bound = haulOrder(grounded, 500);
    expect(boundTruckSlots([bound], grounded)).toBe(0);
    expect(boundTruckSlots([bound], state)).toBe(1);
  });
});

describe('GT-011 buy/lease factory options are admitted by schemas', () => {
  test('option arrays validate and unknown option ids still throw', () => {
    for (const name of ['buy_machine', 'lease_machine']) {
      const tool = findTool(name);
      if (tool === undefined) throw new Error(`${name} missing`);
      expect(
        validateToolArgs(tool, {
          equipmentId: truckEquipmentId,
          options: ['guidance_rtk_kit'],
        }).ok,
      ).toBe(true);
      expect(
        validateToolArgs(tool, {
          equipmentId: truckEquipmentId,
          optionIds: ['guidance_rtk_kit'],
        }).ok,
      ).toBe(true);
    }
    expect(() => resolveFactoryOptions(['not_an_option'])).toThrow(
      /unknown factory option/,
    );
  });
});

/** Type-shape guard for the shared work-order seam used by the haul tests. */
test('GT-013 haul orders keep the persisted distance seam typed', () => {
  const order: WorkOrderState = haulOrder(baseState(), 100);
  expect(order.totalDistanceKm).toBe(100);
});
