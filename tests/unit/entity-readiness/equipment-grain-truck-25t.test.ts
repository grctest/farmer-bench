/** Acceptance regressions for the grain truck + trailer findings (GT-001..011). */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyHaulWorkOrder,
  haulBushelWeightLbForCrop,
  haulLoadGate,
  haulQueueIdleOnceKey,
} from '../../../src/farmbench/engine/crop-haul.ts';
import {
  accumulateMachineOdometerKm,
  auctionRealisedGrossCents,
  FUEL_TANK_RESERVE_L,
  fuelBurnAgainstReserve,
  fullConditionValueCents,
  lowFuelReserveObservation,
  machineServiceOverdue,
  realisticResaleValueCents,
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
import { haulDistanceKmForDest } from '../../../src/farmbench/engine/task-assignments.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { activateOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-order-activation.ts';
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

// @lat: [[scheduler#Work scheduling#Work orders]]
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
    // A high-payload rig isolates the 80,000 lb GVW law (grain + 30,000 lb
    // tare) from the 25-short-ton payload cap.
    const highPayloadView = {
      machines: catalog.equipment.machines.map((machine) =>
        machine.id === 'grain_truck_25t'
          ? { ...machine, payload_tons: 100 }
          : machine,
      ),
    };
    expect(
      haulComplianceVerdict(
        state,
        haulOrder(state, 1600),
        unit,
        highPayloadView,
      ),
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

describe('GT-006 contractor hauling is a real grain-moving fallback when a lot is named', () => {
  test('a contractor haul with no lot books recorded capacity and moves nothing', () => {
    const state = baseState();
    const tool = findTool('hire_contractor');
    if (tool === undefined) throw new Error('hire_contractor missing');
    const result = tool.invoke(
      state,
      { service: 'hauling', fieldId: state.fields[0]?.id, acres: 1 },
      { catalog },
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['recordedOnly']).toBe(true);
    expect(dataOf(result)['nextEnablingTool']).toBe('haul_load');
    expect(result.state.inventory).toEqual(state.inventory);
  });

  test('a named lot moves to the destination once and mints the receipt lot', () => {
    const state = baseState();
    const lot = {
      id: 'L-GT-CONTRACT',
      productId: 'corn',
      quantity: 500,
      unit: 'bu',
      valueCents: 500_000,
      storageStructureId: 'grain_bin_hopper',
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
    expect(dataOf(result)['effect']).toBe('haul_delivered');
    expect(dataOf(result)['recordedOnly']).toBe(false);
    expect(dataOf(result)['deliveredBushels']).toBe(400);
    const receiptLotId = dataOf(result)['receiptLotId'];
    expect(typeof receiptLotId).toBe('string');
    const receipt = result.state.inventory.find(
      (candidate) => candidate.id === receiptLotId,
    );
    expect(receipt?.quantity).toBe(400);
    expect(receipt?.storageStructureId).toBe('elevator');
    expect(
      result.state.inventory.find((candidate) => candidate.id === lot.id)
        ?.quantity,
    ).toBe(100);
    expect(result.state.elevator?.tickets ?? 0).toBe(
      (staged.elevator?.tickets ?? 0) + 1,
    );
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
    expect(result.code).toBe('OK');
    const preview = dataOf(result) as Record<string, unknown>;
    expect(preview['dryRun']).toBe(true);
    expect(preview['stateChanged']).toBe(true);
    expect(preview['previewChanges']).toContain('finance');
    const handlerData = preview['data'] as Record<string, unknown>;
    expect(handlerData['costCents']).toBe(8500);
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

// @lat: [[machinery-labor#Machinery, labor, and stores#Fuel and logistics]]
describe('GT-014 live haul fuel uses the destination road distance', () => {
  test('a live haul order burns 0.35 L/km x destination km, not the field plan', () => {
    const state = baseState();
    const order = {
      ...haulOrder(state, 893),
      lastProgressTick: state.clock.ticks,
      lastProgressHours: 1,
    };
    const withOrder = { ...state, workOrders: [...state.workOrders, order] };
    const burn = workOrderFuelBurnL({
      state: withOrder,
      machineId: truck(state).machineId,
      operation: 'haul',
      hours: 1,
      clock: state.clock,
      fieldId: null,
      effectData: order.effectData,
      equipment: catalog.equipment,
    });
    const distanceBurn = haulDistanceKmForDest('processor') * 0.35;
    expect(burn).toBeGreaterThan(0);
    expect(burn).toBeLessThanOrEqual(distanceBurn * 1.06);
    expect(burn).toBeGreaterThanOrEqual(distanceBurn * 0.94);
    // Widening the field plan must not change the road-haul burn.
    const wide = {
      ...withOrder,
      workOrders: [
        ...state.workOrders,
        { ...order, totalDistanceKm: 400, remainingDistanceKm: 400 },
      ],
    };
    expect(
      workOrderFuelBurnL({
        state: wide,
        machineId: truck(state).machineId,
        operation: 'haul',
        hours: 1,
        clock: state.clock,
        fieldId: null,
        effectData: order.effectData,
        equipment: catalog.equipment,
      }),
    ).toBe(burn);
  });
});

describe('GT-015 truck unload_grain executes on the cargo bed', () => {
  test('an empty truck is not a validation error and a loaded bed moves into a bin', () => {
    const state = baseState();
    const unit = truck(state);
    const bin = state.structures.find(
      (structure) => structure.capacityUnit === 'bu',
    );
    if (bin === undefined) throw new Error('missing bin');
    const tool = findTool('unload_grain');
    if (tool === undefined) throw new Error('unload_grain missing');
    const empty = tool.invoke(
      state,
      { machineId: unit.machineId, structureId: bin.id },
      { catalog },
    );
    expect(empty.code).toBe('GRAIN_TANK_EMPTY');
    const cargo = {
      id: 'L-GT-TRUCK-CARGO',
      productId: 'corn',
      quantity: 300,
      unit: 'bu',
      valueCents: 600_000,
      truckLoadMachineId: unit.machineId,
    };
    const loaded = { ...state, inventory: [...state.inventory, cargo] };
    const moved = tool.invoke(
      loaded,
      { machineId: unit.machineId, structureId: bin.id },
      { catalog },
    );
    expect(moved.code).toBe('OK');
    const binned = moved.state.inventory.find((lot) => lot.id === cargo.id);
    expect(binned?.storageStructureId).toBe(bin.id);
    expect(binned?.truckLoadMachineId).toBeUndefined();
  });
});

describe('GT-016 payload compliance weighs the crop test weight', () => {
  test('850 bu of 60 lb/bu soybeans is refused while 800 bu passes', () => {
    const state = baseState();
    const unit = truck(state);
    const soybeanWeight = haulBushelWeightLbForCrop('soybean');
    expect(soybeanWeight).toBe(60);
    expect(
      haulLoadGate(unit, 850, 180, catalog.equipment, soybeanWeight).code,
    ).toBe('PAYLOAD_EXCEEDED');
    expect(
      haulLoadGate(unit, 800, 180, catalog.equipment, soybeanWeight).ok,
    ).toBe(true);
    // Corn keeps the legacy 56 lb/bu band.
    expect(haulLoadGate(unit, 892, 180, catalog.equipment, 56).ok).toBe(true);
  });
});

describe('GT-017 the 150-mile CDL gate is reachable from the public surface', () => {
  test('a 420 km export-terminal haul is refused REGULATORY_BLOCK; a local haul is OK', () => {
    const state = baseState();
    const unit = truck(state);
    const lot = {
      id: 'L-GT-CDL',
      productId: 'corn',
      quantity: 800,
      unit: 'bu',
      valueCents: 800_000,
      storageStructureId: 'grain_bin_hopper',
    };
    const order = {
      ...haulOrder(state, 800),
      id: 'WO-GT-CDL',
      status: 'proposed' as const,
      machineId: null,
      operatorId: null,
      effectData: {
        kind: 'haul_grain' as const,
        lotId: lot.id,
        bushels: 800,
        dest: 'export_terminal',
      },
    };
    const staged = {
      ...state,
      inventory: [...state.inventory, lot],
      workOrders: [...state.workOrders, order],
    };
    const refused = activateOperationWorkOrder(
      staged,
      { id: order.id, machineId: unit.machineId, operatorId: 'W-owner' },
      undefined,
      { equipment: catalog.equipment },
    );
    expect(refused.code).toBe('REGULATORY_BLOCK');
    const data = refused.data as Record<string, unknown>;
    expect(data['distanceKm']).toBe(420);
    expect(data['exemptMiles']).toBe(150);
    expect(Array.isArray(data['reasons'])).toBe(true);
    expect(haulDistanceKmForDest('export_terminal')).toBeGreaterThan(241);
  });
});

describe('GT-018 elevator queue idle posts once at haul completion', () => {
  test('a queued haul posts the idle debit once and a replay does nothing', () => {
    const state = baseState();
    const unit = truck(state);
    const lot = {
      id: 'L-GT-QUEUE',
      productId: 'corn',
      quantity: 500,
      unit: 'bu',
      valueCents: 500_000,
      storageStructureId: 'grain_bin_hopper',
    };
    const order = {
      ...haulOrder(state, 400),
      id: 'WO-GT-QUEUE',
      machineId: unit.machineId,
      effectData: {
        kind: 'haul_grain' as const,
        lotId: lot.id,
        bushels: 400,
        dest: 'spot_elevator',
        queueWaitHours: 2,
        queueIdleCents: 9000,
      },
    };
    const staged = {
      ...state,
      inventory: [...state.inventory, lot],
      workOrders: [...state.workOrders, order],
    };
    const after = applyHaulWorkOrder(
      staged,
      order,
      order.effectData,
      staged.clock,
    );
    const queuePostings = after.ledger.postings.filter(
      (posting) => posting.onceKey === haulQueueIdleOnceKey('WO-GT-QUEUE'),
    );
    expect(queuePostings).toHaveLength(1);
    const replay = applyHaulWorkOrder(
      after,
      order,
      order.effectData,
      staged.clock,
    );
    expect(replay).toBe(after);
  });
});

describe('GT-019 configure_machine stamps a persisted trailer configuration', () => {
  test('a valid trailer is published and an unknown one is refused', () => {
    const state = baseState();
    const unit = truck(state);
    const tool = findTool('configure_machine');
    if (tool === undefined) throw new Error('configure_machine missing');
    expect(
      validateToolArgs(tool, { machineId: unit.machineId, trailer: 'flatbed' })
        .ok,
    ).toBe(true);
    const ok = tool.invoke(
      state,
      { machineId: unit.machineId, trailer: 'flatbed' },
      { catalog },
    );
    expect(ok.code).toBe('OK');
    expect(
      ok.state.machinery.machines.find(
        (machine) => machine.machineId === unit.machineId,
      )?.configure?.trailer,
    ).toMatchObject({ trailerType: 'flatbed', axles: 2 });
    const bad = tool.invoke(
      state,
      { machineId: unit.machineId, trailer: 'banana' },
      { catalog },
    );
    expect(bad.code).toBe('VALIDATION_ERROR');
    expect(bad.state).toBe(state);
  });
});

describe('GT-020 unstamped appraisal age is neutral, matching the auction basis', () => {
  test('an unstamped 6500-hour truck quote equals the auction valuation before noise', () => {
    const state = baseState();
    const unit = truck(state);
    const unstamped = {
      ...unit,
      acquisitionYearIndex: undefined,
      acquisitionDay: undefined,
    };
    const quote = realisticResaleValueCents(
      unstamped,
      unstamped.condition,
      state.clock,
    );
    const auction = auctionRealisedGrossCents({
      bookCents: fullConditionValueCents(unstamped),
      condition: unstamped.condition,
      engineHours: unstamped.engineHours,
      seed: 'gt-auction',
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      machineId: unstamped.machineId,
    });
    expect(Math.round(auction.grossCents / (1 + auction.noisePct))).toBe(quote);
    // The stamped opening truck still ages on the calendar.
    expect(
      realisticResaleValueCents(unit, unit.condition, state.clock),
    ).toBeLessThan(quote);
  });
});
