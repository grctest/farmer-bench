/** Acceptance regressions for the field cultivator 15 ft findings (FC-01..FC-14). */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CALIBRATION_INTERVAL_DAYS,
  CALIBRATION_KINDS,
  calibrationFuelUpliftPct,
} from '../../../src/farmbench/engine/calibration.ts';
import { plantingSeedbedFactor } from '../../../src/farmbench/engine/crop-interventions.ts';
import {
  applyFieldOperationCompletion,
  machinePhysicsForOrder,
  tillPassQuality,
  tillWeedMultiplier,
} from '../../../src/farmbench/engine/crop-operations.ts';
import { buyMachine } from '../../../src/farmbench/engine/equipment-acquisition.ts';
import { machineryLeaseNight } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import {
  dayOrdinal,
  machineHoursUntilService,
  machineServiceOverdue,
  USED_MACHINE_CONDITION,
  USED_MACHINE_ENGINE_HOURS,
  usedMarketFullConditionBasisCents,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import {
  areaRateAcHFor,
  planOperation,
} from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
  type WorkOrderEffectData,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-field-cultivator-15ft]]
const catalog = await loadCatalogBundle();
const CULTIVATOR = 'field_cultivator_15ft';
const TRACTOR_150 = 'row_crop_tractor_150';
const TRACTOR_75 = 'utility_tractor_75';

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

function machineFor(state: State, equipmentId: string) {
  const found = state.machinery.machines.find(
    (candidate) => candidate.equipmentId === equipmentId,
  );
  if (found === undefined) throw new Error(`missing ${equipmentId}`);
  return found;
}

function source(relativePath: string): string {
  return readFileSync(
    new URL(`../../../src/farmbench/${relativePath}`, import.meta.url),
    'utf8',
  );
}

/** Proposed till order in the opening state; no field mutation yet. */
function tillOrder(state: State): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 4.6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  return createWorkOrder({
    id: 'WO-FC',
    operation: 'till',
    fieldId: field.id,
    acres: field.acres,
    plan,
    priority: 0,
    createdTick: state.clock.ticks,
  });
}

function fieldOf(state: State) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return field;
}

/** Completed till effect on the opening field for a given setting. */
function tilledField(args: {
  readonly depthCm: number;
  readonly passes: number;
}) {
  const state = baseState();
  const order: WorkOrderState = {
    ...tillOrder(state),
    effectData: {
      kind: 'till_soil',
      depthCm: args.depthCm,
      passes: args.passes,
    },
  };
  const done = applyFieldOperationCompletion(state, order, state.clock);
  return fieldOf(done);
}

describe('FC-01 till binding enforces the cultivator and 150 hp power unit', () => {
  test('positive: 150 hp tractor + cultivator activates a till order', () => {
    const state = baseState();
    const proposed = invoke('start_work_order', state, {
      operation: 'till',
      fieldId: fieldOf(state).id,
      acres: 10,
    });
    expect(proposed.code).toBe('OK');
    const activated = invoke('activate_work_order', proposed.state, {
      id: dataOf(proposed)['id'],
      machineId: TRACTOR_150,
      attachmentId: CULTIVATOR,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    expect(fieldOf(activated.state)).toEqual(fieldOf(state));
  });

  test('negative: a 75 hp tractor, bare tractor and lone cultivator are refused', () => {
    const state = baseState();
    const proposed = invoke('start_work_order', state, {
      operation: 'till',
      fieldId: fieldOf(state).id,
      acres: 10,
    });
    const id = dataOf(proposed)['id'];
    const underpowered = invoke('activate_work_order', proposed.state, {
      id,
      machineId: TRACTOR_75,
      attachmentId: CULTIVATOR,
      operatorId: 'W-owner',
    });
    expect(underpowered.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(JSON.stringify(dataOf(underpowered))).toContain('150 hp');

    const bare = invoke('activate_work_order', proposed.state, {
      id,
      machineId: TRACTOR_150,
      operatorId: 'W-owner',
    });
    expect(bare.code).toBe('IMPLEMENT_INCOMPATIBLE');

    const lone = invoke('activate_work_order', proposed.state, {
      id,
      machineId: CULTIVATOR,
      operatorId: 'W-owner',
    });
    expect(lone.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(lone.state).toBe(proposed.state);
    expect(fieldOf(lone.state)).toEqual(fieldOf(state));
  });

  test('the shared verdict mirrors the gate for dispatch and auto-resume', () => {
    const state = baseState();
    const order = tillOrder(state);
    const tractor = machineFor(state, TRACTOR_150);
    const weak = machineFor(state, TRACTOR_75);
    const catalogView = { machines: catalog.equipment.machines };
    expect(
      machineCapabilityVerdict(state, order, tractor, catalogView, {
        attachmentId: CULTIVATOR,
      }).ok,
    ).toBe(true);
    expect(
      machineCapabilityVerdict(state, order, weak, catalogView, {
        attachmentId: CULTIVATOR,
      }).code,
    ).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(
      machineCapabilityVerdict(state, order, tractor, catalogView).ok,
    ).toBe(false);
  });
});

describe('FC-02 depth, pass count, seedbed state and depth calibration', () => {
  test('positive: a calibrated 15 cm pass stamps a seedbed and cuts weeds more than 5 cm', () => {
    const deep = tilledField({ depthCm: 15, passes: 1 });
    const shallow = tilledField({ depthCm: 5, passes: 1 });
    expect(deep.seedbedPrepared).toBe(true);
    expect(deep.seedbedQuality ?? 0).toBeGreaterThan(
      shallow.seedbedQuality ?? 0,
    );
    expect(deep.weedSeedbank ?? 1).toBeLessThan(shallow.weedSeedbank ?? 1);
    expect(deep.seedbedYearIndex).toBe(deep.lastTillageYearIndex);
  });

  test('negative: out-of-band depth or pass count refuses the work order', () => {
    const state = baseState();
    const field = fieldOf(state);
    for (const args of [
      { depthCm: 0, passes: 1 },
      { depthCm: 25, passes: 1 },
      { depthCm: 15, passes: 0 },
      { depthCm: 15, passes: 4 },
    ]) {
      const result = createOperationWorkOrder(state, 'till', {
        fieldId: field.id,
        ...args,
      });
      expect(result.code).toBe('VALIDATION_ERROR');
      expect(result.state.workOrders).toHaveLength(0);
    }
    const valid = createOperationWorkOrder(state, 'till', {
      fieldId: field.id,
      depthCm: 15,
      passes: 2,
    });
    expect(valid.code).toBe('OK');
    const created = valid.state.workOrders[0];
    expect(created?.effectData?.kind).toBe('till_soil');
    if (created?.effectData?.kind !== 'till_soil') {
      throw new Error('till work order lost its effect data');
    }
    expect(created.effectData.depthCm).toBe(15);
    expect(created.effectData.passes).toBe(2);
  });

  test('quality helpers are bounded and monotonic in depth and passes', () => {
    expect(tillPassQuality(20, 3)).toBe(1);
    expect(tillPassQuality(5, 1)).toBeLessThan(tillPassQuality(15, 1));
    expect(tillWeedMultiplier(15, 1)).toBeLessThan(tillWeedMultiplier(5, 1));
    expect(tillWeedMultiplier(20, 3)).toBeGreaterThanOrEqual(0.6);
  });

  test('cultivator_depth is a real calibration kind with a fuel consequence', () => {
    expect(CALIBRATION_KINDS).toContain('cultivator_depth');
    expect(CALIBRATION_INTERVAL_DAYS.cultivator_depth).toBe(365);
    expect(
      calibrationFuelUpliftPct({
        planterOverdue: false,
        sprayerOverdue: false,
        combineOverdue: false,
        tyresOverdue: false,
        cultivatorDepthOverdue: true,
      }),
    ).toBeGreaterThan(
      calibrationFuelUpliftPct({
        planterOverdue: false,
        sprayerOverdue: false,
        combineOverdue: false,
        tyresOverdue: false,
      }),
    );
  });

  test('get_field_status publishes the seedbed readout', () => {
    const state = baseState();
    const status = invoke('get_field_status', state, {
      fieldId: fieldOf(state).id,
    });
    expect(status.code).toBe('OK');
    const fields = dataOf(status)['fields'] as readonly Record<
      string,
      unknown
    >[];
    const field = fields[0];
    expect(field?.['seedbedPrepared']).toBe(false);
    expect(field?.['seedbedCurrentYear']).toBe(false);
    expect(typeof field?.['seedbedQuality']).toBe('number');
  });
});

describe('FC-03 the catalog resale anchor is the engine basis', () => {
  test('positive: the opening cultivator reports the anchor and the haircut appraisal', () => {
    const state = baseState();
    const status = invoke('get_machinery_status', state, {});
    expect(status.code).toBe('OK');
    const machines = dataOf(status)['machines'] as readonly Record<
      string,
      unknown
    >[];
    const cultivator = machines.find((m) => m['equipmentId'] === CULTIVATOR);
    expect(cultivator?.['catalogResaleAnchorCents']).toBe(600_000);
    // 1,000,000 full-condition basis × 60 % condition × (1 − 25 % haircut).
    expect(cultivator?.['resaleValueCents']).toBe(450_000);
    expect(cultivator?.['fullConditionValueCents']).toBe(1_000_000);
    expect(
      (cultivator?.['saleQuoteCents'] as number) ?? Number.MAX_SAFE_INTEGER,
    ).toBeLessThanOrEqual(600_000);
  });

  test('negative: the opening basis cannot drift from the catalog anchor', () => {
    expect(() => baseState()).not.toThrow();
    expect(source('engine/scenario.ts')).toContain(
      'resale basis drifted from its catalog anchor',
    );
    expect(source('engine/scenario.ts')).not.toContain(
      'STARTING_FLEET_VALUE_FACTOR',
    );
  });
});

describe('FC-04 lease return is persisted and enforced', () => {
  test('positive: a lease stamps expiry and is repossessed by the Night sweep', () => {
    const state = baseState();
    const leased = invoke('lease_machine', state, {
      equipmentId: CULTIVATOR,
      machineId: 'M-FC-LEASE',
    });
    expect(leased.code).toBe('OK');
    const leaseId = String(dataOf(leased)['machineId']);
    const unit = leased.state.machinery.machines.find(
      (m) => m.machineId === leaseId,
    );
    expect(unit?.leased).toBe(true);
    expect(unit?.leaseExpiryYearIndex).toBeGreaterThanOrEqual(0);

    const expiredState = {
      ...leased.state,
      machinery: {
        machines: (leased.state.machinery.machines ?? []).map((m) =>
          m.machineId === leaseId
            ? {
                ...m,
                leaseExpiryYearIndex: leased.state.clock.yearIndex,
                leaseExpiryDay: leased.state.clock.day - 1,
              }
            : m,
        ),
      },
    };
    const returned = machineryLeaseNight(expiredState, {
      clock: expiredState.clock,
    } as never);
    expect(
      returned.machinery.machines.some((m) => m.machineId === leaseId),
    ).toBe(false);
    expect(returned.notices.some((n) => n.code === 'LEASE_RETURN')).toBe(true);
  });

  test('negative: a leased cultivator cannot be auctioned or sold', () => {
    const state = baseState();
    const leased = invoke('lease_machine', state, {
      equipmentId: CULTIVATOR,
      machineId: 'M-FC-LEASE',
    });
    const leaseId = String(dataOf(leased)['machineId']);
    expect(
      invoke('list_machine_auction', leased.state, {
        machineId: leaseId,
      }).code,
    ).toBe('LEASED_MACHINE');
    expect(
      invoke('sell_machine', leased.state, {
        machineId: leaseId,
      }).code,
    ).toBe('LEASED_MACHINE');
  });
});

describe('FC-05 catalog width and speed are authoritative', () => {
  test('positive: a till plan uses the 4.6 m cultivator, not a 6 m default', () => {
    const state = baseState();
    const field = fieldOf(state);
    const result = createOperationWorkOrder(
      state,
      'till',
      {
        fieldId: field.id,
        attachmentId: CULTIVATOR,
        implementWidthM: 6,
      },
      undefined,
      { equipment: catalog.equipment },
    );
    expect(result.code).toBe('OK');
    const expected = planOperation(
      {
        acres: field.acres,
        widthM: field.widthM,
        lengthM: field.lengthM,
      },
      { implementWidthM: 4.6, speedKmh: 6, baseEfficiency: 0.8 },
    ).areaRateAcH;
    expect(dataOf(result)['areaRateAcH']).toBeCloseTo(expected, 4);
    expect(dataOf(result)['ignoredArgs']).toEqual(
      expect.arrayContaining(['implementWidthM']),
    );
  });

  test('negative: a 30 m caller override is ignored, not multiplied', () => {
    const state = baseState();
    const field = fieldOf(state);
    const result = createOperationWorkOrder(
      state,
      'till',
      {
        fieldId: field.id,
        attachmentId: CULTIVATOR,
        implementWidthM: 30,
      },
      undefined,
      { equipment: catalog.equipment },
    );
    expect(result.code).toBe('OK');
    const expected = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 4.6, speedKmh: 6, baseEfficiency: 0.8 },
    ).areaRateAcH;
    expect(dataOf(result)['areaRateAcH']).toBeCloseTo(expected, 4);
    expect(dataOf(result)['ignoredArgs']).toEqual(
      expect.arrayContaining(['implementWidthM']),
    );
  });
});

describe('FC-06 no phantom fuel tank on the cultivator', () => {
  test('negative: refuel refuses a null-capacity implement', () => {
    const state = baseState();
    const refused = invoke('refuel', state, {
      machineId: CULTIVATOR,
      litres: 500,
      grade: 'winter',
    });
    expect(refused.code).toBe('POWER_UNIT_REQUIRED');
    expect(refused.state).toBe(state);
  });

  test('positive: the tractor still refuels with a bulk tier', () => {
    const state = baseState();
    const ok = invoke('refuel', state, {
      machineId: TRACTOR_150,
      litres: 500,
      grade: 'winter',
    });
    expect(ok.code).toBe('OK');
  });
});

describe('FC-07 cold exposure is keyed to weather, not the fuel regime', () => {
  test('positive: the stock cultivator is eligible for winter exposure', () => {
    expect(machineFor(baseState(), CULTIVATOR).winterExposureEligible).toBe(
      true,
    );
    expect(
      source('engine/machinery-system.ts').includes('winterExposureEligible'),
    ).toBe(true);
  });

  test('negative: a laid-up machine is skipped by the cold-soak loop', () => {
    const text = source('engine/machinery-system.ts');
    expect(text).toContain('if (machine.laidUp !== true) return false;');
  });
});

describe('FC-08 service due is observable and auto-scheduled', () => {
  test('positive: 100 engine-hours raises due status and names schedule_maintenance', () => {
    const state = baseState();
    const tractor = machineFor(state, TRACTOR_150);
    const worn = {
      ...tractor,
      engineHours: 100,
      lastServiceEngineHours: 0,
    };
    expect(machineHoursUntilService(worn)).toBeLessThanOrEqual(0);
    expect(machineServiceOverdue(worn)).toBe(true);
    const text = source('engine/machinery-system.ts');
    expect(text).toContain("code: 'SERVICE_DUE'");
    expect(text).toContain('schedule_maintenance');
    expect(text).toContain('machineServiceOverdue(machine)');
  });

  test('negative: an unscheduled fresh machine is not overdue', () => {
    const tractor = machineFor(baseState(), TRACTOR_150);
    expect(machineServiceOverdue({ ...tractor, engineHours: 0 })).toBe(false);
  });
});

describe('FC-09 planting consumes a same-year prepared seedbed', () => {
  const plant = {
    cropId: 'corn',
    acres: 10,
    effectData: {
      kind: 'plant_crop' as const,
      cropId: 'corn',
      seedUnits: 100,
      seedUnit: 'seeds',
      populationFactor: 1,
    },
  };

  test('positive: a same-year seedbed lifts establishment; deeper is better', () => {
    const baseline = plantingSeedbedFactor(plant);
    const prepared = plantingSeedbedFactor({
      ...plant,
      seedbedPrepared: true,
      seedbedQuality: 0.5,
      seedbedYearIndex: 1,
      currentYearIndex: 1,
    });
    const deep = plantingSeedbedFactor({
      ...plant,
      seedbedPrepared: true,
      seedbedQuality: 1,
      seedbedYearIndex: 1,
      currentYearIndex: 1,
    });
    expect(prepared).toBeGreaterThan(baseline);
    expect(deep).toBeGreaterThan(prepared);
  });

  test('negative: stale or unworked ground earns no seedbed bonus', () => {
    const baseline = plantingSeedbedFactor(plant);
    expect(
      plantingSeedbedFactor({
        ...plant,
        seedbedPrepared: true,
        seedbedQuality: 1,
        seedbedYearIndex: 0,
        currentYearIndex: 1,
      }),
    ).toBe(baseline);
    expect(plantingSeedbedFactor(plant)).toBe(baseline);
    expect(
      source('engine/crop-completion.ts').includes('seedbedFactorApplied'),
    ).toBe(true);
  });
});

describe('FC-10 yard repair requires a skilled crew hand', () => {
  test('negative: a low-skill hired hand is refused without mutation', () => {
    const state = baseState();
    const worker = {
      id: 'W-002',
      role: 'tractor_operator',
      skill: 0.3,
      hourlyWageCents: 2_500,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
    } as unknown as NonNullable<State['labour']>['workers'][number];
    const staged: State = {
      ...state,
      labour: { wagesPayableCents: 0, workers: [worker] },
      inventory: [
        ...state.inventory,
        {
          id: 'LOT-FC-PARTS',
          productId: 'spare-parts',
          quantity: 2,
          unit: 'each',
          valueCents: 100,
        },
      ],
    };
    const result = invoke('repair_machine', staged, {
      machineId: CULTIVATOR,
      vendor: 'yard',
      conditionGain: 10,
      workerId: worker.id,
    });
    expect(result.code).toBe('INSUFFICIENT_SKILL');
    expect(result.state).toBe(staged);
  });

  test('positive: the owner-only yard path is gated through W-owner', () => {
    expect(source('tools/registry/machinery-repair.ts')).toContain("'W-owner'");
    expect(source('tools/registry/machinery-repair.ts')).toContain(
      'REPAIR_YARD_LABOUR_HOURS',
    );
  });
});

describe('FC-11 lay_up_machine accepts the machine_id alias', () => {
  test('positive: snake_case posts once and stamps lay-up', () => {
    const state = baseState();
    const result = invoke('lay_up_machine', state, {
      machine_id: CULTIVATOR,
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.machinery.machines.find((m) => m.machineId === CULTIVATOR)
        ?.laidUp,
    ).toBe(true);
  });

  test('negative: the hand-written schema admits machine_id but not bogus', () => {
    const text = source('tools/registry/machinery-logistics.ts');
    expect(text).toContain("machine_id: { type: 'string' }");
    expect(invoke('lay_up_machine', baseState(), { bogus: 1 }).code).toBe(
      'UNKNOWN_MACHINE',
    );
  });
});

describe('FC-12 attach/switch hours are charged once', () => {
  test('positive: a live order records the 0.5 h changeover', () => {
    const state = baseState();
    const proposed = invoke('start_work_order', state, {
      operation: 'till',
      fieldId: fieldOf(state).id,
      acres: 10,
    });
    const staged: State = {
      ...proposed.state,
      workOrders: [
        activateWorkOrder(
          reserveWorkOrder(tillOrder(proposed.state), TRACTOR_150, 'W-owner'),
          proposed.state.clock.ticks,
        ),
      ],
    };
    const configured = invoke('configure_machine', staged, {
      machineId: TRACTOR_150,
      attachmentId: CULTIVATOR,
    });
    expect(configured.code).toBe('OK');
    expect(dataOf(configured)['switchHours']).toBe(0.5);
    expect(configured.state.workOrders[0]?.switchHoursPending).toBe(0.5);
  });

  test('negative: a yard preview changes no order hours', () => {
    const state = baseState();
    const preview = invoke('configure_machine', state, {
      machineId: TRACTOR_150,
      attachmentId: CULTIVATOR,
      operation: 'till',
    });
    expect(preview.code).toBe('OK');
    expect(
      preview.state.workOrders.every((o) => o.switchHoursPending === undefined),
    ).toBe(true);
  });
});

describe('FC-13 completion wear keeps weather context', () => {
  test('positive: completion pricing uses the forced weather context', () => {
    const text = source('engine/scheduler/index.ts');
    expect(text).toContain('forcedWorkWeatherContext(next, order)');
    expect(text).toContain('weatherWearMultiplier(weather)');
  });

  test('negative: no duplicate un-priced completion wear write remains', () => {
    const text = source('engine/scheduler/index.ts');
    expect(text).not.toContain('applyMachineWear(');
  });
});

describe('FC-14 the tractor + implement pair is modeled', () => {
  test('positive: activation stamps the power unit behind the cultivator', () => {
    const state = baseState();
    const proposed = invoke('start_work_order', state, {
      operation: 'till',
      fieldId: fieldOf(state).id,
      acres: 10,
    });
    const activated = invoke('activate_work_order', proposed.state, {
      id: dataOf(proposed)['id'],
      machineId: TRACTOR_150,
      attachmentId: CULTIVATOR,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    expect(activated.state.workOrders[0]?.powerUnitId).toBe(TRACTOR_150);
    expect(activated.state.workOrders[0]?.configuredAttachmentId).toBe(
      CULTIVATOR,
    );
  });

  test('negative: no power unit is claimed without a mounted implement', () => {
    const state = baseState();
    const order = tillOrder(state);
    const bound = activateWorkOrder(
      reserveWorkOrder(order, TRACTOR_150, 'W-owner'),
      state.clock.ticks,
    );
    expect(bound.powerUnitId).toBeUndefined();
    expect(source('engine/machinery-system.ts')).toContain('workingMachineId');
  });
});

/** Guards against an accidentally expanded or stale till effect union. */
describe('work-order effect contract', () => {
  test('till_soil is a recognized work-order effect kind', () => {
    const effect: WorkOrderEffectData = {
      kind: 'till_soil',
      depthCm: 15,
      passes: 1,
    };
    expect(effect.kind).toBe('till_soil');
  });
});

describe('finding FC-01 cultivator depth calibration reaches the tractor tank draw', () => {
  test('an overdue cultivator_depth stamp raises the tank draw by the shared 3 percent', () => {
    const state = baseState();
    const tractor = machineFor(state, TRACTOR_150);
    const cultivator = machineFor(state, CULTIVATOR);
    const base = {
      ...state,
      clock: { ...state.clock, yearIndex: 1, day: 10 },
    };
    const order: WorkOrderState = {
      ...tillOrder(base),
      machineId: tractor.machineId,
      operatorId: 'W-owner',
      status: 'active',
      lastProgressTick: base.clock.ticks,
      lastProgressHours: 10,
      configuredAttachmentId: CULTIVATOR,
    };
    const ordinal = dayOrdinal(base.clock.yearIndex, base.clock.day);
    const withStamp = (stamp: number): State => ({
      ...base,
      machinery: {
        machines: base.machinery.machines.map((machine) =>
          machine.machineId === cultivator.machineId
            ? { ...machine, calibrationDays: { cultivator_depth: stamp } }
            : machine,
        ),
      },
      workOrders: [order],
    });
    const run = (stamp: number): State =>
      createMachinerySystem().run(withStamp(stamp), {
        completedClock: base.clock,
        seed: 'fc-01-depth',
      }) as State;
    const fresh = run(ordinal);
    const overdue = run(0);
    const before = tractor.fuelTankL ?? 0;
    const freshDrop = before - (machineFor(fresh, TRACTOR_150).fuelTankL ?? 0);
    const overdueDrop =
      before - (machineFor(overdue, TRACTOR_150).fuelTankL ?? 0);
    expect(freshDrop).toBeGreaterThan(0);
    expect(overdueDrop / freshDrop).toBeGreaterThan(1.025);
    expect(overdueDrop / freshDrop).toBeLessThan(1.035);
  });
});

describe('finding FC-02 used purchase books the used listing as its appraisal basis', () => {
  test('the used cultivator does not take a same-day >50 % write-down', () => {
    const state = baseState();
    const withoutCultivator = {
      ...state,
      machinery: {
        machines: state.machinery.machines.filter(
          (machine) => machine.equipmentId !== CULTIVATOR,
        ),
      },
    };
    const purchased = invoke('buy_machine', withoutCultivator, {
      equipmentId: CULTIVATOR,
      used: true,
    });
    expect(purchased.code).toBe('OK');
    const cultivatorMachine = purchased.state.machinery.machines.find(
      (candidate) => candidate.equipmentId === CULTIVATOR,
    );
    expect(cultivatorMachine?.condition).toBe(USED_MACHINE_CONDITION);
    expect(cultivatorMachine?.fullConditionValueCents).toBe(
      usedMarketFullConditionBasisCents(
        630_000,
        USED_MACHINE_CONDITION,
        USED_MACHINE_ENGINE_HOURS,
        0,
      ),
    );
    expect(cultivatorMachine?.resaleValueCents).toBe(472_500);
    expect(cultivatorMachine?.resaleValueCents).toBeGreaterThanOrEqual(
      0.5 * 630_000,
    );
  });
});

describe('finding FC-03 status publishes the cultivator speed and derived rate', () => {
  test('workingSpeedKph and acresPerHour match the capacity plan', () => {
    const state = baseState();
    const status = invoke('get_machinery_status', state, {});
    expect(status.code).toBe('OK');
    const rows = dataOf(status)['equipmentCatalog'] as Record<
      string,
      unknown
    >[];
    const cultivator = rows.find((row) => row['equipmentId'] === CULTIVATOR);
    expect(cultivator?.['workingSpeedKph']).toBe(6);
    expect(cultivator?.['acresPerHour']).toBeCloseTo(areaRateAcHFor(4.6, 6), 6);
    const field = fieldOf(state);
    const created = createOperationWorkOrder(
      state,
      'till',
      {
        fieldId: field.id,
        attachmentId: CULTIVATOR,
      },
      undefined,
      { equipment: catalog.equipment },
    );
    expect(created.code).toBe('OK');
    expect(cultivator?.['acresPerHour']).toBeCloseTo(
      dataOf(created)['areaRateAcH'] as number,
      6,
    );
  });
});

describe('finding FC-04 engine buyMachine enforces duplicate and tier guards', () => {
  test('a second cultivator and an unqualified T2 purchase are refused', () => {
    const state = baseState();
    const cultivator = machineFor(state, CULTIVATOR);
    const machineCount = state.machinery.machines.length;
    expect(() =>
      buyMachine(
        state,
        { ...cultivator, machineId: 'M-DUP-CULTIVATOR' },
        1000,
        { cashAlreadyPosted: true },
      ),
    ).toThrow('duplicate equipment');
    expect(state.machinery.machines).toHaveLength(machineCount);
    expect(() =>
      buyMachine(
        state,
        {
          machineId: 'M-T2-PLANTER',
          equipmentId: 'planter_16row',
          condition: 100,
          engineHours: 0,
          resaleValueCents: 0,
        },
        1000,
        { cashAlreadyPosted: true },
      ),
    ).toThrow('tier not qualified');
  });
});

describe('finding FC-05 no dead legacy auction age curve remains', () => {
  test('legacy 4 %/yr constants are gone and the single appraisal rate is live', () => {
    const machinery = source('engine/machinery.ts');
    expect(machinery).not.toContain('AUCTION_HOURS_SCALE');
    expect(machinery).not.toContain('AUCTION_AGE_DEPRECIATION_PER_YEAR');
    expect(machinery).not.toContain('AUCTION_MIN_AGE_FACTOR');
    const friction = source('engine/transaction-friction.ts');
    expect(friction).toContain('APPRAISAL_AGE_DEPRECIATION_PER_YEAR_PCT');
    expect(friction).toContain(
      'APPRAISAL_AGE_DEPRECIATION_PER_YEAR_PCT = 0.05',
    );
  });
});

describe('finding FC-07 catalog implement weight is a till compaction floor', () => {
  test('a till order with no configure weight uses the catalog 2400 kg floor', () => {
    const state = baseState();
    const order: WorkOrderState = {
      ...tillOrder(state),
      configuredAttachmentId: CULTIVATOR,
    };
    const catalogOnly = machinePhysicsForOrder(state, order);
    expect(catalogOnly.implementWeightKg).toBe(2400);
    const withConfigure = (weightKg: number) =>
      machinePhysicsForOrder(
        {
          ...state,
          machinery: {
            machines: state.machinery.machines.map((machine) =>
              machine.equipmentId === CULTIVATOR
                ? { ...machine, configure: { implementWeightKg: weightKg } }
                : machine,
            ),
          },
        },
        order,
      );
    expect(withConfigure(0).implementWeightKg).toBe(2400);
    expect(withConfigure(4000).implementWeightKg).toBe(4000);
  });
});
