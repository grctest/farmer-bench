/** Acceptance regressions for the subsoiler findings (SUB-01..SUB-14). */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import {
  breakdownHazard,
  dayOrdinal,
  dieselQuoteCentsPerL,
  machineSaleQuoteCents,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import { soilGradingQualityFactor } from '../../../src/farmbench/engine/soil-grading.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-subsoiler]]
const catalog = await loadCatalogBundle();

type State = ReturnType<typeof buildStartingState>;
type ToolResult = {
  readonly state: State;
  readonly code: string;
  readonly data: unknown;
};

function baseState(): State {
  return buildStartingState(catalog);
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function invoke(name: string, state: State, args: unknown): ToolResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} missing`);
  return tool.invoke(state, args, { catalog }) as ToolResult;
}

function source(relativePath: string): string {
  return readFileSync(
    new URL(`../../../src/farmbench/${relativePath}`, import.meta.url),
    'utf8',
  );
}

function machineFor(state: State, equipmentId: string) {
  const found = state.machinery.machines.find(
    (candidate) => candidate.equipmentId === equipmentId,
  );
  if (found === undefined) throw new Error(`missing ${equipmentId}`);
  return found;
}

function withSubsoiler(state: State): State {
  return {
    ...state,
    machinery: {
      machines: [
        ...state.machinery.machines,
        {
          machineId: 'M-SUB',
          equipmentId: 'subsoiler',
          condition: 100,
          engineHours: 0,
          lastServiceEngineHours: 0,
          maintenanceScheduled: false,
          resaleValueCents: 2_000_000,
          fullConditionValueCents: 9_000_000,
        },
      ],
    },
  };
}

describe('SUB-01 catalog-derived work-order capacity', () => {
  test('positive: a bound 3 m subsoiler keeps catalog acres/hour and ignores caller geometry', () => {
    const state = withSubsoiler(baseState());
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = createOperationWorkOrder(
      state,
      'till',
      {
        fieldId: field.id,
        attachmentId: 'subsoiler',
        implementWidthM: 60,
        speedKmh: 60,
      },
      undefined,
      { equipment: catalog.equipment },
    );
    expect(result.code).toBe('OK');
    const expected = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 3, speedKmh: 5, baseEfficiency: 0.8 },
    ).areaRateAcH;
    expect(dataOf(result)['areaRateAcH']).toBeCloseTo(expected, 6);
    expect(dataOf(result)['ignoredArgs']).toEqual(
      expect.arrayContaining(['implementWidthM', 'speedKmh']),
    );
  });

  test('negative: the public start_work_order tool also passes the capacity catalog', () => {
    const state = withSubsoiler(baseState());
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const tool = findTool('start_work_order');
    if (tool === undefined) throw new Error('missing start_work_order');
    const result = tool.invoke(
      state,
      {
        operation: 'till',
        fieldId: field.id,
        attachmentId: 'subsoiler',
        implementWidthM: 60,
        speedKmh: 60,
      },
      { catalog },
    ) as ToolResult;
    expect(result.code).toBe('OK');
    const expected = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 3, speedKmh: 5, baseEfficiency: 0.8 },
    ).areaRateAcH;
    expect(dataOf(result)['areaRateAcH']).toBeCloseTo(expected, 6);
    expect(dataOf(result)['ignoredArgs']).toEqual(
      expect.arrayContaining(['implementWidthM', 'speedKmh']),
    );
  });
});

describe('SUB-02 / SUB-11 validated deep-tillage seam', () => {
  test('positive: a 45 cm pass stamps shank reach and spacing', () => {
    const state = baseState();
    const result = createOperationWorkOrder(state, 'till', {
      fieldId: state.fields[0]?.id ?? '',
      deepDepthCm: 45,
      shankSpacingCm: 30,
    });
    expect(result.code).toBe('OK');
    expect(result.state.workOrders.at(-1)?.effectData).toMatchObject({
      kind: 'deep_till',
      workingDepthCm: 45,
      shankSpacingCm: 30,
    });
  });

  test('negative: an impossible depth is rejected without appending an order', () => {
    const state = baseState();
    const result = createOperationWorkOrder(state, 'till', {
      fieldId: state.fields[0]?.id ?? '',
      deepDepthCm: 200,
    });
    expect(result.code).toBe('INVALID_TILL_SETTINGS');
    expect(result.state.workOrders.length).toBe(state.workOrders.length);
  });

  test('positive: a deep rip lowers deep compaction and extends rooting depth', () => {
    const deep = createOperationWorkOrder(baseState(), 'till', {
      fieldId: baseState().fields[0]?.id ?? '',
      deepDepthCm: 45,
      shankSpacingCm: 30,
    });
    const shallow = createOperationWorkOrder(baseState(), 'till', {
      fieldId: baseState().fields[0]?.id ?? '',
      deepDepthCm: 10,
      shankSpacingCm: 30,
    });
    const seed = (orderState: State): State => ({
      ...orderState,
      fields: orderState.fields.map((field) => ({
        ...field,
        compaction: 0.8,
        deepCompaction: 0.8,
        rootingDepthCm: 60,
      })),
    });
    const deepOrder = deep.state.workOrders.at(-1);
    const shallowOrder = shallow.state.workOrders.at(-1);
    if (deepOrder === undefined || shallowOrder === undefined) {
      throw new Error('missing till order');
    }
    const clock = baseState().clock;
    const afterDeep = applyFieldOperationCompletion(
      seed(deep.state),
      deepOrder,
      clock,
    );
    const afterShallow = applyFieldOperationCompletion(
      seed(shallow.state),
      shallowOrder,
      clock,
    );
    expect(afterDeep.fields[0]?.deepCompaction).toBeLessThan(
      afterShallow.fields[0]?.deepCompaction ?? 1,
    );
    expect(afterDeep.fields[0]?.rootingDepthCm).toBeGreaterThan(
      afterShallow.fields[0]?.rootingDepthCm ?? 0,
    );
  });

  test('negative: deep compaction changes harvest grading, an undug field does not', () => {
    const loose = soilGradingQualityFactor({
      soilClass: undefined,
      compaction: 0.2,
      deepCompaction: 0.1,
      rootingDepthCm: 120,
      stoneLoad: undefined,
    });
    const compacted = soilGradingQualityFactor({
      soilClass: undefined,
      compaction: 0.2,
      deepCompaction: 0.8,
      rootingDepthCm: 60,
      stoneLoad: undefined,
    });
    expect(loose).toBeGreaterThan(compacted);
  });
});

describe('SUB-03 / SUB-04 implement power and attachment gates', () => {
  test('negative: an underpowered tractor cannot bind the subsoiler', () => {
    const state = withSubsoiler(baseState());
    const created = createOperationWorkOrder(state, 'till', {
      fieldId: state.fields[0]?.id ?? '',
      attachmentId: 'subsoiler',
    });
    const order = created.state.workOrders.at(-1);
    if (order === undefined) throw new Error('missing till order');
    const weak = {
      ...machineFor(state, 'utility_tractor_75'),
      condition: 100,
      engineHours: 100,
      lastServiceEngineHours: 100,
      fuelTankL: 100,
      winterDiesel: true,
      attachmentId: 'subsoiler',
    };
    const verdict = machineCapabilityVerdict(created.state, order, weak, {
      machines: catalog.equipment.machines,
    });
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(verdict.data.reason).toContain('150 hp');
  });

  test('positive: a 150 hp tractor with the subsoiler binds', () => {
    const state = withSubsoiler(baseState());
    const created = createOperationWorkOrder(state, 'till', {
      fieldId: state.fields[0]?.id ?? '',
      attachmentId: 'subsoiler',
    });
    const order = created.state.workOrders.at(-1);
    if (order === undefined) throw new Error('missing till order');
    const capable = {
      ...machineFor(state, 'row_crop_tractor_150'),
      condition: 100,
      engineHours: 100,
      lastServiceEngineHours: 100,
      fuelTankL: 200,
      winterDiesel: true,
      attachmentId: 'subsoiler',
    };
    expect(
      machineCapabilityVerdict(created.state, order, capable, {
        machines: catalog.equipment.machines,
      }).ok,
    ).toBe(true);
  });

  test('negative: activation without an attached implement is refused', () => {
    const state = withSubsoiler(baseState());
    const created = createOperationWorkOrder(state, 'till', {
      fieldId: state.fields[0]?.id ?? '',
    });
    const order = created.state.workOrders.at(-1);
    if (order === undefined) throw new Error('missing till order');
    const tractor = {
      ...machineFor(state, 'row_crop_tractor_150'),
      condition: 100,
      engineHours: 100,
      lastServiceEngineHours: 100,
      fuelTankL: 200,
      winterDiesel: true,
    };
    const bound = {
      ...created.state,
      machinery: {
        machines: created.state.machinery.machines.map((machine) =>
          machine.machineId === tractor.machineId ? tractor : machine,
        ),
      },
    };
    const result = invoke('activate_work_order', bound, {
      id: order.id,
      machineId: tractor.machineId,
      operatorId: 'W-owner',
    });
    expect(result.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(String(dataOf(result)['reason'])).toContain('attachment required');
  });
});

describe('SUB-05 on-board fuel tank authority', () => {
  test('negative: refuelling the unfueled subsoiler fails closed', () => {
    const state = withSubsoiler(baseState());
    const before = state.machinery.machines.find(
      (m) => m.machineId === 'M-SUB',
    );
    const result = invoke('refuel', state, { machineId: 'M-SUB', litres: 50 });
    expect(['NO_FUEL_TANK', 'POWER_UNIT_REQUIRED']).toContain(result.code);
    expect(
      result.state.machinery.machines.find((m) => m.machineId === 'M-SUB')
        ?.fuelTankL,
    ).toBe(before?.fuelTankL);
  });

  test('positive: a catalog-fueled tractor still refuels', () => {
    const state = withSubsoiler(baseState());
    const tractor = machineFor(state, 'row_crop_tractor_150');
    const drained: State = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === tractor.machineId
            ? { ...machine, fuelTankL: 0 }
            : machine,
        ),
      },
    };
    const result = invoke('refuel', drained, {
      machineId: tractor.machineId,
      litres: 20,
    });
    expect(result.code).toBe('OK');
  });
});

describe('SUB-06 lease persistence and sale guards', () => {
  test('positive: a lease stamps its term and cannot be sold', () => {
    const state = baseState();
    const leased = invoke('lease_machine', state, {
      equipmentId: 'subsoiler',
      machineId: 'M-SUB-LEASE',
    });
    expect(leased.code).toBe('OK');
    const leaseId = String(dataOf(leased)['machineId']);
    const unit = leased.state.machinery.machines.find(
      (m) => m.machineId === leaseId,
    );
    expect(unit?.leased).toBe(true);
    expect(unit?.leaseExpiryDay).toBeGreaterThan(0);
    const sale = invoke('sell_machine', leased.state, {
      machineId: leaseId,
    });
    expect(sale.code).toBe('LEASED_MACHINE');
  });
});

describe('SUB-07 service cadence gate', () => {
  test('negative: service on a fresh machine is refused', () => {
    const state = baseState();
    const tractor = machineFor(state, 'utility_tractor_75');
    const fresh = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((m) =>
          m.machineId === tractor.machineId
            ? {
                ...m,
                engineHours: 10,
                lastServiceEngineHours: 0,
                odometerKm: 0,
                maintenanceScheduled: false,
              }
            : m,
        ),
      },
    };
    const rejected = invoke('schedule_maintenance', fresh, {
      machineId: tractor.machineId,
    });
    expect(rejected.code).toBe('SERVICE_NOT_DUE');
    expect(rejected.state).toBe(fresh);
  });

  test('positive: service at the 100 h interval is accepted', () => {
    const state = baseState();
    const tractor = machineFor(state, 'utility_tractor_75');
    const due = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((m) =>
          m.machineId === tractor.machineId
            ? { ...m, engineHours: 150, lastServiceEngineHours: 0 }
            : m,
        ),
      },
    };
    expect(
      invoke('schedule_maintenance', due, { machineId: tractor.machineId })
        .code,
    ).toBe('OK');
  });
});

describe('SUB-08 yard repair crew gate', () => {
  test('negative: a low-skill owner cannot take the yard discount', () => {
    const state = baseState();
    const tractor = state.machinery.machines[0];
    if (tractor === undefined) throw new Error('missing machine');
    const lowSkill: State = {
      ...state,
      labour: {
        workers: [
          {
            id: 'W-owner',
            role: 'owner',
            skill: 0.4,
            hourlyWageCents: 0,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
        wagesPayableCents: 0,
      },
      inventory: [
        ...state.inventory,
        {
          id: 'L-SUB-PARTS',
          productId: 'spare-parts',
          quantity: 1,
          unit: 'count',
          valueCents: 1000,
        },
      ],
    };
    const result = invoke('repair_machine', lowSkill, {
      machineId: tractor.machineId,
      vendor: 'yard',
      conditionGain: 10,
    });
    expect(['INSUFFICIENT_SKILL', 'OPERATOR_EXHAUSTED']).toContain(result.code);
    expect(result.state).toBe(lowSkill);
  });
});

describe('SUB-12 / SUB-13 documentation drift', () => {
  test('positive: the diesel quote authority documents its fallback in machinery.ts', () => {
    const machinery = source('engine/machinery.ts');
    expect(machinery).toContain('export function dieselQuoteCentsPerL');
    expect(machinery).toContain('120c/L fallback');
    expect(source('engine/fuel-pricing.ts')).not.toContain(
      'export function dieselQuoteCentsPerL',
    );
    expect(dieselQuoteCentsPerL({ yearIndex: 1, day: 100 })).toBeGreaterThan(0);
  });

  test('negative: the standalone breakdown hazard respects its 0.25 cap', () => {
    const machine = machineFor(baseState(), 'utility_tractor_75');
    expect(
      breakdownHazard({ ...machine, condition: 0, engineHours: 1000 }, 1000),
    ).toBeLessThanOrEqual(0.25);
    expect(source('engine/machinery.ts')).toContain('standalone cap 0.25');
  });
});

describe('SUB-14 machinery notice enabling tools', () => {
  test('positive: published machinery notices name their next tool', () => {
    expect(noticeEnablingTool('FUEL_RESERVE_LOW')).toBe('refuel');
    expect(noticeEnablingTool('MACHINE_COLD_EXPOSURE')).toBe('lay_up_machine');
    expect(noticeEnablingTool('MACHINE_LAID_UP')).toBe('unlay_machine');
    expect(noticeEnablingTool('REPAIR_COMPLETED')).toBe('activate_work_order');
  });

  test('negative: an unknown code stays passive', () => {
    expect(noticeEnablingTool('NOT_A_PUBLISHED_CODE')).toBeUndefined();
  });
});

describe('Entity-readiness 2026-12-29 findings (SUB-01..SUB-07)', () => {
  test('SUB-01 positive: deep-till args pass the closed start_work_order schema and stamp a deep_till effect', () => {
    const state = baseState();
    const tool = findTool('start_work_order');
    if (tool === undefined) throw new Error('missing start_work_order');
    const args = {
      operation: 'till',
      fieldId: state.fields[0]?.id ?? '',
      deepDepthCm: 45,
      shankSpacingCm: 30,
    };
    expect(validateToolArgs(tool, args).ok).toBe(true);
    const result = tool.invoke(state, args, { catalog }) as ToolResult;
    expect(result.code).toBe('OK');
    expect(result.state.workOrders.at(-1)?.effectData).toMatchObject({
      kind: 'deep_till',
      workingDepthCm: 45,
      shankSpacingCm: 30,
    });
  });

  test('SUB-01 negative: out-of-band depth fails schema validation and a plain till order never seeds deep compaction', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const tool = findTool('start_work_order');
    if (tool === undefined) throw new Error('missing start_work_order');
    expect(
      validateToolArgs(tool, {
        operation: 'till',
        fieldId: field.id,
        deepDepthCm: 200,
      }).ok,
    ).toBe(false);
    const legacy = createOperationWorkOrder(state, 'till', {
      fieldId: field.id,
    });
    const order = legacy.state.workOrders.at(-1);
    if (order === undefined) throw new Error('missing till order');
    const after = applyFieldOperationCompletion(
      legacy.state,
      order,
      state.clock,
    );
    expect(after.fields[0]?.deepCompaction).toBeUndefined();
  });

  test('SUB-02: a worn subsoiler leaves more subsoil compaction than a fresh one', () => {
    const run = (condition: number): number => {
      const state = withSubsoiler(baseState());
      const seeded: State = {
        ...state,
        machinery: {
          machines: state.machinery.machines.map((machine) =>
            machine.machineId === 'M-SUB'
              ? { ...machine, condition }
              : machine,
          ),
        },
        fields: state.fields.map((field) => ({
          ...field,
          compaction: 0.8,
          deepCompaction: 0.8,
          rootingDepthCm: 60,
        })),
      };
      const created = createOperationWorkOrder(seeded, 'till', {
        fieldId: seeded.fields[0]?.id ?? '',
        deepDepthCm: 45,
        shankSpacingCm: 30,
      });
      const order = created.state.workOrders.at(-1);
      if (order === undefined) throw new Error('missing till order');
      const completed = applyFieldOperationCompletion(
        created.state,
        { ...order, configuredAttachmentId: 'subsoiler' },
        seeded.clock,
      );
      return completed.fields[0]?.deepCompaction ?? 1;
    };
    expect(run(50)).toBeGreaterThan(run(100));
  });

  test('SUB-03: an overdue cultivator_depth stamp on the subsoiler raises the tractor tank draw', () => {
    const base = baseState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const tractor = base.machinery.machines.find(
      (machine) => machine.equipmentId === 'row_crop_tractor_150',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 3, speedKmh: 5, baseEfficiency: 0.8 },
    );
    const subBase = {
      ...tractor,
      machineId: 'M-SUB-TEST',
      equipmentId: 'subsoiler',
      fuelTankL: undefined,
      fuelCapacityL: undefined,
      condition: 100,
      engineHours: 0,
      lastServiceEngineHours: 0,
    };
    const active = advanceWorkOrder(
      activateWorkOrder(
        reserveWorkOrder(
          {
            ...createWorkOrder({
              id: 'WO-TILL-BURN',
              operation: 'till',
              fieldId: field.id,
              acres: field.acres,
              plan,
              createdTick: base.clock.ticks,
            }),
            configuredAttachmentId: 'M-SUB-TEST',
          },
          tractor.machineId,
          'W-owner',
        ),
        base.clock.ticks,
      ),
      2,
      base.clock.ticks + 1,
    );
    const completedClock = {
      ...base.clock,
      day: 365,
      ticks: base.clock.ticks + 1,
    };
    const today = dayOrdinal(base.clock.yearIndex, 365);
    const runWith = (stamp: number | undefined): State => {
      const sub = {
        ...subBase,
        ...(stamp === undefined
          ? {}
          : { calibrationDays: { cultivator_depth: stamp } }),
      };
      const state: State = {
        ...base,
        machinery: {
          machines: [
            ...base.machinery.machines.map((machine) =>
              machine.machineId === tractor.machineId
                ? { ...machine, fuelTankL: 100, fuelCapacityL: 200 }
                : machine,
            ),
            sub,
          ],
        },
        workOrders: [active],
      };
      return createMachinerySystem().run(state, {
        completedClock,
        seed: 'subsoiler-audit-2026',
      });
    };
    const overdueTank = runWith(0).machinery.machines.find(
      (machine) => machine.machineId === tractor.machineId,
    )?.fuelTankL;
    const freshTank = runWith(today).machinery.machines.find(
      (machine) => machine.machineId === tractor.machineId,
    )?.fuelTankL;
    expect(overdueTank).toBeDefined();
    expect(freshTank).toBeDefined();
    if (overdueTank === undefined || freshTank === undefined) {
      throw new Error('missing tank draw');
    }
    expect(overdueTank).toBeLessThan(freshTank);
  });

  test('SUB-04: buy_machine accepts recommendationId through the closed schema and refuses an unknown one', () => {
    const tool = findTool('buy_machine');
    if (tool === undefined) throw new Error('missing buy_machine');
    expect(Object.keys(tool.inputSchema?.properties ?? {})).toContain(
      'recommendationId',
    );
    const args = { equipmentId: 'subsoiler', recommendationId: 'advice:missing' };
    expect(validateToolArgs(tool, args).ok).toBe(true);
    const result = tool.invoke(baseState(), args, { catalog }) as ToolResult;
    expect(result.code).toBe('UNKNOWN_ID');
    expect(dataOf(result)['recommendationId']).toBe('advice:missing');
  });

  test('SUB-05: get_soil_report discloses the deep layer absence and the shank reach band', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const tool = findTool('get_soil_report');
    if (tool === undefined) throw new Error('missing get_soil_report');
    const absent = tool.invoke(state, { fieldId: field.id }, { catalog }) as ToolResult;
    const absentRow = (
      absent.data as Array<Record<string, unknown>>
    )[0];
    expect(absentRow?.['deepCompactionLayer']).toMatchObject({
      status: 'no-deep-compaction-layer',
      deepCompaction: null,
      reachBandCm: { min: 25, fullAt: 45 },
    });
    const withLayer: State = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, deepCompaction: 0.5 }
          : candidate,
      ),
    };
    const present = tool.invoke(
      withLayer,
      { fieldId: field.id },
      { catalog },
    ) as ToolResult;
    const presentRow = (
      present.data as Array<Record<string, unknown>>
    )[0];
    expect(presentRow?.['deepCompactionLayer']).toMatchObject({
      status: 'present',
      deepCompaction: 0.5,
    });
  });

  test('SUB-06: a deeper deep-till order plans a lower acres/hour rate while the 3 m width still caps capacity', () => {
    const state = withSubsoiler(baseState());
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const at = (depthCm: number) =>
      createOperationWorkOrder(
        state,
        'till',
        {
          fieldId: field.id,
          attachmentId: 'subsoiler',
          deepDepthCm: depthCm,
          shankSpacingCm: 30,
          implementWidthM: 60,
          speedKmh: 60,
        },
        undefined,
        { equipment: catalog.equipment },
      );
    const shallow = at(30);
    const deep = at(45);
    expect(shallow.code).toBe('OK');
    expect(deep.code).toBe('OK');
    const shallowRate = Number(dataOf(shallow)['areaRateAcH']);
    const deepRate = Number(dataOf(deep)['areaRateAcH']);
    expect(deepRate).toBeLessThan(shallowRate);
    const expectedShallow = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 3, speedKmh: 5, baseEfficiency: 0.8 },
    ).areaRateAcH;
    expect(shallowRate).toBeCloseTo(expectedShallow, 6);
  });

  test('SUB-07: buy_machine stamps an acquisition date that ages the auction basis', () => {
    const tool = findTool('buy_machine');
    if (tool === undefined) throw new Error('missing buy_machine');
    const bought = tool.invoke(
      baseState(),
      { equipmentId: 'subsoiler' },
      { catalog },
    ) as ToolResult;
    expect(bought.code).toBe('OK');
    const sub = bought.state.machinery.machines.find(
      (machine) => machine.equipmentId === 'subsoiler',
    );
    if (sub === undefined) throw new Error('missing bought subsoiler');
    expect(sub.acquisitionYearIndex).toBe(bought.state.clock.yearIndex);
    expect(sub.acquisitionDay).toBe(bought.state.clock.day);
    const now = machineSaleQuoteCents(sub, bought.state.clock);
    const later = machineSaleQuoteCents(sub, {
      yearIndex: bought.state.clock.yearIndex + 2,
      day: bought.state.clock.day,
    });
    expect(later).toBeLessThan(now);
    const unstamped = {
      ...sub,
      acquisitionYearIndex: undefined,
      acquisitionDay: undefined,
    };
    expect(machineSaleQuoteCents(unstamped, bought.state.clock)).toBeGreaterThan(0);
  });
});
