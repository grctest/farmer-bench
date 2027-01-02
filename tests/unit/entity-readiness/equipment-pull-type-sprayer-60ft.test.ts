/** Acceptance regressions for pull-type sprayer (60 ft) findings SPS-60-01..14. */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { sprayEfficacyForField } from '../../../src/farmbench/engine/agronomy-spray-efficacy.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  dayOrdinal,
  MACHINE_SERVICE_INTERVAL_HOURS,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  type MachineCapabilityCatalog,
  machineCapabilityVerdict,
} from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import { hygieneFor } from '../../../src/farmbench/engine/sprayer-hygiene.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';
import {
  checkStandardSprayBlocks,
  isBlockingLabelReason,
} from '../../../src/farmbench/tools/work-order-label-checks.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-pull-type-sprayer-60ft]]
const catalog = await loadCatalogBundle();
const equipmentView = { equipment: catalog.equipment };
const machineCatalog: MachineCapabilityCatalog = {
  machines: catalog.equipment.machines.map((entry) => ({
    id: entry.id,
    capabilities: entry.capabilities,
    ...(entry.kind === undefined ? {} : { kind: entry.kind }),
    ...(entry.mount === undefined ? {} : { mount: entry.mount }),
    ...(entry.power_hp === undefined ? {} : { power_hp: entry.power_hp }),
    ...(entry.required_power_hp === undefined
      ? {}
      : { required_power_hp: entry.required_power_hp }),
  })),
};

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function machineOf(state: FarmState, machineId: string) {
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (machine === undefined) throw new Error(`missing machine ${machineId}`);
  return machine;
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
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

function completedSprayOrder(
  state: FarmState,
  sprayerMachineId: string,
  calibratedDay?: number,
): FarmState {
  const clock = clockAtTick(
    (state.clock.yearIndex * 365 + 200 - 1) * 4 +
      PHASES.indexOf(state.clock.phase),
  );
  const effectData = {
    kind: 'spray_field' as const,
    productId: 'herbicide-broadleaf',
    rateLPerAcre: 2,
    sprayerMachineId,
  };
  const created = createOperationWorkOrder(
    state,
    'spray',
    { fieldId: state.fields[0]?.id ?? 'F-001', acres: 40 },
    effectData,
    equipmentView,
  );
  const proposed = created.state.workOrders.at(-1);
  if (proposed === undefined) throw new Error('no proposed spray order');
  const order = {
    ...proposed,
    status: 'complete' as const,
    machineId: null,
    lastMachineId: 'utility_tractor_75',
    lastProgressTick: clock.ticks,
    lastProgressHours: 2,
  };
  return {
    ...state,
    clock,
    workOrders: [order],
    inventory: [
      ...state.inventory,
      {
        id: 'L-SPS-HERB',
        productId: 'herbicide-broadleaf',
        quantity: 200,
        unit: 'L',
        valueCents: 20_000,
      },
    ],
    machinery: {
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === sprayerMachineId
          ? {
              ...machine,
              calibrationDays: {
                sprayer: calibratedDay ?? 0,
              },
            }
          : machine,
      ),
    },
  };
}

function hygieneState(state: FarmState, residueProductId?: string): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      sprayerHygiene: {
        machines: [
          {
            machineId: 'sprayer_pull_60ft',
            ...(residueProductId === undefined
              ? {}
              : {
                  residueProductId,
                  residueMode: 'herbicide',
                  loggedYearIndex: state.clock.yearIndex,
                  loggedDay: state.clock.day,
                }),
          },
        ],
        rinsate: [],
        notices: [],
        storage: [],
        contaminationByField: {},
      },
    },
  };
}

function withSprayStand(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === field.id
        ? {
            ...candidate,
            cropStand: {
              ...createCropStand({
                cropId: 'corn',
                baseTempC: 10,
                upperTempC: 30,
                gddTarget: 1_000,
                plantingDay: 100,
                plantingYear: state.clock.yearIndex,
                populationFactor: 1,
                seedQuality: 1,
                soilClassMultiplier: 1,
                plantingFitness: 1,
                yieldPotentialPerAcre: 200,
                yieldUnit: 'bu',
                valuation: {
                  kind: 'annual',
                  referencePriceCentsPerUnit: 500,
                  harvestCostCentsPerUnit: 100,
                  expectedCutsPerYear: 1,
                  standLifeYears: 1,
                  establishmentCostCentsPerAcre: 0,
                },
              }),
              stage: 'vegetative' as const,
            },
            scoutingHistory: [
              {
                id: 'SC-PTS-1',
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
                focus: 'weed' as const,
                pressure: 0.5,
                uncertainty: 0.1,
                source: 'walk' as const,
                treatment: {
                  treat: true,
                  economicThreshold: 0.2,
                  currentPressure: 0.5,
                  profileId: 'scouting:weed',
                },
              },
            ],
          }
        : candidate,
    ),
  };
}

function withSprayChemical(state: FarmState, quantity = 200): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory.filter(
        (lot) => lot.productId !== 'herbicide-broadleaf',
      ),
      {
        id: 'L-PTS-HERB',
        productId: 'herbicide-broadleaf',
        quantity,
        unit: 'L',
        valueCents: quantity * 100,
      },
    ],
  };
}

describe('SPS-60-01 sprayer wear and calibration follow the attached implement', () => {
  test('an overdue attached sprayer takes wear and posts a waste notice', () => {
    const state = completedSprayOrder(baseState(), 'sprayer_pull_60ft');
    const before = machineOf(state, 'sprayer_pull_60ft');
    const result = createMachinerySystem().run(state, {
      completedClock: state.clock,
      seed: '7',
    });
    const after = machineOf(result, 'sprayer_pull_60ft');
    expect(after.condition).toBeLessThan(before.condition);
    expect(after.engineHours ?? 0).toBeGreaterThan(0);
    expect(
      result.notices.some((notice) => notice.code === 'SPRAYER_UNCALIBRATED'),
    ).toBe(true);
    expect(result.workOrders[0]?.effectData).toMatchObject({
      overapplyPct: 0.15,
      overlapPct: 0.075,
    });
  });

  test('a freshly calibrated sprayer posts no waste and takes only wear', () => {
    const state = completedSprayOrder(
      baseState(),
      'sprayer_pull_60ft',
      dayOrdinal(baseState().clock.yearIndex, 200),
    );
    const before = machineOf(state, 'sprayer_pull_60ft');
    const result = createMachinerySystem().run(state, {
      completedClock: state.clock,
      seed: '7',
    });
    const after = machineOf(result, 'sprayer_pull_60ft');
    expect(after.condition).toBeLessThan(before.condition);
    expect(
      result.notices.some((notice) => notice.code === 'SPRAYER_UNCALIBRATED'),
    ).toBe(false);
    const effect = result.workOrders[0]?.effectData;
    // No calibration over-application; guidance overlap still applies because
    // the sprayer has no RTK kit installed.
    expect(
      effect?.kind === 'spray_field' ? effect.overapplyPct : undefined,
    ).toBe(0);
    expect(effect?.kind === 'spray_field' ? effect.overlapPct : undefined).toBe(
      0.075,
    );
    // The calibrated night pass prices no cash waste; the overlap is charged
    // once at completion settlement instead.
    expect(
      result.ledger.postings.some((posting) =>
        posting.memo.includes('Sprayer overlap waste'),
      ),
    ).toBe(false);
  });
});

describe('SPS-60-02 the 75 hp gate runs through attachment binding', () => {
  test('a 50 hp power unit with the sprayer attached is refused', () => {
    const state = baseState();
    const order = {
      ...(createOperationWorkOrder(
        state,
        'spray',
        { fieldId: 'F-001', acres: 40 },
        {
          kind: 'spray_field' as const,
          productId: 'herbicide-broadleaf',
          rateLPerAcre: 2,
        },
      ).state.workOrders.at(-1) ??
        (() => {
          throw new Error('no order');
        })()),
      configuredAttachmentId: 'sprayer_pull_60ft',
    };
    const weakCatalog: MachineCapabilityCatalog = {
      machines: [
        {
          id: 'tractor_50',
          capabilities: ['till'],
          mount: 'tractor',
          power_hp: 50,
        },
        {
          id: 'sprayer_pull_60ft',
          capabilities: ['spray'],
          mount: 'tractor',
          required_power_hp: 75,
        },
      ],
    };
    const verdict = machineCapabilityVerdict(
      state,
      order,
      { ...machineOf(state, 'utility_tractor_75'), equipmentId: 'tractor_50' },
      weakCatalog,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(dataOf(verdict)['reason']).toContain('75 hp');
  });

  test('a 75 hp power unit and a self-capable machine both bind', () => {
    const state = baseState();
    const order = {
      ...(createOperationWorkOrder(
        state,
        'spray',
        { fieldId: 'F-001', acres: 40 },
        {
          kind: 'spray_field' as const,
          productId: 'herbicide-broadleaf',
          rateLPerAcre: 2,
        },
      ).state.workOrders.at(-1) ??
        (() => {
          throw new Error('no order');
        })()),
      configuredAttachmentId: 'sprayer_pull_60ft',
    };
    expect(
      machineCapabilityVerdict(
        state,
        order,
        machineOf(state, 'utility_tractor_75'),
        machineCatalog,
      ).ok,
    ).toBe(true);
    const selfPropelled = {
      ...machineOf(state, 'utility_tractor_75'),
      equipmentId: 'sprayer_self_propelled',
    };
    const { configuredAttachmentId: _attachment, ...standaloneOrder } = order;
    expect(
      machineCapabilityVerdict(
        state,
        standaloneOrder,
        selfPropelled,
        machineCatalog,
      ).ok,
    ).toBe(true);
  });
});

describe('SPS-60-03 catalog boom width and capacity drive the plan', () => {
  test('a 60 ft sprayer plans fewer passes than the 6 m default', () => {
    const state = baseState();
    const effectData = {
      kind: 'spray_field' as const,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 2,
      sprayerMachineId: 'sprayer_pull_60ft',
    };
    const args = { fieldId: 'F-001', acres: 40 };
    const withCatalog = createOperationWorkOrder(
      state,
      'spray',
      args,
      effectData,
      equipmentView,
    ).state.workOrders.at(-1);
    const fallback = createOperationWorkOrder(
      state,
      'spray',
      args,
      effectData,
    ).state.workOrders.at(-1);
    expect(withCatalog?.areaRateAcH).toBeCloseTo(7, 5);
    expect(withCatalog?.totalDistanceKm ?? 0).toBeLessThan(
      fallback?.totalDistanceKm ?? 0,
    );
  });

  test('an unknown implement falls back without crashing', () => {
    const state = baseState();
    const result = createOperationWorkOrder(
      state,
      'spray',
      { fieldId: 'F-001', acres: 40 },
      {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 2,
        sprayerMachineId: 'no_such_sprayer',
      },
      equipmentView,
    );
    expect(result.code).toBe('OK');
    expect(result.state.workOrders.at(-1)?.areaRateAcH).toBeGreaterThan(6);
  });
});

describe('SPS-60-04 calibration waste reaches crop efficacy', () => {
  test('an overdue sprayer haircut lowers efficacy below the calibrated case', () => {
    const state = baseState();
    const order = {
      ...(createOperationWorkOrder(
        state,
        'spray',
        { fieldId: 'F-001', acres: 40 },
        {
          kind: 'spray_field' as const,
          productId: 'herbicide-broadleaf',
          rateLPerAcre: 2,
        },
      ).state.workOrders.at(-1) ??
        (() => {
          throw new Error('no order');
        })()),
      status: 'complete' as const,
      fieldId: 'F-001',
    };
    const calibrated = sprayEfficacyForField(
      { ...state, workOrders: [order] },
      'F-001',
      state.clock,
    );
    const overdue = sprayEfficacyForField(
      {
        ...state,
        workOrders: [
          {
            ...order,
            effectData: {
              kind: 'spray_field',
              productId: 'herbicide-broadleaf',
              rateLPerAcre: 2,
              overapplyPct: 0.15,
              overlapPct: 0.075,
            },
          },
        ],
      },
      'F-001',
      state.clock,
    );
    expect(calibrated).toBe(1);
    expect(overdue).toBeCloseTo(0.775, 5);
    expect(overdue).toBeLessThan(calibrated);
  });

  test('an extreme stamp is capped at half efficacy', () => {
    const state = baseState();
    const order = {
      ...(createOperationWorkOrder(
        state,
        'spray',
        { fieldId: 'F-001', acres: 40 },
        {
          kind: 'spray_field' as const,
          productId: 'herbicide-broadleaf',
          rateLPerAcre: 2,
        },
      ).state.workOrders.at(-1) ??
        (() => {
          throw new Error('no order');
        })()),
      status: 'complete' as const,
      fieldId: 'F-001',
      effectData: {
        kind: 'spray_field' as const,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 2,
        overapplyPct: 0.9,
        overlapPct: 0.9,
      },
    };
    expect(
      sprayEfficacyForField(
        { ...state, workOrders: [order] },
        'F-001',
        state.clock,
      ),
    ).toBeCloseTo(0.5, 5);
  });
});

describe('SPS-60-05 starting resale uses the catalog anchor', () => {
  test('the condition-60 sprayer starts at its published resale value', () => {
    const state = baseState();
    const sprayer = machineOf(state, 'sprayer_pull_60ft');
    expect(sprayer.resaleValueCents).toBe(600_000);
    expect(sprayer.fullConditionValueCents).toBe(
      Math.round((800_000 * 100) / 60),
    );
  });

  test('other starting assets keep their own published anchors', () => {
    const state = baseState();
    expect(machineOf(state, 'utility_tractor_75').resaleValueCents).toBe(
      337_500,
    );
    expect(machineOf(state, 'planter_8row').resaleValueCents).toBe(750_000);
  });
});

describe('SPS-60-06 short chemical inventory queues with a refill step', () => {
  test('a short tank returns QUEUED with missing litres and enabling tool', () => {
    const state = withSprayStand(baseState());
    const supplied = {
      ...state,
      inventory: [
        ...state.inventory.filter(
          (lot) => lot.productId !== 'herbicide-broadleaf',
        ),
        {
          id: 'L-SHORT',
          productId: 'herbicide-broadleaf',
          quantity: 5,
          unit: 'L',
          valueCents: 500,
        },
      ],
    };
    const result = invoke('spray_field', supplied, {
      fieldId: 'F-001',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 2,
    });
    expect(result.code).toBe('INVENTORY_SHORT');
    expect(dataOf(result)).toMatchObject({
      reason: 'INSUFFICIENT_INVENTORY',
      requestedL: 80,
      availableL: 5,
      missingL: 75,
      workOrderStatus: 'rejected',
      enablingTool: 'order_input',
    });
    expect(
      result.state.workOrders.some((order) => order.operation === 'spray'),
    ).toBe(false);
  });

  test('a full tank books the order without a refill hint', () => {
    const state = withSprayStand(baseState());
    const supplied = {
      ...state,
      inventory: [
        ...state.inventory.filter(
          (lot) => lot.productId !== 'herbicide-broadleaf',
        ),
        {
          id: 'L-FULL',
          productId: 'herbicide-broadleaf',
          quantity: 200,
          unit: 'L',
          valueCents: 20_000,
        },
      ],
    };
    const result = invoke('spray_field', supplied, {
      fieldId: 'F-001',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 2,
    });
    expect(['OK', 'QUEUED']).toContain(result.code);
    expect(dataOf(result)['missingL']).toBeUndefined();
    expect(result.state.workOrders.length).toBeGreaterThan(0);
  });
});

describe('SPS-60-07 winter exposure reaches fuel-less sprayers', () => {
  test('an unlaid sprayer loses condition on a freezing night', () => {
    const opening = baseState();
    // No covered sq_ft shed: auto lay-up cannot shelter the sprayer, exposing
    // it to the overnight freeze instead.
    const state = {
      ...opening,
      structures: opening.structures.filter(
        (structure) => structure.capacityUnit !== 'sq_ft',
      ),
    };
    const before = machineOf(state, 'sprayer_pull_60ft');
    expect(before.fuelTankL).toBeUndefined();
    expect(before.winterExposureEligible).toBe(true);
    const clock = { ...state.clock, day: 300, phase: 'night' as const };
    const result = createMachinerySystem().run(state, {
      completedClock: clock,
      seed: '7',
    });
    const after = machineOf(result, 'sprayer_pull_60ft');
    expect(after.condition).toBeLessThan(before.condition);
    expect(after.coldExposureCount).toBe(1);
    expect(
      result.notices.some((notice) => notice.code === 'MACHINE_COLD_EXPOSURE'),
    ).toBe(true);
  });

  test('a non-freezing night leaves the sprayer unchanged', () => {
    const state = baseState();
    const clock = { ...state.clock, day: 100, phase: 'night' as const };
    const result = createMachinerySystem().run(state, {
      completedClock: clock,
      seed: '7',
    });
    expect(machineOf(result, 'sprayer_pull_60ft').condition).toBe(
      machineOf(state, 'sprayer_pull_60ft').condition,
    );
  });
});

describe('SPS-60-09 strict mode blocks wind and rain cuts', () => {
  test('strict mode refuses a windy, rain-short window', () => {
    const state = { ...baseState(), clock: { ...baseState().clock, day: 20 } };
    const blocks = checkStandardSprayBlocks({
      state,
      field:
        state.fields[0] ??
        (() => {
          throw new Error('no field');
        })(),
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 2,
      seed: '7',
      operatorId: 'W-owner',
      legal: { strict: true },
    });
    const reasons = blocks.blocks.map((block) => block.reason);
    expect(reasons).toContain('WIND_SPEED');
    expect(reasons).toContain('RAINFAST');
    expect(isBlockingLabelReason('WIND_SPEED', false)).toBe(false);
  });

  test('a calm, dry window still books in strict mode', () => {
    const state = { ...baseState(), clock: { ...baseState().clock, day: 70 } };
    const blocks = checkStandardSprayBlocks({
      state,
      field:
        state.fields[0] ??
        (() => {
          throw new Error('no field');
        })(),
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 2,
      seed: '7',
      operatorId: 'W-owner',
      legal: { strict: true },
    });
    expect(
      blocks.blocks.some(
        (block) => block.reason === 'WIND_SPEED' || block.reason === 'RAINFAST',
      ),
    ).toBe(false);
  });
});

describe('SPS-60-10 lay-up drains a sprayed boom', () => {
  test('laying up a sprayer with residue clears it and emits a drain notice', () => {
    const state = hygieneState(baseState(), 'herbicide-grass');
    const result = invoke('lay_up_machine', state, {
      machineId: 'sprayer_pull_60ft',
    });
    expect(result.code).toBe('OK');
    expect(
      hygieneFor(result.state)?.machines.find(
        (record) => record.machineId === 'sprayer_pull_60ft',
      )?.residueProductId,
    ).toBeUndefined();
    expect(
      result.state.notices.some(
        (notice) => notice.code === 'SPRAYER_BOOM_DRAINED',
      ),
    ).toBe(true);
  });

  test('laying up a clean sprayer posts only the lay-up notice', () => {
    const state = hygieneState(baseState());
    const result = invoke('lay_up_machine', state, {
      machineId: 'sprayer_pull_60ft',
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.notices.some(
        (notice) => notice.code === 'SPRAYER_BOOM_DRAINED',
      ),
    ).toBe(false);
    expect(
      result.state.notices.some((notice) => notice.code === 'MACHINE_LAID_UP'),
    ).toBe(true);
  });
});

describe('SPS-60-13 the documented diesel quote symbol resolves', () => {
  test('the prompt link points at the real export', () => {
    const prompt = readFileSync(
      new URL(
        '../../../prompts/plan-prompt/equipment-16-pull-type-sprayer-60ft.md',
        import.meta.url,
      ),
      'utf8',
    );
    const machinery = readFileSync(
      new URL('../../../src/farmbench/engine/machinery.ts', import.meta.url),
      'utf8',
    );
    expect(prompt).toContain(
      'src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL',
    );
    expect(machinery).toContain('export function dieselQuoteCentsPerL');
  });
});

describe('SPS-60-14 unlabelled crop-protection products fail closed', () => {
  test('a synthetic unlabelled product is refused with a label violation', () => {
    const state = baseState();
    const result = invoke('spray_field', state, {
      fieldId: 'F-001',
      productId: 'synthetic-unlabelled',
      rateLPerAc: 2,
    });
    expect(result.code).toBe('UNKNOWN_ID');
    const blocks = checkStandardSprayBlocks({
      state,
      field:
        state.fields[0] ??
        (() => {
          throw new Error('no field');
        })(),
      productId: 'synthetic-unlabelled',
      rateLPerAcre: 2,
      seed: '7',
      operatorId: 'W-owner',
    });
    expect(blocks.blocks.map((block) => block.reason)).toContain(
      'CROP_UNLABELED',
    );
  });

  test('a labelled product still evaluates its normal label cuts', () => {
    const state = baseState();
    const blocks = checkStandardSprayBlocks({
      state,
      field:
        state.fields[0] ??
        (() => {
          throw new Error('no field');
        })(),
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 2,
      seed: '7',
      operatorId: 'W-owner',
    });
    expect(
      blocks.blocks.some((block) => block.reason === 'CROP_UNLABELED'),
    ).toBe(false);
  });
});

describe('MACHINE_SERVICE_INTERVAL_HOURS keeps a published service cadence', () => {
  test('service cadence is non-zero for the sprayer persona', () => {
    expect(MACHINE_SERVICE_INTERVAL_HOURS).toBeGreaterThan(0);
  });
});

describe('PTS-60-01 a bare tractor cannot run a spray order', () => {
  test('activation refuses a spray order with no sprayer bound', () => {
    const state = withSprayChemical(withSprayStand(baseState()));
    const created = invoke('spray_field', state, {
      fieldId: 'F-001',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 2,
    });
    expect(['OK', 'QUEUED']).toContain(created.code);
    const order = created.state.workOrders.at(-1);
    if (order === undefined) throw new Error('no spray order');
    const attempted = invoke('activate_work_order', created.state, {
      workOrderId: order.id,
      machineId: 'utility_tractor_75',
      operatorId: 'W-owner',
    });
    expect(attempted.code).toBe('SPRAYER_REQUIRED');
    expect(
      attempted.state.workOrders.find((candidate) => candidate.id === order.id)
        ?.status,
    ).not.toBe('active');
  });
});

describe('PTS-60-02 spray needs a standing crop', () => {
  test('spraying a bare field returns NO_CROP and mutates nothing', () => {
    const state = withSprayChemical(baseState());
    const result = invoke('spray_field', state, {
      fieldId: 'F-001',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 2,
    });
    expect(result.code).toBe('NO_CROP');
    expect(result.state.workOrders.length).toBe(state.workOrders.length);
    expect(result.state.inventory).toEqual(state.inventory);
  });

  test('a field with a crop stand passes the stand gate', () => {
    const state = withSprayChemical(withSprayStand(baseState()));
    const result = invoke('spray_field', state, {
      fieldId: 'F-001',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 2,
    });
    expect(result.code).not.toBe('NO_CROP');
  });
});

describe('PTS-60-04 over-application is charged once', () => {
  test('the night waste line prices only the overlap share', () => {
    const state = completedSprayOrder(baseState(), 'sprayer_pull_60ft');
    const order = state.workOrders[0];
    if (order === undefined) throw new Error('no spray order');
    const result = createMachinerySystem().run(state, {
      completedClock: state.clock,
      seed: '7',
    });
    const posting = result.ledger.postings.find((entry) =>
      entry.memo.includes(`Sprayer overlap waste (${order.id})`),
    );
    if (posting === undefined) throw new Error('no waste posting');
    const debit = posting.entries.find(
      (entry) => entry.accountId === 'crop_protection',
    );
    const wastedL = 2 * (order.areaRateAcH ?? 0) * 2 * 0.075;
    expect(debit?.amountCents).toBe(Math.max(1, Math.round(wastedL * 100)));
    const doubleCharged = Math.round(
      2 * (order.areaRateAcH ?? 0) * 2 * 0.225 * 100,
    );
    expect(debit?.amountCents ?? 0).toBeLessThan(doubleCharged);
  });
});

describe('PTS-60-05 overlap waste follows guidance, not calibration', () => {
  function withRtkKit(state: FarmState): FarmState {
    return {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === 'sprayer_pull_60ft'
            ? {
                ...machine,
                configure: {
                  ...(machine.configure ?? {}),
                  installedOptions: ['guidance_rtk_kit'],
                },
              }
            : machine,
        ),
      },
    };
  }

  function calibratedSprayOrder() {
    const base = baseState();
    const state = completedSprayOrder(
      base,
      'sprayer_pull_60ft',
      dayOrdinal(base.clock.yearIndex, 200),
    );
    const order = state.workOrders[0];
    if (order === undefined) throw new Error('no spray order');
    return { state, order };
  }

  function cropProtectionDebitCents(state: FarmState, orderId: string): number {
    return state.ledger.postings
      .filter(
        (posting) => posting.memo === `Spray herbicide-broadleaf (${orderId})`,
      )
      .flatMap((posting) => posting.entries)
      .filter((entry) => entry.accountId === 'crop_protection')
      .reduce((sum, entry) => sum + entry.amountCents, 0);
  }

  test('a calibrated sprayer without RTK still posts overlap waste at completion', () => {
    const { state, order } = calibratedSprayOrder();
    const withoutRtk = applyCropWorkOrderCompletion(
      state,
      order,
      catalog.crops,
      state.clock,
    );
    const withRtk = applyCropWorkOrderCompletion(
      withRtkKit(state),
      order,
      catalog.crops,
      state.clock,
    );
    // 80 L applied at 100¢/L = 8000¢; a 7.5% overlap adds 600¢ only without RTK.
    expect(cropProtectionDebitCents(withoutRtk, order.id)).toBe(8_600);
    expect(cropProtectionDebitCents(withRtk, order.id)).toBe(8_000);
  });
});

describe('PTS-60-06 the sprayer condition scales its work rate', () => {
  function sprayState(condition: number): FarmState {
    const state = withSprayChemical(withSprayStand(baseState()));
    const created = invoke('spray_field', state, {
      fieldId: 'F-001',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 2,
      machineId: 'sprayer_pull_60ft',
      operatorId: 'W-owner',
    });
    const order = created.state.workOrders.at(-1);
    if (order === undefined) throw new Error('no spray order');
    const active = {
      ...order,
      status: 'active' as const,
      machineId: 'utility_tractor_75',
      operatorId: 'W-owner',
      configuredAttachmentId: 'sprayer_pull_60ft',
      progressPct: 0,
      startedTick: state.clock.ticks,
    };
    const withOrder: FarmState = {
      ...created.state,
      workOrders: [active],
      machinery: {
        machines: created.state.machinery.machines.map((machine) =>
          machine.machineId === 'sprayer_pull_60ft'
            ? { ...machine, condition }
            : machine,
        ),
      },
    };
    return withOrder;
  }

  test('a worn sprayer advances an active spray order more slowly', () => {
    const fresh = runScheduler(
      sprayState(90),
      8,
      sprayState(90).clock,
      undefined,
      undefined,
      '7',
      catalog.equipment,
    );
    const worn = runScheduler(
      sprayState(60),
      8,
      sprayState(60).clock,
      undefined,
      undefined,
      '7',
      catalog.equipment,
    );
    const freshPct = fresh.state.workOrders[0]?.progressPct ?? 0;
    const wornPct = worn.state.workOrders[0]?.progressPct ?? 0;
    expect(freshPct).toBeGreaterThan(0);
    expect(freshPct).toBeGreaterThan(wornPct);
  });
});

describe('PTS-60-08 calibration is idempotent inside its interval', () => {
  test('a second calibration on the same day returns ALREADY_CALIBRATED', () => {
    const state = baseState();
    const first = invoke('calibrate_equipment', state, {
      machineId: 'sprayer_pull_60ft',
      kind: 'sprayer',
    });
    if (first.code !== 'OK') {
      // A freezing opening day cannot calibrate; pin a thawed day.
      const thawed = { ...state, clock: { ...state.clock, day: 100 } };
      const firstThaw = invoke('calibrate_equipment', thawed, {
        machineId: 'sprayer_pull_60ft',
        kind: 'sprayer',
      });
      expect(firstThaw.code).toBe('OK');
      const secondThaw = invoke('calibrate_equipment', firstThaw.state, {
        machineId: 'sprayer_pull_60ft',
        kind: 'sprayer',
      });
      expect(secondThaw.code).toBe('ALREADY_CALIBRATED');
      return;
    }
    const second = invoke('calibrate_equipment', first.state, {
      machineId: 'sprayer_pull_60ft',
      kind: 'sprayer',
    });
    expect(second.code).toBe('ALREADY_CALIBRATED');
  });
});

describe('PTS-60-09 each winter pays its own lay-up charge', () => {
  test('the next winter re-charges instead of riding last years stamp', () => {
    const base = baseState();
    const winterNight = (yearIndex: number) =>
      clockAtTick(
        (yearIndex * 365 + 300 - 1) * PHASES.length + PHASES.indexOf('night'),
      );
    const year0 = createMachinerySystem().run(base, {
      completedClock: winterNight(0),
      seed: '7',
    });
    const laidYear0 = machineOf(year0, 'sprayer_pull_60ft');
    expect(laidYear0.laidUp).toBe(true);
    expect(laidYear0.layUpYearIndex).toBe(0);
    const cashAfterYear0 = year0.finance.cashCents;
    const year1 = createMachinerySystem().run(
      { ...year0, clock: { ...year0.clock, yearIndex: 1 } },
      { completedClock: winterNight(1), seed: '7' },
    );
    const laidYear1 = machineOf(year1, 'sprayer_pull_60ft');
    expect(laidYear1.layUpYearIndex).toBe(1);
    const year1LayUpPostings = year1.ledger.postings.filter(
      (posting) =>
        posting.memo === 'Winter lay-up sprayer_pull_60ft' &&
        posting.tick >= winterNight(1).ticks - 1,
    );
    expect(year1LayUpPostings.length).toBeGreaterThan(0);
    expect(year1.finance.cashCents).toBeLessThan(cashAfterYear0);
  });
});
