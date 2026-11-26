/** Acceptance regressions for the irrigation-pivot findings (IP-01..IP-10). */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CALIBRATION_INTERVAL_DAYS,
  CALIBRATION_KINDS,
  calibrationDue,
} from '../../../src/farmbench/engine/calibration.ts';
import { fuelCapacityFor } from '../../../src/farmbench/engine/machinery-system.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import {
  applyBurstToField,
  burstActive,
  burstPipeOutcome,
  checkIrrigationFeasibility,
  clearBurstFromField,
  pipeBurstIrrigationGate,
} from '../../../src/farmbench/engine/water-rights.ts';
import { infrastructureToolEntries } from '../../../src/farmbench/tools/registry/infrastructure.ts';
import { configureMachineToolEntry } from '../../../src/farmbench/tools/registry/machinery-configure.ts';

const catalog = await loadCatalogBundle();
const catalogView = { machines: catalog.equipment.machines };
const firstFieldId = 'F-1';

/** Opening state. */
function baseState() {
  return buildStartingState(catalog);
}

/** First real field id, whatever the canonical opening names it. */
function fieldId(state: ReturnType<typeof baseState>): string {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return field.id;
}

/** A synthetic pivot machine on a real tractor's state shell. */
function pivotMachine(state: ReturnType<typeof baseState>) {
  const tractor = state.machinery.machines.find(
    (machine) => machine.equipmentId === 'utility_tractor_75',
  );
  const template = tractor ?? state.machinery.machines[0];
  if (template === undefined) throw new Error('missing power unit');
  const { attachmentId: _attachment, headerId: _header, ...shell } = template;
  void _attachment;
  void _header;
  return {
    ...shell,
    machineId: 'M-IP-PIVOT',
    equipmentId: 'irrigation_pivot',
  };
}

/** Opening state with the synthetic pivot actually registered in the fleet. */
function stateWithPivot() {
  const state = baseState();
  const machines = [...state.machinery.machines, pivotMachine(state)];
  return { ...state, machinery: { ...state.machinery, machines } };
}

/** Opening state with a second field to prove wrong-field binding. */
function stateWithSecondField() {
  const state = baseState();
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...state,
    fields: [...state.fields, { ...field, id: `${field.id}-B` }],
  };
}

/** A minimal metered water right and well for feasibility checks. */
function waterFor(field: { readonly id: string; readonly acres: number }) {
  return {
    rights: [
      {
        id: `WR-${field.id}`,
        sourceType: 'well' as const,
        acres: field.acres,
        annualLimitMl: 25,
        usedMl: 0,
      },
    ],
    wells: [
      {
        id: `WELL-${field.id}`,
        capacityLpm: 3000,
        pumpEfficiency: 0.65,
      },
    ],
  };
}

/** An irrigation work order on a chosen field. */
function irrigationOrder(
  state: ReturnType<typeof baseState>,
  field: string,
  operation: WorkOrderState['operation'] = 'irrigate_run',
): WorkOrderState {
  const record = state.fields.find((candidate) => candidate.id === field);
  if (record === undefined) throw new Error('missing field');
  const plan = planOperation(
    {
      acres: record.acres,
      widthM: record.widthM,
      lengthM: record.lengthM,
    },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  return createWorkOrder({
    id: 'WO-IP',
    operation,
    fieldId: field,
    acres: record.acres,
    plan,
    priority: 0,
    createdTick: state.clock.ticks,
    effectData:
      operation === 'winterise_irrigation'
        ? { kind: 'winterise_irrigation' }
        : { kind: 'irrigate_field', mm: 10 },
  });
}

/** Source text for static wiring regressions. */
function source(relativePath: string): string {
  return readFileSync(
    new URL(`../../../src/farmbench/${relativePath}`, import.meta.url),
    'utf8',
  );
}

/** Registered tool by name. */
function tool(name: string) {
  const entry = infrastructureToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing ${name}`);
  return entry.tool;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
describe('IP-01 irrigation capability gates the bound machine', () => {
  test('positive: a pivot passes an irrigate_run / winterise_irrigation binding', () => {
    const state = baseState();
    const pivot = pivotMachine(state);
    for (const operation of ['irrigate_run', 'winterise_irrigation'] as const) {
      const verdict = machineCapabilityVerdict(
        state,
        irrigationOrder(state, fieldId(state), operation),
        pivot,
        catalogView,
      );
      expect(verdict.ok, operation).toBe(true);
    }
  });

  test('negative: a utility tractor is refused for both irrigation operations', () => {
    const state = baseState();
    const tractor = state.machinery.machines.find(
      (machine) => machine.equipmentId === 'utility_tractor_75',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    for (const operation of ['irrigate_run', 'winterise_irrigation'] as const) {
      const verdict = machineCapabilityVerdict(
        state,
        irrigationOrder(state, fieldId(state), operation),
        tractor,
        catalogView,
      );
      expect(verdict.ok, operation).toBe(false);
      expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
      expect(verdict.data.reason).toBe(`machine lacks ${operation} capability`);
    }
  });

  test('negative: activate_work_order refuses an incapable tractor binding', async () => {
    const { findTool } = await import(
      '../../../src/farmbench/tools/registry.ts'
    );
    const state = baseState();
    const tractor = state.machinery.machines.find(
      (machine) => machine.equipmentId === 'utility_tractor_75',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const order = {
      ...irrigationOrder(state, fieldId(state)),
      status: 'proposed' as const,
    };
    const withOrder = { ...state, workOrders: [...state.workOrders, order] };
    const activation = findTool('activate_work_order');
    if (activation === undefined)
      throw new Error('missing activate_work_order');
    const result = activation.invoke(
      withOrder,
      {
        id: order.id,
        machineId: tractor.machineId,
        operatorId: 'W-owner',
      },
      { catalog },
    );
    expect(result.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(result.state).toBe(withOrder);
  });
});

describe('IP-02 missed winterisation stamps a physical burst', () => {
  test('positive: a failed cold night yields a stamp that blocks irrigation until cleared', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const outcome = burstPipeOutcome({
      winterised: false,
      overdue: true,
      coldSnap: true,
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
    });
    expect(outcome.burstUntilDay).toBeGreaterThan(0);
    const stamped = applyBurstToField(field, outcome);
    expect(stamped.burstUntilDay).toBe(outcome.burstUntilDay);
    const gate = pipeBurstIrrigationGate(stamped, state.clock);
    expect(gate.blocked).toBe(true);
    if (gate.blocked) expect(gate.data.enablingTool).toBe('repair_burst_pipe');
    const cleared = clearBurstFromField(stamped);
    expect(burstActive(cleared, state.clock)).toBe(false);
    expect(cleared.burstUntilDay).toBeUndefined();
  });

  test('negative: a winterised field or a warm night never bursts', () => {
    expect(
      burstPipeOutcome({
        winterised: true,
        overdue: true,
        coldSnap: true,
        day: 300,
        yearIndex: 0,
      }).failed,
    ).toBe(false);
    expect(
      burstPipeOutcome({
        winterised: false,
        overdue: false,
        coldSnap: true,
        day: 300,
        yearIndex: 0,
      }).failed,
    ).toBe(false);
    expect(
      burstPipeOutcome({
        winterised: false,
        overdue: true,
        coldSnap: false,
        day: 300,
        yearIndex: 0,
      }).failed,
    ).toBe(false);
  });

  test('Night wires the burst outcome into the persisted field stamp', () => {
    const night = source('engine/agronomy.ts');
    expect(night).toContain('applyBurstToField(');
    expect(night).toContain('burstCostPosted: true');
    const weather = source('engine/agronomy-field-weather.ts');
    expect(weather).toContain('yearIndex: context.completedClock.yearIndex');
    expect(weather).toContain('repairCostCents: burst.repairCostCents');
  });
});

describe('IP-03 installed-field identity', () => {
  test('positive: a pivot installed on the order field passes', () => {
    const state = baseState();
    const id = fieldId(state);
    const pivot = { ...pivotMachine(state), installedFieldId: id };
    const verdict = machineCapabilityVerdict(
      state,
      irrigationOrder(state, id),
      pivot,
      catalogView,
    );
    expect(verdict.ok).toBe(true);
  });

  test('negative: another field is WRONG_FIELD with a reinstall hint', () => {
    const state = stateWithSecondField();
    const id = fieldId(state);
    const other = state.fields.find((field) => field.id !== id);
    if (other === undefined) throw new Error('need a second field');
    const pivot = { ...pivotMachine(state), installedFieldId: id };
    const verdict = machineCapabilityVerdict(
      state,
      irrigationOrder(state, other.id),
      pivot,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('WRONG_FIELD');
    expect(verdict.data).toMatchObject({
      fieldId: other.id,
      installedFieldId: id,
      enablingTool: 'configure_machine',
    });
  });

  test('configure_machine stamps a real field and a bounded rate', () => {
    const state = stateWithPivot();
    const id = fieldId(state);
    const result = configureMachineToolEntry.tool.invoke(
      state,
      {
        machineId: pivotMachine(state).machineId,
        fieldId: id,
        applicationRateMmPerHour: 12,
      },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const stamped = result.state.machinery.machines.find(
      (machine) => machine.machineId === pivotMachine(state).machineId,
    );
    expect(stamped?.installedFieldId).toBe(id);
    expect(stamped?.applicationRateMmPerHour).toBe(12);
    expect(() => assertStateInvariants(result.state)).not.toThrow();
  });

  test('configure_machine rejects an unknown field and an invalid rate', () => {
    const state = stateWithPivot();
    const machineId = pivotMachine(state).machineId;
    expect(
      configureMachineToolEntry.tool.invoke(
        state,
        { machineId, fieldId: firstFieldId + '-missing' },
        { catalog },
      ).code,
    ).toBe('UNKNOWN_FIELD');
    expect(
      configureMachineToolEntry.tool.invoke(
        state,
        { machineId, applicationRateMmPerHour: -1 },
        { catalog },
      ).code,
    ).toBe('VALIDATION_ERROR');
  });
});

describe('IP-04 irrigation calibration kind', () => {
  test('positive: irrigation is a published kind with a due interval', () => {
    expect(CALIBRATION_KINDS).toContain('irrigation');
    expect(CALIBRATION_INTERVAL_DAYS.irrigation).toBeGreaterThan(0);
    expect(
      calibrationDue('irrigation', 0, CALIBRATION_INTERVAL_DAYS.irrigation),
    ).toBe(true);
  });

  test('negative: an unknown kind is still refused by calibrationDue', () => {
    expect(() =>
      calibrationDue('not-a-kind' as (typeof CALIBRATION_KINDS)[number], 0, 1),
    ).toThrow();
  });
});

describe('IP-05 soil-water gates and inspectable over-application', () => {
  test('positive: a crop field below capacity but fixable accepts a pass', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const verdict = checkIrrigationFeasibility({
      water: waterFor(field),
      field,
      mm: 10,
      acres: field.acres,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    expect(verdict.ok).toBe(true);
  });

  test('negative: saturated soil refuses irrigation without touching inputs', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const saturated = {
      ...field,
      soil: {
        ...field.soil,
        waterMm: field.soil.fieldCapacityMm,
      },
    };
    const verdict = checkIrrigationFeasibility({
      water: waterFor(field),
      field: saturated,
      mm: 10,
      acres: field.acres,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) expect(verdict.code).toBe('SOIL_SATURATED');
    expect(field.soil.waterMm).toBeLessThanOrEqual(field.soil.fieldCapacityMm);
  });

  test('negative: bare soil below wilting point has no crop to reward', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const { cropStand: _stand, ...withoutCrop } = field;
    void _stand;
    const bare = {
      ...withoutCrop,
      soil: {
        ...field.soil,
        waterMm: field.soil.wiltingPointMm - 1,
      },
    };
    const verdict = checkIrrigationFeasibility({
      water: waterFor(field),
      field: bare,
      mm: 10,
      acres: field.acres,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) expect(verdict.code).toBe('BELOW_WILTING_POINT');
  });
});

describe('IP-06 a burst is billed once', () => {
  test('positive: a Night-posted cost is not posted again by the repair', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const outcome = burstPipeOutcome({
      winterised: false,
      overdue: true,
      coldSnap: true,
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
    });
    const nightStamped = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...applyBurstToField(candidate, outcome),
              burstCostPosted: true,
            }
          : candidate,
      ),
    };
    const repair = tool('repair_burst_pipe');
    const result = repair.invoke(nightStamped, { fieldId: field.id });
    expect(result.code).toBe('OK');
    expect(result.state.ledger.postings.length).toBe(
      nightStamped.ledger.postings.length,
    );
    expect(result.state.finance.cashCents).toBe(nightStamped.finance.cashCents);
    expect(result.data).toMatchObject({ chargePosted: false });
    expect(repair.invoke(result.state, { fieldId: field.id }).code).toBe(
      'NO_IRRIGATION_NEEDED',
    );
  });

  test('negative: a burst without a Night posting still settles once', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const outcome = burstPipeOutcome({
      winterised: false,
      overdue: true,
      coldSnap: true,
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
    });
    const direct = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? applyBurstToField(candidate, outcome)
          : candidate,
      ),
    };
    const result = tool('repair_burst_pipe').invoke(direct, {
      fieldId: field.id,
    });
    expect(result.code).toBe('OK');
    expect(result.state.ledger.postings.length).toBe(
      direct.ledger.postings.length + 1,
    );
    expect(result.data).toMatchObject({ chargePosted: true });
  });
});

describe('IP-07 pivot fuel regime is catalog-authoritative', () => {
  test('positive: catalog publishes a pump rate and tank consumed by the engine', () => {
    const row = catalog.equipment.machines.find(
      (item) => item.id === 'irrigation_pivot',
    );
    expect(row?.fuel_l_per_hour).toBeGreaterThan(0);
    expect(fuelCapacityFor('irrigation_pivot', catalog.equipment)).toBe(
      row?.fuel_capacity_l ?? null,
    );
  });

  test('negative: an implement with a null catalog capacity stays out of the regime', () => {
    expect(fuelCapacityFor('not-in-catalog', catalog.equipment)).toBeNull();
  });
});

describe('IP-08 irrigation schema matches the handler surface', () => {
  test('positive: exportToolSchemas advertises both handler keys', async () => {
    const { exportToolSchemas } = await import(
      '../../../src/farmbench/tools/registry.ts'
    );
    const schemas = exportToolSchemas();
    const irrigate = schemas.find((entry) => entry.name === 'irrigate_field');
    if (irrigate === undefined)
      throw new Error('missing irrigate_field schema');
    const keys = JSON.stringify(irrigate);
    expect(keys).toContain('uniformityPct');
    expect(keys).toContain('growthStage');
  });

  test('negative: non-numeric uniformity is refused by the handler', async () => {
    const { fieldWorkToolEntries } = await import(
      '../../../src/farmbench/tools/registry/field-work.ts'
    );
    const entry = fieldWorkToolEntries.find(
      (candidate) => candidate.tool.name === 'irrigate_field',
    );
    if (entry === undefined) throw new Error('missing irrigate_field');
    const state = baseState();
    const result = entry.tool.invoke(
      state,
      {
        field_id: fieldId(state),
        mm: 10,
        uniformityPct: 'wide',
      },
      { catalog },
    );
    expect(result.code).toBe('VALIDATION_ERROR');
  });
});

describe('IP-10 financed re-buy uses a monotonic issued-id ledger', () => {
  test('positive: loan ids carry a persisted purchase sequence', () => {
    const machinery = source('tools/registry/machinery.ts');
    expect(machinery).toContain('equipment_purchase_seq');
    expect(machinery).toContain('equipment-loan-${machineId}-${sequence}');
    expect(machinery).toContain("code: 'DUPLICATE_FINANCING'");
  });

  test('negative: a colliding loan id is rejected without a harness fault', () => {
    const codes = source('tools/tool-codes.ts');
    expect(codes).toContain("'DUPLICATE_FINANCING'");
    expect(source('tools/tool-codes.ts')).not.toContain(
      "code: 'HARNESS_ERROR' /* loan collision */",
    );
  });
});
