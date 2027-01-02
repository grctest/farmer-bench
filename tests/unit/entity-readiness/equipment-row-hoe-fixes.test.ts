/** Implementation regressions for the remaining row-hoe audit findings (F-01..F-05). */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  HOE_SAFE_WORKING_DEPTH_M,
  weedPassTimingOutcome,
} from '../../../src/farmbench/engine/application-constraints.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  auctionRealisedGrossCents,
  machineAgeYearsAt,
} from '../../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  operatorQualifiedForOperation,
  SPECIALTY_FOR_OPERATION,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { requiredSpecialtyForOperation } from '../../../src/farmbench/engine/workforce.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const TRACTOR = 'utility_tractor_75';

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing ${name}`);
  return tool.invoke(state, args, { catalog, seed: 'row-hoe-fixes' });
}

function withHoe(state: FarmState): FarmState {
  const bought = invoke('buy_machine', state, { equipmentId: 'row_hoe' });
  if (bought.code !== 'OK') throw new Error(`buy failed: ${bought.code}`);
  return bought.state;
}

function machineOf(state: FarmState, machineId: string) {
  const found = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (found === undefined) throw new Error(`missing ${machineId}`);
  return found;
}

function cornField(
  state: FarmState,
  rowSpacingM: number,
  stage: 'vegetative' | 'grain_fill' = 'vegetative',
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) => ({
      ...field,
      weedSeedbank: 0.3,
      zones: field.zones?.map((zone) => ({ ...zone, rowSpacingM })),
      cropStand: {
        cropId: 'corn' as const,
        plantingYear: state.clock.yearIndex,
        plantingDay: 100,
        stage,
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
    })) as FarmState['fields'],
  };
}

function weedOrder(state: FarmState, id = 'WO-WEED'): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const created = createOperationWorkOrder(state, 'weed', {
    fieldId: field.id,
    tool: 'row_hoe',
  });
  if (created.code !== 'OK') {
    throw new Error(`weed order failed: ${created.code}`);
  }
  return { ...(dataOf(created) as unknown as WorkOrderState), id };
}

describe('F-01 weed requires the machine-operator specialty', () => {
  test('positive: weed maps to machine_operator and a qualified hand passes', () => {
    expect(SPECIALTY_FOR_OPERATION.weed).toBe('machine_operator');
    expect(requiredSpecialtyForOperation('weed')).toBe('machine_operator');
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      labour: {
        wagesPayableCents: 0,
        workers: [
          {
            id: 'W-1',
            role: 'operator',
            skill: 0.7,
            hourlyWageCents: 2000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
            certifications: ['equipment_training'],
          },
        ],
      },
      workerSeams: [
        {
          workerId: 'W-1',
          spendLimitCents: 10_000_000,
          specialty: 'machine_operator',
        },
      ],
    };
    expect(operatorQualifiedForOperation(state, 'W-1', 'weed')).toBe(true);
  });

  test('negative: an unspecialized hand is refused for weed', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      labour: {
        wagesPayableCents: 0,
        workers: [
          {
            id: 'W-1',
            role: 'operator',
            skill: 0.7,
            hourlyWageCents: 2000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
            certifications: ['equipment_training'],
          },
        ],
      },
      workerSeams: [{ workerId: 'W-1', spendLimitCents: 10_000_000 }],
    };
    expect(operatorQualifiedForOperation(state, 'W-1', 'weed')).toBe(false);
    const withOrder: FarmState = {
      ...cornField(withHoe(state), 0.75),
      workOrders: [],
    };
    const order = weedOrder(withOrder);
    const activation = invoke(
      'activate_work_order',
      { ...withOrder, workOrders: [order] },
      {
        id: order.id,
        machineId: TRACTOR,
        operatorId: 'W-1',
      },
    );
    expect(activation.code).toBe('SPECIALTY_REQUIRED');
  });
});

describe('F-02 configured tool charges the attach switch on activation', () => {
  test('positive: a tool-only weed order stamps 0.5 h switch and travel km', () => {
    const state = cornField(withHoe(buildStartingState(catalog)), 0.75);
    const order = weedOrder(state);
    const before = order.totalDistanceKm;
    const activation = invoke(
      'activate_work_order',
      { ...state, workOrders: [order] },
      { id: order.id, machineId: TRACTOR, operatorId: 'W-owner' },
    );
    expect(activation.code).toBe('OK');
    const active = activation.state.workOrders.find(
      (candidate) => candidate.id === order.id,
    );
    expect(active?.switchHoursPending).toBeCloseTo(0.5, 6);
    // The utility tractor publishes 30 kph: 0.5 h × 30 kph = 15 km.
    expect((active?.totalDistanceKm ?? 0) - before).toBeCloseTo(15, 6);
  });

  test('negative: an already-stamped hoe adds no second switch', () => {
    const state = cornField(withHoe(buildStartingState(catalog)), 0.75);
    const stamped: FarmState = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === TRACTOR
            ? {
                ...machine,
                attachmentId: 'row_hoe',
                configure: { ...(machine.configure ?? {}), attachmentId: 'row_hoe' },
              }
            : machine,
        ),
      },
    };
    const order = weedOrder(stamped);
    const before = order.totalDistanceKm;
    const activation = invoke(
      'activate_work_order',
      { ...stamped, workOrders: [order] },
      { id: order.id, machineId: TRACTOR, operatorId: 'W-owner' },
    );
    expect(activation.code).toBe('OK');
    const active = activation.state.workOrders.find(
      (candidate) => candidate.id === order.id,
    );
    expect(active?.switchHoursPending ?? 0).toBe(0);
    expect((active?.totalDistanceKm ?? 0) - before).toBe(0);
  });
});

describe('F-03 row spacing and working depth are real hoe settings', () => {
  test('positive: a 6.1 m hoe set to 0.75 m rows binds a 0.75 m field', () => {
    const state = cornField(withHoe(buildStartingState(catalog)), 0.75);
    const configured = invoke('configure_machine', state, {
      machineId: TRACTOR,
      rowSpacingM: 0.75,
      workingDepthM: 0.03,
    });
    expect(configured.code).toBe('OK');
    expect(dataOf(configured)['rowSpacingM']).toBe(0.75);
    expect(machineOf(configured.state, TRACTOR).configure?.rowSpacingM).toBe(
      0.75,
    );
    expect(
      machineOf(configured.state, TRACTOR).configure?.workingDepthM,
    ).toBe(0.03);
    const order = weedOrder(configured.state);
    const activation = invoke(
      'activate_work_order',
      { ...configured.state, workOrders: [order] },
      { id: order.id, machineId: TRACTOR, operatorId: 'W-owner' },
    );
    expect(activation.code).toBe('OK');
  });

  test('negative: a 0.45 m spacing is refused and a 0.25 m field stays blocked', () => {
    const state = cornField(withHoe(buildStartingState(catalog)), 0.45);
    const configured = invoke('configure_machine', state, {
      machineId: TRACTOR,
      rowSpacingM: 0.45,
    });
    expect(configured.code).toBe('OK');
    const order = weedOrder(configured.state);
    const mismatch = invoke(
      'activate_work_order',
      { ...configured.state, workOrders: [order] },
      { id: order.id, machineId: TRACTOR, operatorId: 'W-owner' },
    );
    expect(mismatch.code).toBe('ROW_WIDTH_MISMATCH');

    const tight = cornField(withHoe(buildStartingState(catalog)), 0.25);
    const tightOrder = weedOrder(tight);
    const blocked = invoke(
      'activate_work_order',
      { ...tight, workOrders: [tightOrder] },
      { id: tightOrder.id, machineId: TRACTOR, operatorId: 'W-owner' },
    );
    expect(blocked.code).toBe('ROW_SPACING_MISMATCH');
  });

  test('negative: a too-deep depth discloses before the pass', () => {
    const state = cornField(withHoe(buildStartingState(catalog)), 0.75);
    const configured = invoke('configure_machine', state, {
      machineId: TRACTOR,
      workingDepthM: HOE_SAFE_WORKING_DEPTH_M + 0.05,
    });
    expect(configured.code).toBe('OK');
    const order = weedOrder(configured.state);
    const activation = invoke(
      'activate_work_order',
      { ...configured.state, workOrders: [order] },
      { id: order.id, machineId: TRACTOR, operatorId: 'W-owner' },
    );
    expect(activation.code).toBe('HOE_DEPTH_TOO_DEEP');
    expect(dataOf(activation)['safeWorkingDepthM']).toBe(
      HOE_SAFE_WORKING_DEPTH_M,
    );
    expect(
      weedPassTimingOutcome({ workingDepthM: 0.1 }).tooDeep,
    ).toBe(true);
  });
});

describe('F-04 acquisition age drives the auction valuation', () => {
  test('positive: a bought hoe carries its acquisition date and ages', () => {
    const base = buildStartingState(catalog);
    const bought = withHoe(base);
    const hoe = bought.machinery.machines.find(
      (machine) => machine.equipmentId === 'row_hoe',
    );
    expect(hoe?.acquisitionYearIndex).toBe(base.clock.yearIndex);
    expect(hoe?.acquisitionDay).toBe(base.clock.day);
    const twoYears: FarmState = {
      ...bought,
      clock: { ...bought.clock, yearIndex: 2 },
    };
    expect(
      machineAgeYearsAt(
        {
          engineHours: 0,
          acquisitionYearIndex: hoe?.acquisitionYearIndex,
          acquisitionDay: hoe?.acquisitionDay,
        },
        twoYears.clock,
      ),
    ).toBeCloseTo(2, 6);
    const shared = {
      bookCents: 210_000,
      condition: 100,
      engineHours: 0,
      seed: 'f04',
      yearIndex: 2,
      day: 100,
      machineId: 'M-F04',
    };
    const aged = auctionRealisedGrossCents({
      ...shared,
      acquisitionYearIndex: 0,
      acquisitionDay: 1,
    });
    const unaged = auctionRealisedGrossCents({
      ...shared,
      acquisitionYearIndex: 2,
      acquisitionDay: 100,
    });
    expect(aged.grossCents).toBeLessThan(unaged.grossCents);
  });

  test('negative: a machine with no acquisition date keeps age 0', () => {
    const state = buildStartingState(catalog);
    expect(machineAgeYearsAt({ engineHours: 0 }, state.clock)).toBe(0);
  });
});

describe('F-05 weed decision band is always disclosed', () => {
  test('positive: opening observation names the weed stage and enabling tool', () => {
    const state = buildStartingState(catalog);
    const observation = buildObservation(state, { seed: 'f05' });
    const field = observation.fields[0] as unknown as Record<string, unknown>;
    expect(field['weedStage']).toBe('small');
    expect(field['weedPressure']).toBe(0.25);
    expect(field['weedControl']).toMatchObject({
      nextEnablingTool: 'start_work_order',
      activationTool: 'activate_work_order',
    });
  });

  test('negative: a field without a crop stand still reports the weed block', () => {
    const state = buildStartingState(catalog);
    const observation = buildObservation(state, { seed: 'f05' });
    const field = observation.fields[0] as unknown as Record<string, unknown>;
    expect(field['weedSeedbank']).toBeUndefined();
    expect(field['hoeInjuryRisk']).toBeDefined();
  });
});
