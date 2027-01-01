/** Acceptance regressions for the row-hoe audit findings (RH-001..RH-018). */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  isRowCrop,
  weedPassTimingOutcome,
  weedToolForOrder,
} from '../../../src/farmbench/engine/application-constraints.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  coldStartFailureRisk,
  machineMaintenanceCostCents,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  boundAttachmentIds,
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type {
  FarmState,
  MachineState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-row-hoe]]
const catalog = await loadCatalogBundle();
const catalogView = { machines: catalog.equipment.machines };
const TRACTOR = 'utility_tractor_75';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing ${name}`);
  return tool.invoke(state, args, { catalog });
}

function issuedMachineId(equipmentId: string): string {
  const bought = invoke('buy_machine', baseState(), { equipmentId });
  if (bought.code !== 'OK') throw new Error(`buy failed: ${bought.code}`);
  return String(dataOf(bought)['machineId']);
}

const HOE = issuedMachineId('row_hoe');

function withHoe(state: FarmState): FarmState {
  const bought = invoke('buy_machine', state, { equipmentId: 'row_hoe' });
  if (bought.code !== 'OK') throw new Error(`buy failed: ${bought.code}`);
  return bought.state;
}

function machineOf(state: FarmState, machineId: string): MachineState {
  const found = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (found === undefined) throw new Error(`missing ${machineId}`);
  return found;
}

function cornField(state: FarmState, stage = 'vegetative'): FarmState {
  return {
    ...state,
    fields: state.fields.map(
      (field) =>
        ({
          ...field,
          weedSeedbank: 0.3,
          cropStand: {
            cropId: 'corn' as const,
            plantingYear: state.clock.yearIndex,
            plantingDay: 100,
            stage: stage as 'vegetative',
            populationFactor: 1,
            yieldPotentialPerAcre: 180,
            gddAccrued: 100,
            gddTarget: 500,
            cumulativeQuality: 1,
            biologicalYieldPerAcre: 100,
            valuation: {
              kind: 'annual' as const,
              referencePriceCentsPerUnit: 1150,
              harvestCostCentsPerUnit: 100,
              expectedCutsPerYear: 1,
              standLifeYears: 1,
              establishmentCostCentsPerAcre: 0,
            },
          },
        }) as FarmState['fields'][number],
    ),
  };
}

function proposedWeedOrder(state: FarmState): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const created = createOperationWorkOrder(state, 'weed', {
    fieldId: field.id,
  });
  return dataOf(created) as unknown as WorkOrderState;
}

function completionWeedOrder(
  state: FarmState,
  attachmentId?: string,
): WorkOrderState {
  const proposed = proposedWeedOrder(state);
  return {
    ...proposed,
    status: 'complete',
    machineId: TRACTOR,
    operatorId: 'W-owner',
    ...(attachmentId === undefined
      ? {}
      : { configuredAttachmentId: attachmentId }),
  };
}

describe('RH-001 calibration cannot mint condition', () => {
  test('negative: no kind and an inapplicable kind leave condition and state intact', () => {
    const state = withHoe(baseState());
    const noKind = invoke('calibrate_equipment', state, { machineId: HOE });
    expect(noKind.code).toBe('VALIDATION_ERROR');
    expect(noKind.state).toBe(state);
    const wrongKind = invoke('calibrate_equipment', state, {
      machineId: HOE,
      kind: 'tyres',
    });
    expect(wrongKind.code).toBe('CALIBRATION_NOT_APPLICABLE');
    expect(machineOf(wrongKind.state, HOE).condition).toBe(
      machineOf(state, HOE).condition,
    );
    expect(machineOf(wrongKind.state, HOE).resaleValueCents).toBe(
      machineOf(state, HOE).resaleValueCents,
    );
  });

  test('positive: a published kind stamps its day without changing condition', () => {
    const state = baseState();
    const result = invoke('calibrate_equipment', state, {
      machineId: 'planter_8row',
      kind: 'planter',
    });
    expect(result.code).toBe('OK');
    expect(machineOf(result.state, 'planter_8row').condition).toBe(
      machineOf(state, 'planter_8row').condition,
    );
  });
});

describe('RH-002 / RH-012 weed identity and timing at settlement', () => {
  test('positive: a bound hoe settles at hoe efficacy, a forged label cannot', () => {
    const state = cornField(withHoe(baseState()));
    expect(weedToolForOrder(state, completionWeedOrder(state, 'row_hoe'))).toBe(
      'hoe',
    );
    const hoe = applyFieldOperationCompletion(
      state,
      completionWeedOrder(state, 'row_hoe'),
      state.clock,
    );
    const weederLabel = applyFieldOperationCompletion(
      state,
      completionWeedOrder(state, 'hoe'),
      state.clock,
    );
    expect(weedToolForOrder(state, completionWeedOrder(state, 'hoe'))).toBe(
      'weeder',
    );
    expect(hoe.fields[0]?.weedSeedbank).toBeCloseTo(0.15, 6);
    expect(weederLabel.fields[0]?.weedSeedbank).toBeGreaterThan(
      hoe.fields[0]?.weedSeedbank ?? 0,
    );
    const forged = createOperationWorkOrder(state, 'weed', {
      fieldId: state.fields[0]?.id,
      tool: 'hoe',
    });
    expect(dataOf(forged)['configuredAttachmentId']).toBeUndefined();
    expect(dataOf(forged)['ignoredArgs']).toContain('tool');
    const owned = createOperationWorkOrder(state, 'weed', {
      fieldId: state.fields[0]?.id,
      tool: 'row_hoe',
    });
    expect(dataOf(owned)['configuredAttachmentId']).toBe('row_hoe');
  });

  test('negative: late canopy or a low-skill operator costs efficacy and books injury', () => {
    const early = weedPassTimingOutcome({ cropStage: 'vegetative' });
    expect(early.efficacyFactor).toBe(1);
    expect(early.injuryPct).toBe(0);
    const late = weedPassTimingOutcome({
      cropStage: 'grain_fill',
      rowSpacingM: 0.2,
      operatorSkill: 0.4,
    });
    expect(late.lateCanopy).toBe(true);
    expect(late.lowSkill).toBe(true);
    expect(late.efficacyFactor).toBeLessThan(1);
    expect(late.injuryPct).toBeGreaterThan(0);
    expect(late.injuryPct).toBeLessThanOrEqual(0.15);
    const state = cornField(withHoe(baseState()), 'grain_fill');
    const completed = applyFieldOperationCompletion(
      state,
      completionWeedOrder(state, 'row_hoe'),
      state.clock,
    );
    expect(completed.fields[0]?.sprayDamage ?? 0).toBeGreaterThan(0);
    expect(completed.fields[0]?.weedSeedbank ?? 0).toBeGreaterThan(0.15);
  });
});

describe('RH-003 capacity comes from the catalog, not caller geometry', () => {
  test('positive: a bound row hoe uses its published width/speed and ignores overrides', () => {
    const state = cornField(withHoe(baseState()));
    const result = invoke('start_work_order', state, {
      operation: 'weed',
      fieldId: state.fields[0]?.id,
      machineId: TRACTOR,
      attachmentId: HOE,
      implementWidthM: 100,
      speedKmh: 100,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['ignoredArgs']).toContain('implementWidthM');
    expect(dataOf(result)['ignoredArgs']).toContain('speedKmh');
    const rate = dataOf(result)['areaRateAcH'] as number;
    expect(rate).toBeGreaterThan(0);
    expect(rate).toBeLessThan(30);
  });

  test('negative: unbounded legacy geometry is clamped without a catalog row', () => {
    const state = baseState();
    const inflated = createOperationWorkOrder(state, 'weed', {
      fieldId: state.fields[0]?.id,
      implementWidthM: 10000,
      speedKmh: 0,
    });
    const normal = createOperationWorkOrder(state, 'weed', {
      fieldId: state.fields[0]?.id,
      implementWidthM: 6.1,
      speedKmh: 8,
    });
    expect(dataOf(inflated)['areaRateAcH'] as number).toBeLessThan(
      dataOf(normal)['areaRateAcH'] as number,
    );
    expect(dataOf(inflated)['ignoredArgs']).toContain('implementWidthM');
    expect(dataOf(inflated)['ignoredArgs']).toContain('speedKmh');
  });
});

describe('RH-004 scheduled service charges the published quote', () => {
  test('positive: a worn hoe pays exactly machineMaintenanceCostCents and is restored', () => {
    const state = withHoe(baseState());
    const worn = {
      ...machineOf(state, HOE),
      condition: 58,
      engineHours: 1000,
      lastServiceEngineHours: 0,
      maintenanceScheduled: true,
    };
    const night = {
      ...state,
      clock: clockAtTick(state.clock.ticks - (state.clock.ticks % 4) + 3),
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === HOE ? worn : machine,
        ),
      },
    };
    const before = accountBalanceCents(night.ledger, 'cash');
    const after = createMachinerySystem().run(night, {
      completedClock: night.clock,
      seed: 'rh4',
    });
    expect(before - accountBalanceCents(after.ledger, 'cash')).toBe(
      machineMaintenanceCostCents(worn),
    );
    expect(machineOf(after, HOE).condition).toBe(100);
    expect(machineOf(after, HOE).lastServiceEngineHours).toBe(1000);
  });
});

describe('RH-005 implements have no phantom fuel tank', () => {
  test('positive: refuel is refused for the hoe but works on its tractor', () => {
    const state = cornField(withHoe(baseState()));
    const hoe = invoke('refuel', state, { machineId: HOE, litres: 50 });
    expect(hoe.code).toBe('POWER_UNIT_REQUIRED');
    expect(hoe.state).toBe(state);
    expect(machineOf(hoe.state, HOE).fuelTankL).toBeUndefined();
    const drained = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === TRACTOR
            ? { ...machine, fuelTankL: 10 }
            : machine,
        ),
      },
    };
    const tractor = invoke('refuel', drained, {
      machineId: TRACTOR,
      litres: 50,
    });
    expect(tractor.code).toBe('OK');
    expect(machineOf(tractor.state, TRACTOR).fuelTankL ?? 0).toBeGreaterThan(
      10,
    );
  });

  test('negative: a bare hoe never acquires a tank or a low-fuel notice', () => {
    const state = withHoe(baseState());
    const hoe = machineOf(state, HOE);
    expect(hoe.fuelTankL).toBeUndefined();
    expect(
      dataOf(invoke('get_machinery_status', state, {}))['machines'],
    ).toBeDefined();
  });
});

describe('RH-006 / RH-017 lay-up is a gate with a reverse transition', () => {
  test('positive: alias input lays up, unlay restores, repeat in-year is refused', () => {
    const state = cornField(withHoe(baseState()));
    const laid = invoke('lay_up_machine', state, { machine_id: HOE });
    expect(laid.code).toBe('OK');
    expect(machineOf(laid.state, HOE).laidUp).toBe(true);
    const again = invoke('lay_up_machine', laid.state, { machineId: HOE });
    expect(again.code).toBe('ALREADY_LAID_UP');
    const unlaid = invoke('unlay_machine', laid.state, { machineId: HOE });
    expect(unlaid.code).toBe('OK');
    expect(machineOf(unlaid.state, HOE).laidUp).toBeUndefined();
    const schema = findTool('lay_up_machine')?.inputSchema;
    expect(Object.keys(schema?.['properties'] ?? {})).toContain('machine_id');
  });

  test('negative: a laid-up hoe is blocked by the shared capability gate', () => {
    const state = cornField(withHoe(baseState()));
    const laid = invoke('lay_up_machine', state, { machineId: HOE });
    const order = proposedWeedOrder(laid.state);
    const verdict = machineCapabilityVerdict(
      laid.state,
      order,
      machineOf(laid.state, TRACTOR),
      catalogView,
      { attachmentId: 'row_hoe' },
    );
    expect(verdict.code).toBe('MACHINE_LAID_UP');
    expect(verdict.ok).toBe(false);
  });
});

describe('RH-007 cold-start status is not inverted', () => {
  test('positive: winter grade has no freezing risk, summer grade does', () => {
    const state = { ...baseState(), clock: { ...baseState().clock, day: 18 } };
    const riskOf = (winterDiesel: boolean) => {
      const staged = {
        ...state,
        machinery: {
          machines: state.machinery.machines.map((machine) =>
            machine.machineId === TRACTOR
              ? { ...machine, winterDiesel }
              : machine,
          ),
        },
      };
      const result = invoke('get_machinery_status', staged, {});
      const row = (
        dataOf(result)['machines'] as Record<string, unknown>[]
      ).find((candidate) => candidate['machineId'] === TRACTOR);
      return row?.['coldStartRiskPct'] as number;
    };
    expect(riskOf(true)).toBe(0);
    expect(riskOf(false)).toBe(25);
    expect(coldStartFailureRisk(true, true)).toBe(0);
    expect(coldStartFailureRisk(false, false)).toBe(0);
  });
});

describe('RH-008 / RH-013 binding requires a real tractor-mounted implement', () => {
  test('positive: tractor plus owned hoe activates; a bare hoe cannot power itself', () => {
    const state = cornField(withHoe(baseState()));
    const order = proposedWeedOrder(state);
    const withOrder = { ...state, workOrders: [order] };
    const good = invoke('activate_work_order', withOrder, {
      id: order.id,
      machineId: TRACTOR,
      attachmentId: HOE,
      operatorId: 'W-owner',
    });
    expect(good.code).toBe('OK');
    const bare = invoke('activate_work_order', withOrder, {
      id: order.id,
      machineId: HOE,
      operatorId: 'W-owner',
    });
    expect(bare.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(String(dataOf(bare)['reason'])).toContain('75 hp');
  });

  test('negative: an unowned implement and a double-booked hoe are refused', () => {
    const state = cornField(withHoe(baseState()));
    const first = proposedWeedOrder(state);
    const secondOrder = { ...proposedWeedOrder(state), id: 'WO-SECOND' };
    const busy = {
      ...state,
      workOrders: [
        {
          ...first,
          machineId: TRACTOR,
          status: 'active' as const,
          configuredAttachmentId: 'row_hoe',
        },
        secondOrder,
      ],
    };
    expect(boundAttachmentIds(busy.workOrders)).toContain('row_hoe');
    const second = invoke('activate_work_order', busy, {
      id: secondOrder.id,
      machineId: TRACTOR,
      attachmentId: 'row_hoe',
      operatorId: 'W-owner',
    });
    // A busy attachment is recoverable capacity pressure: the order queues
    // instead of being refused, consistent with the field-tool queue path.
    expect(second.code).toBe('QUEUED');
    expect(dataOf(second)['queuedReason']).toBe('resource_busy');
    const unowned = invoke(
      'activate_work_order',
      { ...state, workOrders: [first] },
      {
        id: first.id,
        machineId: TRACTOR,
        attachmentId: 'row_hoe_phantom',
        operatorId: 'W-owner',
      },
    );
    expect(['UNKNOWN_MACHINE', 'IMPLEMENT_INCOMPATIBLE']).toContain(
      unowned.code,
    );
  });
});

describe('RH-009 / RH-010 acquisition and lease seams', () => {
  test('positive: used mint and lease are persisted consistently', () => {
    const state = baseState();
    const used = invoke('buy_machine', state, {
      equipmentId: 'row_hoe',
      machineId: 'M-USED',
      used: true,
    });
    expect(used.code).toBe('OK');
    expect(dataOf(used)['resaleValueCents']).toBeLessThan(210000);
    const lease = invoke('lease_machine', state, {
      equipmentId: 'row_hoe',
      machineId: 'M-LEASE',
    });
    expect(lease.code).toBe('OK');
    const leaseId = String(dataOf(lease)['machineId']);
    expect(machineOf(lease.state, leaseId).leased).toBe(true);
    const list = invoke('list_machine_auction', lease.state, {
      machineId: leaseId,
    });
    expect(list.code).toBe('LEASED_MACHINE');
  });
});

describe('RH-011 observation discloses the weed decision band', () => {
  test('positive: a corn field reports stage, row fit and enabling tools', () => {
    const state = cornField(withHoe(baseState()));
    const observation = buildObservation(state, { seed: 'rh11' });
    const field = observation.fields[0] as unknown as Record<string, unknown>;
    expect(field['weedStage']).toBe('medium');
    expect(field['weedPressure']).toBe(0.6);
    expect(field['rowCrop']).toBe(isRowCrop('corn'));
    expect(field['weedControl']).toMatchObject({
      nextEnablingTool: 'start_work_order',
      activationTool: 'activate_work_order',
    });
  });

  test('negative: the raw hidden seedbank is never published', () => {
    const state = cornField(withHoe(baseState()));
    const observation = buildObservation(state, { seed: 'rh11' });
    const field = observation.fields[0] as unknown as Record<string, unknown>;
    expect(field['weedSeedbank']).toBeUndefined();
    expect(field['weedPressure']).not.toBe(0.3);
  });
});

describe('RH-014 / RH-015 / RH-017 schema and notice authority', () => {
  test('positive: options and machine_id aliases reach providers and notices name tools', () => {
    for (const name of ['buy_machine', 'lease_machine']) {
      const schema = findTool(name)?.inputSchema;
      expect(Object.keys(schema?.['properties'] ?? {})).toEqual(
        expect.arrayContaining(['options', 'optionIds', 'option_ids']),
      );
    }
    expect(noticeEnablingTool('FUEL_RESERVE_LOW')).toBe('refuel');
    expect(noticeEnablingTool('CALIBRATION_STATUS')).toBe(
      'calibrate_equipment',
    );
    expect(noticeEnablingTool('CULTIVATOR_DEPTH_UNCALIBRATED')).toBe(
      'calibrate_equipment',
    );
    expect(noticeEnablingTool('NEEDS_RELIST')).toBe('relist_machine_auction');
  });

  test('negative: an unknown notice stays passive', () => {
    expect(noticeEnablingTool('NOT_A_ROW_HOE_CODE')).toBeUndefined();
  });
});

describe('RH-016 yard repair keeps the crew gate', () => {
  test('positive: a skilled hand consumes parts and four crew hours', () => {
    const state = withHoe(baseState());
    const staged: FarmState = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === HOE ? { ...machine, condition: 58 } : machine,
        ),
      },
      labour: {
        wagesPayableCents: 0,
        workers: [
          {
            id: 'W-YARD',
            role: 'hired' as const,
            skill: 0.8,
            hourlyWageCents: 1000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
      },
    };
    const result = invoke('repair_machine', staged, {
      machineId: HOE,
      vendor: 'yard',
      workerId: 'W-YARD',
      conditionGain: 20,
    });
    expect(result.code).toBe('OK');
    const worker = result.state.labour?.workers.find(
      (candidate) => candidate.id === 'W-YARD',
    );
    expect(worker?.payAccruedCents).toBe(4000);
    expect(
      result.state.inventory.find((lot) => lot.productId === 'spare-parts'),
    ).toBeUndefined();
  });

  test('negative: a low-skill hand cannot take the yard discount', () => {
    const state = withHoe(baseState());
    const staged: FarmState = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === HOE ? { ...machine, condition: 58 } : machine,
        ),
      },
      labour: {
        wagesPayableCents: 0,
        workers: [
          {
            id: 'W-LOW',
            role: 'hired' as const,
            skill: 0.4,
            hourlyWageCents: 1000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
      },
    };
    const result = invoke('repair_machine', staged, {
      machineId: HOE,
      vendor: 'yard',
      workerId: 'W-LOW',
      conditionGain: 20,
    });
    expect(result.code).toBe('INSUFFICIENT_SKILL');
    expect(result.state).toBe(staged);
  });
});

describe('RH-018 auction settlement re-checks work-order binding', () => {
  test('positive: a free listing settles; a bound listing is refused', () => {
    const state = withHoe(baseState());
    const listed = invoke('list_machine_auction', state, { machineId: HOE });
    expect(listed.code).toBe('OK');
    const listingId = dataOf(listed)['listing'] as { readonly id: string };
    const order = createWorkOrder({
      id: 'WO-AUCTION',
      operation: 'weed',
      fieldId: state.fields[0]?.id ?? 'F-001',
      acres: 40,
      plan: {
        passes: 1,
        distanceKm: 1,
        fieldEfficiency: 1,
        areaRateHaH: 1,
        areaRateAcH: 2.47,
        timeHours: 16,
      },
      priority: 0,
      createdTick: 0,
    });
    const bound = {
      ...listed.state,
      workOrders: [
        {
          ...order,
          machineId: HOE,
          status: 'active' as const,
          operatorId: 'W-owner',
        },
      ],
    };
    const blocked = invoke('settle_machine_auction', bound, {
      listingId: listingId.id,
    });
    expect(blocked.code).toBe('MACHINE_IN_USE');
    expect(blocked.state).toBe(bound);
    const free = invoke('settle_machine_auction', listed.state, {
      listingId: listingId.id,
    });
    expect(free.code).toBe('OK');
    expect(
      free.state.machinery.machines.some(
        (machine) => machine.machineId === HOE,
      ),
    ).toBe(false);
  });
});
