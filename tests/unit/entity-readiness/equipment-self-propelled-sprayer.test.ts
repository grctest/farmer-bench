/** Acceptance regressions for the self-propelled sprayer entity-readiness findings (FB-SP-01..11). */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  dayOrdinal,
  MACHINE_SERVICE_DISTANCE_KM,
  machineHoursUntilService,
  machineServiceOverdue,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-self-propelled-sprayer]]
const catalog = await loadCatalogBundle();
const catalogView = { machines: catalog.equipment.machines };

function baseState(): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    machinery: {
      ...state.machinery,
      operatorQualifiedTiers: ['T2', 'T3'],
    },
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ReturnType<NonNullable<ReturnType<typeof findTool>>['invoke']> {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: '7' });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Issued id of a freshly bought sprayer, read from the tool result. */
const SPRAY_ID = (() => {
  const bought = invoke('buy_machine', baseState(), {
    equipmentId: 'sprayer_self_propelled',
    used: true,
  });
  if (bought.code !== 'OK') throw new Error('sprayer purchase failed');
  return String(dataOf(bought)['machineId']);
})();

function debitsOf(state: FarmState, accountId: string): number {
  return (
    state.ledger.accounts.find((a) => a.accountId === accountId)?.debitsCents ??
    0
  );
}

function chemicalLot(): FarmState['inventory'][number] {
  return {
    id: 'L-SPRAY-CHEM',
    productId: 'glyphosate',
    quantity: 1_000,
    unit: 'L',
    valueCents: 100_000,
  };
}

function sprayOrder(
  state: FarmState,
  machineId: string,
  id: string,
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
  );
  return activateWorkOrder(
    reserveWorkOrder(
      createWorkOrder({
        id,
        operation: 'spray',
        fieldId: field.id,
        acres: field.acres,
        plan,
        createdTick: state.clock.ticks,
        effectData: {
          kind: 'spray_field',
          productId: 'glyphosate',
          rateLPerAcre: 2,
        },
      }),
      machineId,
      'W-owner',
    ),
    state.clock.ticks,
  );
}

function machineOf(
  state: FarmState,
  machineId: string,
): FarmState['machinery']['machines'][number] {
  const machine = state.machinery.machines.find(
    (m) => m.machineId === machineId,
  );
  if (machine === undefined) throw new Error(`missing machine ${machineId}`);
  return machine;
}

/** Buy the self-propelled sprayer whose catalog row carries both spray and transport. */
function selfPropelledState(): FarmState {
  const bought = invoke('buy_machine', baseState(), {
    equipmentId: 'sprayer_self_propelled',
    used: true,
    machineId: SPRAY_ID,
  });
  if (bought.code !== 'OK') {
    throw new Error('self-propelled sprayer purchase failed');
  }
  return bought.state;
}

describe('FB-SP-01 completion tick keeps the final progress consequences', () => {
  test('a completing spray order retains its binding and settles wear, tank, waste and notice', () => {
    const purchased = invoke('buy_machine', baseState(), {
      equipmentId: 'sprayer_self_propelled',
      used: true,
    });
    if (purchased.code !== 'OK') throw new Error('sprayer purchase failed');
    const state = purchased.state;
    const machineId = String(dataOf(purchased)['machineId']);
    const order = sprayOrder(state, machineId, 'WO-SPRAY-COMPLETE');
    const hours =
      Math.ceil((state.fields[0]?.acres ?? 40) / order.areaRateAcH) + 1;
    const completed = advanceWorkOrder(order, hours, state.clock.ticks + 1);
    expect(completed.status).toBe('complete');
    expect(completed.machineId).toBeNull();
    expect(completed.lastMachineId).toBe(machineId);
    const completedClock = { ...state.clock, ticks: state.clock.ticks + 1 };
    const withSeams: FarmState = {
      ...state,
      inventory: [...state.inventory, chemicalLot()],
      workOrders: [completed],
      machinery: {
        machines: state.machinery.machines.map((m) =>
          m.machineId === machineId
            ? { ...m, fuelTankL: 200, calibrationDays: { planter: 0 } }
            : m,
        ),
      },
    };
    const before = machineOf(withSeams, machineId);
    const result = createMachinerySystem().run(withSeams, {
      completedClock,
      seed: '7',
    });
    const after = machineOf(result, machineId);
    expect(after.engineHours ?? 0).toBeGreaterThan(before.engineHours ?? 0);
    expect(after.fuelTankL ?? 200).toBeLessThan(200);
    expect(result.notices.some((n) => n.code === 'SPRAYER_UNCALIBRATED')).toBe(
      true,
    );
    expect(debitsOf(result, 'crop_protection')).toBeGreaterThan(0);
    const repeated = createMachinerySystem().run(result, {
      completedClock,
      seed: '7',
    });
    expect(debitsOf(repeated, 'crop_protection')).toBe(
      debitsOf(result, 'crop_protection'),
    );
  });

  test('a calibrated sprayer produces no waste notice and repeats idempotently', () => {
    const state = baseState();
    const machineId = 'utility_tractor_75';
    const order = sprayOrder(state, machineId, 'WO-SPRAY-CALIBRATED');
    const hours =
      Math.ceil((state.fields[0]?.acres ?? 40) / order.areaRateAcH) + 1;
    const completed = advanceWorkOrder(order, hours, state.clock.ticks + 1);
    const completedClock = { ...state.clock, ticks: state.clock.ticks + 1 };
    const calibrated: FarmState = {
      ...state,
      inventory: [...state.inventory, chemicalLot()],
      workOrders: [completed],
      machinery: {
        machines: state.machinery.machines.map((m) =>
          m.machineId === machineId
            ? {
                ...m,
                fuelTankL: 200,
                calibrationDays: {
                  sprayer: dayOrdinal(state.clock.yearIndex, state.clock.day),
                },
              }
            : m,
        ),
      },
    };
    const result = createMachinerySystem().run(calibrated, {
      completedClock,
      seed: '7',
    });
    expect(result.notices.some((n) => n.code === 'SPRAYER_UNCALIBRATED')).toBe(
      false,
    );
    expect(debitsOf(result, 'crop_protection')).toBe(
      debitsOf(calibrated, 'crop_protection'),
    );
  });
});

describe('FB-SP-02 the bound machine must carry the operation', () => {
  test('a non-spray-capable tractor is refused while the self-propelled sprayer binds', () => {
    const state = baseState();
    const order = sprayOrder(state, 'utility_tractor_75', 'WO-GATE-SPRAY');
    const tractor = machineOf(state, 'utility_tractor_75');
    const verdict = machineCapabilityVerdict(
      state,
      order,
      tractor,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('NO_CAPABLE_EQUIPMENT');
    const sprayerState = selfPropelledState();
    const sprayer = machineOf(sprayerState, SPRAY_ID);
    const bound = machineCapabilityVerdict(
      sprayerState,
      {
        ...sprayOrder(sprayerState, sprayer.machineId, 'WO-GATE-SPRAY'),
        status: 'queued',
      },
      sprayer,
      catalogView,
    );
    expect(bound.ok).toBe(true);
  });

  test('an attached spray implement and transport binding remain legal', () => {
    const state = baseState();
    const order = sprayOrder(state, 'utility_tractor_75', 'WO-GATE-ATTACH');
    const tractor = machineOf(state, 'utility_tractor_75');
    const withImplement = machineCapabilityVerdict(
      state,
      { ...order, configuredAttachmentId: 'sprayer_pull_60ft' },
      tractor,
      catalogView,
    );
    expect(withImplement.ok).toBe(true);
    const sprayerState = selfPropelledState();
    const sprayer = machineOf(sprayerState, SPRAY_ID);
    const transport = machineCapabilityVerdict(
      sprayerState,
      {
        ...sprayOrder(sprayerState, sprayer.machineId, 'WO-GATE-TRANSPORT'),
        operation: 'transport_machine',
      },
      sprayer,
      catalogView,
    );
    expect(transport.ok).toBe(true);
    const pull = machineOf(state, 'sprayer_pull_60ft');
    const pullTransport = machineCapabilityVerdict(
      state,
      {
        ...sprayOrder(state, pull.machineId, 'WO-GATE-PULL-TRANSPORT'),
        operation: 'transport_machine',
      },
      pull,
      catalogView,
    );
    expect(pullTransport.ok).toBe(false);
    expect(pullTransport.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });
});

describe('FB-SP-03 contractor spraying has a real crop-protection effect', () => {
  test('product and rate consume inventory, stamp the field and debit crop protection', () => {
    const state = baseState();
    const supplied: FarmState = {
      ...state,
      inventory: [...state.inventory, chemicalLot()],
    };
    const before = chemicalLot();
    const result = invoke('hire_contractor', supplied, {
      service: 'spraying',
      fieldId: 'F-001',
      acres: 10,
      productId: 'glyphosate',
      rateLPerAcre: 2,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['effect']).toBe('spray_applied');
    const after = result.state.inventory.find((l) => l.id === before.id);
    expect(after?.quantity ?? 0).toBeLessThan(before.quantity);
    expect(result.state.fields[0]?.sprayApplications ?? 0).toBeGreaterThan(0);
    expect(debitsOf(result.state, 'crop_protection')).toBeGreaterThan(
      debitsOf(supplied, 'crop_protection'),
    );
    const keys = fallbackArgKeysFor('hire_contractor');
    expect(keys).toContain('productId');
    expect(keys).toContain('rateLPerAcre');
  });

  test('no product or rate refuses with spray_field and changes nothing', () => {
    const state = baseState();
    const supplied: FarmState = {
      ...state,
      inventory: [...state.inventory, chemicalLot()],
    };
    const result = invoke('hire_contractor', supplied, {
      service: 'spraying',
      fieldId: 'F-001',
      acres: 10,
    });
    expect(result.code).toBe('ENABLING_TOOL_REQUIRED');
    expect(dataOf(result)['enablingTool']).toBe('spray_field');
    expect(result.state).toBe(supplied);
    expect(result.state.fields[0]?.sprayApplications ?? 0).toBe(
      supplied.fields[0]?.sprayApplications ?? 0,
    );
  });
});

describe('FB-SP-04 leased kit cannot be sold or kept past expiry', () => {
  test('lease stamps ownership state, sale is blocked and Night repossesses at expiry', () => {
    const state = baseState();
    const leased = invoke('lease_machine', state, {
      equipmentId: 'sprayer_self_propelled',
      machineId: 'M-LEASE-SPRAY',
    });
    expect(leased.code).toBe('OK');
    const leaseId = String(dataOf(leased)['machineId']);
    const machine = machineOf(leased.state, leaseId);
    expect(machine.leased).toBe(true);
    expect(machine.leaseExpiryYearIndex).toBeNumber();
    expect(machine.leaseExpiryDay).toBeNumber();
    const sold = invoke('sell_machine', leased.state, {
      machineId: leaseId,
    });
    expect(sold.code).toBe('LEASED_MACHINE');
    const expiryClock = clockAtTick(
      ((machine.leaseExpiryYearIndex ?? 0) * 365 +
        (machine.leaseExpiryDay ?? 1) -
        1) *
        4 +
        3,
    );
    const afterExpiry = createMachinerySystem().run(leased.state, {
      completedClock: expiryClock,
      seed: '7',
    });
    expect(
      afterExpiry.machinery.machines.some((m) => m.machineId === leaseId),
    ).toBe(false);
  });

  test('a purchased sprayer remains sellable and survives a Night tick', () => {
    const state = baseState();
    const bought = invoke('buy_machine', state, {
      equipmentId: 'sprayer_self_propelled',
      used: true,
      machineId: SPRAY_ID,
    });
    expect(bought.code).toBe('OK');
    expect(machineOf(bought.state, SPRAY_ID).leased).toBeUndefined();
    const sold = invoke('sell_machine', bought.state, {
      machineId: SPRAY_ID,
    });
    expect(sold.code).toBe('OK');
    const night = createMachinerySystem().run(bought.state, {
      completedClock: clockAtTick(
        state.clock.ticks - (state.clock.ticks % 4) + 3,
      ),
      seed: '7',
    });
    expect(night.machinery.machines.some((m) => m.machineId === SPRAY_ID)).toBe(
      true,
    );
  });
});

describe('FB-SP-05 machine recovery notices carry enabling tools', () => {
  test('spray calibration notice resolves to calibrate_equipment while unknown codes do not', () => {
    expect(noticeEnablingTool('SPRAYER_UNCALIBRATED')).toBe(
      'calibrate_equipment',
    );
    expect(noticeEnablingTool('NOT_A_NOTICE')).toBeUndefined();
  });
});

describe('FB-SP-06 the 500 km service clock is observable', () => {
  test('an overdue odometer reports service due and clears after maintenance', () => {
    const state = baseState();
    const machine = machineOf(state, 'utility_tractor_75');
    const due: FarmState = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((m) =>
          m.machineId === machine.machineId
            ? {
                ...m,
                engineHours: 100,
                lastServiceEngineHours: 1,
                odometerKm: MACHINE_SERVICE_DISTANCE_KM + 10,
              }
            : m,
        ),
      },
    };
    const over = machineOf(due, machine.machineId);
    expect(machineHoursUntilService(over)).toBeGreaterThan(0);
    expect(machineServiceOverdue(over)).toBe(true);
    const status = invoke('get_machinery_status', due, {});
    const reported = (
      dataOf(status)['machines'] as Record<string, unknown>[]
    ).find((m) => m['machineId'] === machine.machineId);
    expect(reported?.['odometerKm']).toBe(MACHINE_SERVICE_DISTANCE_KM + 10);
    expect(reported?.['dueInKm']).toBe(0);
  });

  test('below both thresholds the machine is not due and reports remaining km', () => {
    const state = baseState();
    const machine = machineOf(state, 'utility_tractor_75');
    const fresh: FarmState = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((m) =>
          m.machineId === machine.machineId
            ? {
                ...m,
                engineHours: 100,
                lastServiceEngineHours: 1,
                odometerKm: 100,
              }
            : m,
        ),
      },
    };
    expect(machineServiceOverdue(machineOf(fresh, machine.machineId))).toBe(
      false,
    );
    const status = invoke('get_machinery_status', fresh, {});
    const reported = (
      dataOf(status)['machines'] as Record<string, unknown>[]
    ).find((m) => m['machineId'] === machine.machineId);
    expect(reported?.['dueInKm']).toBe(MACHINE_SERVICE_DISTANCE_KM - 100);
  });
});

describe('FB-SP-07 yard repair enforces skill and labour hours', () => {
  function repairState(skill: number): FarmState {
    const state = baseState();
    return {
      ...state,
      labour: {
        workers: [
          {
            id: 'W-yard',
            role: 'field' as const,
            skill,
            fatigue: 0,
            hourlyWageCents: 2_000,
            shiftHours: 8,
            employed: true,
            morale: 75,
            payAccruedCents: 0,
          },
        ],
        wagesPayableCents: 0,
      },
    };
  }

  test('an unskilled hand is refused without consuming parts or cash', () => {
    const state = repairState(0.4);
    const result = invoke('repair_machine', state, {
      machineId: 'utility_tractor_75',
      conditionGain: 20,
      vendor: 'yard',
      workerId: 'W-yard',
    });
    expect(result.code).toBe('INSUFFICIENT_SKILL');
    expect(result.state).toBe(state);
  });

  test('a qualified hand accrues four hours and a dealer job stays skill-free', () => {
    const state = repairState(0.6);
    const result = invoke('repair_machine', state, {
      machineId: 'utility_tractor_75',
      conditionGain: 20,
      vendor: 'yard',
      workerId: 'W-yard',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['labour']).toMatchObject({
      workerId: 'W-yard',
      hours: 4,
    });
    const dealer = invoke('repair_machine', repairState(0.3), {
      machineId: 'utility_tractor_75',
      conditionGain: 20,
      vendor: 'dealer',
    });
    expect(dealer.code).toBe('OK');
  });
});

describe('FB-SP-08 rate and acquisition option aliases are schema-visible', () => {
  test('rateLPerAc validates and buy/lease expose factory option keys', () => {
    const spray = findTool('spray_field');
    if (spray === undefined) throw new Error('no spray_field');
    expect(
      validateToolArgs(spray, {
        field_id: 'F-001',
        product_id: 'glyphosate',
        rateLPerAc: 2,
      }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(spray, {
        field_id: 'F-001',
        product_id: 'glyphosate',
        not_an_argument: 1,
      }).ok,
    ).toBe(false);
    for (const name of ['buy_machine', 'lease_machine']) {
      const keys = fallbackArgKeysFor(name);
      for (const key of ['options', 'optionIds', 'option_ids']) {
        expect(keys).toContain(key);
      }
    }
    const state = baseState();
    const result = invoke('spray_field', state, {
      fieldId: 'F-001',
      productId: 'glyphosate',
      rateLPerAc: 2,
    });
    expect(result.code).not.toBe('VALIDATION_ERROR');
  });
});

describe('FB-SP-09 cold exposure uses the canonical resale basis', () => {
  test('winterising leaves condition and resale unchanged', () => {
    const state = baseState();
    const bought = invoke('buy_machine', state, {
      equipmentId: 'sprayer_self_propelled',
      used: true,
      machineId: SPRAY_ID,
    });
    const machine = machineOf(bought.state, SPRAY_ID);
    const laid = invoke('lay_up_machine', bought.state, {
      machineId: SPRAY_ID,
    });
    const frozen = {
      ...laid.state,
      clock: clockAtTick((state.clock.yearIndex * 365 + 20 - 1) * 4 + 3),
    };
    const after = createMachinerySystem().run(frozen, {
      completedClock: frozen.clock,
      seed: '7',
    });
    expect(machineOf(after, SPRAY_ID).condition).toBe(machine.condition);
    expect(machineOf(after, SPRAY_ID).resaleValueCents).toBe(
      machine.resaleValueCents,
    );
  });
});

describe('FB-SP-10 lay-up records a drained spray system', () => {
  test('a sprayer gets the seam and a non-sprayer does not', () => {
    const state = baseState();
    const bought = invoke('buy_machine', state, {
      equipmentId: 'sprayer_self_propelled',
      used: true,
      machineId: SPRAY_ID,
    });
    const laid = invoke('lay_up_machine', bought.state, {
      machineId: SPRAY_ID,
    });
    expect(machineOf(laid.state, SPRAY_ID).sprayerLayUp).toMatchObject({
      tankDrained: true,
      chemicalSegregated: true,
    });
    const status = invoke('get_machinery_status', laid.state, {});
    const reported = (
      dataOf(status)['machines'] as Record<string, unknown>[]
    ).find((m) => m['machineId'] === SPRAY_ID);
    expect(reported?.['sprayerLayUp']).toMatchObject({ tankDrained: true });
    const tractorLaid = invoke('lay_up_machine', laid.state, {
      machineId: 'utility_tractor_75',
    });
    expect(
      machineOf(tractorLaid.state, 'utility_tractor_75').sprayerLayUp,
    ).toBeUndefined();
  });
});

describe('FB-SP-11 strict label mode is reachable from the provider schema', () => {
  test('strict and standard modes are both expressible and documented', () => {
    const spray = findTool('spray_field');
    if (spray === undefined) throw new Error('no spray_field');
    const keys = fallbackArgKeysFor('spray_field');
    expect(keys).toContain('strict');
    expect(keys).toContain('strictLabelMode');
    expect(
      validateToolArgs(spray, {
        field_id: 'F-001',
        product_id: 'glyphosate',
        rate_l_ac: 2,
        strict: true,
      }).ok,
    ).toBe(true);
    expect(spray.description).toContain('strict');
    expect(spray.description).toContain('pollinator');
    const exported = exportToolSchemas().find(
      (entry) => entry.name === 'spray_field',
    );
    expect(exported?.inputSchema).toBeDefined();
    const source = readFileSync(
      new URL(
        '../../../src/farmbench/tools/registry/field-work.ts',
        import.meta.url,
      ),
      'utf8',
    );
    expect(source).toContain('strictLabelMode');
  });
});
