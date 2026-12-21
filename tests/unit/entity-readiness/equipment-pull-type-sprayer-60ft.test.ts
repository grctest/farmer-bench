/** Acceptance regressions for pull-type sprayer (60 ft) findings SPS-60-01..14. */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { sprayEfficacyForField } from '../../../src/farmbench/engine/agronomy-spray-efficacy.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  dayOrdinal,
  MACHINE_SERVICE_INTERVAL_HOURS,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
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
    expect(
      effect?.kind === 'spray_field' ? effect.overapplyPct : undefined,
    ).toBeUndefined();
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
    expect(sprayer.resaleValueCents).toBe(800_000);
    expect(sprayer.fullConditionValueCents).toBe(
      Math.round((800_000 * 100) / 60),
    );
  });

  test('other starting assets keep their own published anchors', () => {
    const state = baseState();
    expect(machineOf(state, 'utility_tractor_75').resaleValueCents).toBe(
      1_800_000,
    );
    expect(machineOf(state, 'planter_8row').resaleValueCents).toBe(1_000_000);
  });
});

describe('SPS-60-06 short chemical inventory queues with a refill step', () => {
  test('a short tank returns QUEUED with missing litres and enabling tool', () => {
    const state = baseState();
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
    expect(result.code).toBe('QUEUED');
    expect(dataOf(result)).toMatchObject({
      reason: 'INSUFFICIENT_INVENTORY',
      requestedL: 80,
      availableL: 5,
      missingL: 75,
      workOrderStatus: 'queued',
      enablingTool: 'order_input',
    });
  });

  test('a full tank books the order without a refill hint', () => {
    const state = baseState();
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
    const state = baseState();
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
    const state = { ...baseState(), clock: { ...baseState().clock, day: 60 } };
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
        '../../../plan-prompt/equipment-16-pull-type-sprayer-60ft.md',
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
