import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  COMBINE_SETTING_SAFE_WINDOW,
  COMBINE_UNTUNED_ROTOR_LOSS_PCT,
  combineLossFromSettings,
  harvestToInventory,
  headerMismatchOutcome,
} from '../../../src/farmbench/engine/harvest.ts';
import { applyMachineStormDamage } from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  machineColdExposureLossPct,
  machineFuelBurnL,
  machineWeightFuelUpliftPct,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { environmentalReadinessAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  completeWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { handlerArgSurfaceFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { repairStructureToolEntries } from '../../../src/farmbench/tools/registry/machinery-repair.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-corn-header-8row]]
const catalog = await loadCatalogBundle();
const toolContext = { catalog };
const HEADER = 'corn_header_8row';
const COMBINE = 'combine_class7';
const TRACTOR = 'utility_tractor_75';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function headerMachine(state: FarmState) {
  const machine = state.machinery.machines.find(
    (item) => item.equipmentId === HEADER,
  );
  if (machine === undefined) throw new Error('opening corn header missing');
  return machine;
}

function withMachine(
  state: FarmState,
  machineId: string,
  patch: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    machinery: {
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === machineId
          ? ({ ...machine, ...patch } as typeof machine)
          : machine,
      ),
    },
  };
}

function withHeader(
  state: FarmState,
  patch: Record<string, unknown>,
): FarmState {
  return withMachine(state, headerMachine(state).machineId, patch);
}

function withSoybeans(state: FarmState): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === 'F-001'
        ? ({
            ...field,
            cropStand: {
              cropId: 'soybean',
              plantingYear: state.clock.yearIndex,
              plantingDay: 121,
              stage: 'mature',
              populationFactor: 1,
              yieldPotentialPerAcre: 55,
              yieldUnit: 'bu',
            },
          } as typeof field)
        : field,
    ),
  } as FarmState;
}

function withOwner(state: FarmState): FarmState {
  const worker = {
    id: 'W-owner',
    role: 'tractor_operator',
    skill: 0.9,
    hourlyWageCents: 2_500,
    shiftHours: 10,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
  } as unknown as NonNullable<FarmState['labour']>['workers'][number];
  return { ...state, labour: { wagesPayableCents: 0, workers: [worker] } };
}

function harvestOrder(
  state: FarmState,
  id: string,
  headerId?: string,
  operatorId = 'W-001',
) {
  const field = state.fields[0]!;
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6.1, speedKmh: 8, baseEfficiency: 0.8 },
  );
  return activateWorkOrder(
    reserveWorkOrder(
      createWorkOrder({
        id,
        operation: 'harvest',
        fieldId: field.id,
        acres: field.acres,
        plan,
        createdTick: state.clock.ticks,
        ...(headerId === undefined
          ? {}
          : {
              effectData: {
                kind: 'harvest_crop' as const,
                cropId: 'corn',
                headerId,
              },
            }),
      }),
      COMBINE,
      operatorId,
    ),
    state.clock.ticks,
  );
}

describe('F-01 published opening resale is the persisted resale', () => {
  test('positive: the condition-60 catalog anchor is persisted once', () => {
    const header = headerMachine(baseState());
    expect(header.condition).toBe(60);
    expect(header.resaleValueCents).toBe(700_000);
    expect(header.fullConditionValueCents).toBe(
      Math.round((700_000 * 100) / 60),
    );
  });

  test('negative: the old condition-scaled 252000 basis is gone', () => {
    const header = headerMachine(baseState());
    expect(header.resaleValueCents).not.toBe(252_000);
    expect(header.resaleValueCents).toBeGreaterThan(252_000);
  });
});

describe('F-02 header switch hours are charged', () => {
  test('positive: swapping a grain header for the corn header charges one hour', () => {
    let state = withOwner(
      withMachine(baseState(), COMBINE, { headerId: 'grain_header_20ft' }),
    );
    state = {
      ...state,
      workOrders: [
        ...state.workOrders,
        harvestOrder(state, 'WO-CORN-SWITCH', undefined, 'W-owner'),
      ],
    };
    const result = findTool('configure_machine')!.invoke(
      state,
      { machineId: COMBINE, headerId: HEADER },
      toolContext,
    );
    expect(result.code).toBe('OK');
    expect(Number(dataOf(result)['switchHours'])).toBe(1);
    expect(Number(dataOf(result)['switchKm'])).toBe(8);
    expect(dataOf(result)['switchLabour']).toBeDefined();
    expect(
      result.state.workOrders.some(
        (order) => (order.switchHoursPending ?? 0) >= 1,
      ),
    ).toBe(true);
  });

  test('negative: an identical re-configure charges no time or distance', () => {
    let state = withOwner(
      withMachine(baseState(), COMBINE, { headerId: HEADER }),
    );
    state = {
      ...state,
      workOrders: [...state.workOrders, harvestOrder(state, 'WO-CORN-SAME')],
    };
    const result = findTool('configure_machine')!.invoke(
      state,
      { machineId: COMBINE, headerId: HEADER },
      toolContext,
    );
    expect(result.code).toBe('OK');
    expect(Number(dataOf(result)['switchHours'])).toBe(0);
    expect(Number(dataOf(result)['switchKm'])).toBe(0);
    expect(dataOf(result)['switchLabour']).toBeUndefined();
  });
});

describe('F-03 header width and speed govern capacity', () => {
  function planFor(args: Record<string, unknown>) {
    return createOperationWorkOrder(
      baseState(),
      'harvest',
      { fieldId: 'F-001', ...args },
      { kind: 'harvest_crop', cropId: 'corn', headerId: HEADER },
      { equipment: catalog.equipment },
    );
  }

  test('positive: the catalog 6.1 m width and 8 kph ceiling set the rate', () => {
    const result = planFor({});
    expect(result.code).toBe('OK');
    const expected = planOperation(
      { acres: 40, widthM: 200, lengthM: 809 },
      { implementWidthM: 6.1, speedKmh: 8, baseEfficiency: 0.8 },
    );
    expect(Number(dataOf(result)['areaRateAcH'])).toBeCloseTo(
      expected.areaRateAcH,
      6,
    );
  });

  test('negative: caller geometry is ignored and cannot inflate capacity', () => {
    const clean = planFor({});
    const overridden = planFor({ implementWidthM: 30, speedKmh: 12 });
    expect(overridden.code).toBe('OK');
    expect(dataOf(overridden)['ignoredArgs']).toEqual(
      expect.arrayContaining(['implementWidthM', 'speedKmh']),
    );
    expect(Number(dataOf(overridden)['areaRateAcH'])).toBe(
      Number(dataOf(clean)['areaRateAcH']),
    );
  });
});

describe('F-04 a header only mounts on a combine', () => {
  test('positive: a tractor mount is refused with a specific reason', () => {
    const state = baseState();
    const result = findTool('configure_machine')!.invoke(
      state,
      { machineId: TRACTOR, headerId: HEADER },
      toolContext,
    );
    expect(result.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(String(dataOf(result)['reason'])).toContain('combine mount');
    expect(result.state).toBe(state);
  });

  test('negative: a combine accepts the header and stamps its id', () => {
    const state = baseState();
    const result = findTool('configure_machine')!.invoke(
      state,
      { machineId: COMBINE, headerId: HEADER },
      toolContext,
    );
    expect(result.code).toBe('OK');
    expect(
      result.state.machinery.machines.find(
        (machine) => machine.machineId === COMBINE,
      )?.headerId,
    ).toBe(HEADER);
  });
});

describe('F-05 acknowledged soybean mismatch prices the real loss', () => {
  test('positive: an override stamps the loss and settles 18% fewer bushels', () => {
    const state = withSoybeans(baseState());
    const result = findTool('harvest_field')!.invoke(
      state,
      { fieldId: 'F-001', headerId: HEADER, mismatchOverride: true },
      toolContext,
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    const order = result.state.workOrders.find(
      (item) =>
        item.effectData?.kind === 'harvest_crop' &&
        item.effectData.headerId === HEADER,
    );
    expect(order?.effectData).toMatchObject({ headerMismatch: true });

    const lot = harvestToInventory({
      id: 'L-CH-MM',
      cropId: 'soybean',
      harvestedQuantity: 1000,
      unit: 'bu',
      valueCentsPerUnit: 500,
      headerMismatch: true,
      basePriceCentsPerUnit: 500,
    });
    expect(lot.quantity).toBe(820);
    expect(headerMismatchOutcome(false, 500).dockageCentsPerBu).toBe(25);
  });

  test('negative: an unacknowledged mismatch is refused and a scoped crop loses nothing', () => {
    const state = withSoybeans(baseState());
    const refused = findTool('harvest_field')!.invoke(
      state,
      { fieldId: 'F-001', headerId: HEADER },
      toolContext,
    );
    expect(refused.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(refused.state).toBe(state);

    const scoped = findTool('harvest_field')!.invoke(
      withSoybeans(baseState()),
      { fieldId: 'F-001', headerId: 'grain_header_20ft' },
      toolContext,
    );
    expect(['OK', 'QUEUED']).toContain(scoped.code);
    const order = scoped.state.workOrders.find(
      (item) => item.effectData?.kind === 'harvest_crop',
    );
    expect(order?.effectData).not.toHaveProperty('headerMismatch', true);
  });
});

describe('F-06 combine settings are persisted and observable', () => {
  test('positive: configured settings are stamped and published by status', () => {
    const configured = findTool('configure_machine')!.invoke(
      baseState(),
      {
        machineId: COMBINE,
        cylinderConcaveMm: 12,
        fanRpm: 900,
        groundSpeedKph: 7,
      },
      toolContext,
    );
    expect(configured.code).toBe('OK');
    const status = findTool('get_machinery_status')!.invoke(
      configured.state,
      { machineId: COMBINE },
      toolContext,
    );
    expect(status.code).toBe('OK');
    const machines = dataOf(status)['machines'] as readonly Record<
      string,
      unknown
    >[];
    const combine = machines.find((item) => item['machineId'] === COMBINE);
    expect(combine?.['combineSettings']).toMatchObject({
      cylinderConcaveMm: 12,
      fanRpm: 900,
      groundSpeedKph: 7,
    });
  });

  test('negative: a machine without a setup reports null and out-of-window loss is priced', () => {
    const status = findTool('get_machinery_status')!.invoke(
      baseState(),
      { machineId: HEADER },
      toolContext,
    );
    expect(status.code).toBe('OK');
    const machines = dataOf(status)['machines'] as readonly Record<
      string,
      unknown
    >[];
    expect(
      machines.find((item) => item['machineId'] === HEADER)?.[
        'combineSettings'
      ],
    ).toBeNull();
    expect(
      combineLossFromSettings({ cylinderConcaveMm: 30 }).rotorLossPct,
    ).toBeGreaterThan(combineLossFromSettings({}).rotorLossPct);
  });
});

describe('F-07a the structure repair path is distinct from machine repair', () => {
  test('positive: the named structure-only entry set resolves', () => {
    expect(repairStructureToolEntries.map((entry) => entry.tool.name)).toEqual([
      'repair_structure',
    ]);
  });

  test('negative: repair_structure cannot be used on a header id', () => {
    const state = baseState();
    const result = findTool('repair_structure')!.invoke(
      state,
      { structureId: HEADER },
      toolContext,
    );
    expect(result.code).toBe('UNKNOWN_STRUCTURE');
    expect(result.state).toBe(state);
  });
});

describe('F-07b a pending repair cannot be claimed twice', () => {
  test('positive: a second claim while the header is out of service is refused', () => {
    const first = findTool('repair_machine')!.invoke(
      baseState(),
      { machineId: HEADER },
      toolContext,
    );
    expect(first.code).toBe('OK');
    const readyTick = first.state.machinery.machines.find(
      (machine) => machine.machineId === HEADER,
    )?.readyTick;
    expect(readyTick).toBeGreaterThan(first.state.clock.ticks);
    const second = findTool('repair_machine')!.invoke(
      first.state,
      { machineId: HEADER },
      toolContext,
    );
    expect(second.code).toBe('REPAIR_ALREADY_PENDING');
    expect(second.state).toBe(first.state);
  });

  test('negative: after the ready tick a fresh repair succeeds', () => {
    const first = findTool('repair_machine')!.invoke(
      baseState(),
      { machineId: HEADER },
      toolContext,
    );
    const readyTick = first.state.machinery.machines.find(
      (machine) => machine.machineId === HEADER,
    )?.readyTick;
    const elapsed = {
      ...first.state,
      clock: clockAtTick((readyTick ?? 0) + 1),
    };
    const again = findTool('repair_machine')!.invoke(
      elapsed,
      { machineId: HEADER },
      toolContext,
    );
    expect(again.code).toBe('OK');
  });
});

describe('F-08a storms damage uncovered headers', () => {
  test('positive: an uncovered header loses condition, resale and raises a notice', () => {
    const state = baseState();
    const before = headerMachine(state);
    const next = applyMachineStormDamage(state, {
      eventId: 'winter_storm',
      severity: 1,
      clock: state.clock,
    });
    const after = headerMachine(next);
    expect(after.condition).toBeLessThan(before.condition);
    expect(after.resaleValueCents).toBeLessThan(before.resaleValueCents);
    expect(
      next.notices.some(
        (notice) =>
          notice.code === 'MACHINE_STORM_DAMAGE' &&
          notice.message.includes('repair_machine'),
      ),
    ).toBe(true);
  });

  test('negative: a laid-up header takes no storm write-down', () => {
    const state = withHeader(baseState(), { laidUp: true });
    const next = applyMachineStormDamage(state, {
      eventId: 'winter_storm',
      severity: 1,
      clock: state.clock,
    });
    expect(headerMachine(next)).toEqual(headerMachine(state));
  });
});

describe('F-08b cold exposure covers tankless headers', () => {
  test('positive: a freezing night write-downs an uncovered header', () => {
    const state = baseState();
    expect(headerMachine(state).winterExposureEligible).toBe(true);
    expect(machineColdExposureLossPct(-5, 0.25)).toBeGreaterThan(0);
    const next = createMachinerySystem().run(state, {
      completedClock: { ...state.clock, day: 355, phase: 'night' as const },
      seed: 'corn-header-cold',
    });
    expect(headerMachine(next).condition).toBeLessThan(
      headerMachine(state).condition,
    );
    expect(
      next.notices.some(
        (notice) =>
          notice.code === 'MACHINE_COLD_EXPOSURE' &&
          notice.message.includes(HEADER),
      ),
    ).toBe(true);
  });

  test('negative: a laid-up header takes no cold loss', () => {
    const state = withHeader(baseState(), {
      laidUp: true,
      layUpYearIndex: baseState().clock.yearIndex,
    });
    const next = createMachinerySystem().run(state, {
      completedClock: { ...state.clock, day: 355, phase: 'night' as const },
      seed: 'corn-header-cold',
    });
    expect(headerMachine(next)).toEqual(headerMachine(state));
  });
});

describe('F-10 lodging adds a bounded header loss', () => {
  test('positive: a lodged stand raises rotor loss over a standing one', () => {
    const standing = combineLossFromSettings({});
    const lodged = combineLossFromSettings({ lodgingPct: 60 });
    expect(lodged.rotorLossPct).toBeGreaterThan(standing.rotorLossPct);
    expect(lodged.rotorLossPct).toBeLessThanOrEqual(
      COMBINE_UNTUNED_ROTOR_LOSS_PCT + 6,
    );
  });

  test('negative: a standing stand keeps the untuned base loss', () => {
    expect(combineLossFromSettings({ lodgingPct: 0 }).rotorLossPct).toBe(
      COMBINE_UNTUNED_ROTOR_LOSS_PCT,
    );
    expect(combineLossFromSettings({}).rotorLossPct).toBe(
      COMBINE_UNTUNED_ROTOR_LOSS_PCT,
    );
  });
});

describe('F-11 the bound header wears and can ground harvest work', () => {
  test('positive: header work hours reduce condition and accrue an engine clock', () => {
    const state = baseState();
    const order = {
      ...harvestOrder(state, 'WO-CORN-WEAR', HEADER),
      configuredHeaderId: HEADER,
    };
    const progressed = advanceWorkOrder(order, 20, state.clock.ticks + 1);
    const next = createMachinerySystem().run(
      { ...state, workOrders: [progressed] },
      {
        completedClock: { ...state.clock, ticks: state.clock.ticks + 1 },
        seed: 'corn-header-wear',
      },
    );
    expect(headerMachine(next).condition).toBeLessThan(
      headerMachine(state).condition,
    );
    expect(headerMachine(next).engineHours).toBe(20);
  });

  test('negative: no header hours leave its condition unchanged', () => {
    const state = baseState();
    const next = createMachinerySystem().run(
      { ...state, workOrders: [harvestOrder(state, 'WO-CORN-IDLE')] },
      {
        completedClock: { ...state.clock, ticks: state.clock.ticks + 1 },
        seed: 'corn-header-idle',
      },
    );
    expect(headerMachine(next).condition).toBe(headerMachine(state).condition);
  });

  test('positive: a grounded header blocks the combine at activation', () => {
    const state = withHeader(baseState(), { condition: 35 });
    const order = harvestOrder(baseState(), 'WO-CORN-GROUNDED', HEADER);
    const verdict = machineCapabilityVerdict(
      state,
      order,
      state.machinery.machines.find(
        (machine) => machine.machineId === COMBINE,
      )!,
      catalog.equipment,
    );
    expect(verdict.code).toBe('MACHINE_OUT_OF_SERVICE');
    expect(verdict.data).toMatchObject({ machineId: HEADER });
  });

  test('negative: a serviceable header does not block the combine', () => {
    const state = baseState();
    const order = harvestOrder(state, 'WO-CORN-READY', HEADER);
    const verdict = machineCapabilityVerdict(
      state,
      order,
      state.machinery.machines.find(
        (machine) => machine.machineId === COMBINE,
      )!,
      catalog.equipment,
    );
    expect(verdict.code).toBe('OK');
  });
});

describe('F-12 condition-band service alert names repair_machine', () => {
  test('positive: condition 45 raises a repairable alert', () => {
    const state = withHeader(baseState(), { condition: 45 });
    const alert = environmentalReadinessAlerts(state, undefined).find(
      (item) => item.id === `machine:condition_service:${HEADER}`,
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('repair_machine');
  });

  test('negative: a healthy header raises no such alert', () => {
    const state = withHeader(baseState(), { condition: 70 });
    expect(
      environmentalReadinessAlerts(state, undefined).some(
        (item) => item.id === `machine:condition_service:${HEADER}`,
      ),
    ).toBe(false);
  });
});

describe('F-13 a full bin queues the harvest instead of minting a lot', () => {
  function withMatureCorn(state: FarmState): FarmState {
    return {
      ...state,
      fields: state.fields.map((field) =>
        field.id === 'F-001'
          ? ({
              ...field,
              cropStand: {
                cropId: 'corn',
                plantingYear: state.clock.yearIndex,
                plantingDay: 121,
                stage: 'mature',
                populationFactor: 1,
                seedQuality: 1,
                cumulativeQuality: 1,
                dailyQuality: 1,
                biologicalYieldPerAcre: 180,
                yieldPotentialPerAcre: 180,
                yieldUnit: 'bu',
                qualityHistory: [],
                valuation: {
                  kind: 'annual',
                  referencePriceCentsPerUnit: 500,
                  harvestCostCentsPerUnit: 40,
                  expectedCutsPerYear: 1,
                  standLifeYears: 1,
                  establishmentCostCentsPerAcre: 100,
                },
              },
            } as unknown as typeof field)
          : field,
      ),
    } as unknown as FarmState;
  }

  test('negative: no free bin capacity leaves the stand intact and queues the order', () => {
    const base = withMatureCorn(baseState());
    const completed = completeWorkOrder({
      ...harvestOrder(base, 'WO-CORN-BIN-FULL', HEADER, 'W-owner'),
      progressPct: 100,
    });
    const full: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-BIN-FULL',
          productId: 'corn',
          quantity: 1_000,
          unit: 'bu',
          valueCents: 0,
          storageStructureId: 'grain_bin_hopper',
        },
      ],
      workOrders: [completed],
    };
    const after = applyCropWorkOrderCompletion(
      full,
      completed,
      catalog.crops,
      full.clock,
      catalog.grainHandling,
      'corn-bin-full',
    );
    expect(after.inventory.some((lot) => lot.id === `L-${completed.id}`)).toBe(
      false,
    );
    expect(after.fields[0]?.cropStand?.stage).toBe('mature');
    expect(after.workOrders[0]?.status).toBe('queued');
    expect(after.workOrders[0]?.pausedReason).toBe('BIN_FULL');
    const notice = after.notices.find((item) => item.code === 'BIN_FULL');
    expect(notice?.message).toContain('sell_grain');
    expect(notice?.message).toContain('build_structure');
  });

  test('positive: a bin with room settles the harvest lot normally', () => {
    const base = withMatureCorn(baseState());
    const completed = completeWorkOrder({
      ...harvestOrder(base, 'WO-CORN-BIN-OPEN', HEADER, 'W-owner'),
      progressPct: 100,
    });
    const staged: FarmState = { ...base, workOrders: [completed] };
    const after = applyCropWorkOrderCompletion(
      staged,
      completed,
      catalog.crops,
      staged.clock,
      catalog.grainHandling,
      'corn-bin-open',
    );
    expect(after.inventory.some((lot) => lot.id === `L-${completed.id}`)).toBe(
      true,
    );
    expect(after.fields[0]?.cropStand).toBeUndefined();
    expect(after.notices.some((item) => item.code === 'BIN_FULL')).toBe(false);
  });
});

function proposedHarvestOrder(state: FarmState, id: string) {
  const field = state.fields[0]!;
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6.1, speedKmh: 8, baseEfficiency: 0.8 },
  );
  return createWorkOrder({
    id,
    operation: 'harvest',
    fieldId: field.id,
    acres: field.acres,
    plan,
    createdTick: state.clock.ticks,
    effectData: {
      kind: 'harvest_crop' as const,
      cropId: 'corn',
      headerId: HEADER,
    },
  });
}

describe('CH-01 a harvest order must bind an owned fleet header', () => {
  test('positive: an owned header binds and the capacity keeps its 6.1 m row', () => {
    const state = withOwner(baseState());
    const order = proposedHarvestOrder(state, 'WO-CH01-OWNED');
    const activated = findTool('activate_work_order')!.invoke(
      { ...state, workOrders: [order] },
      {
        workOrderId: order.id,
        machineId: COMBINE,
        operatorId: 'W-owner',
        headerId: HEADER,
      },
      toolContext,
    );
    expect(activated.code).toBe('OK');
    const bound = activated.state.workOrders.find(
      (item) => item.id === order.id,
    );
    expect(bound?.configuredHeaderId).toBe(HEADER);

    const rated = createOperationWorkOrder(
      state,
      'harvest',
      { fieldId: 'F-001' },
      { kind: 'harvest_crop', cropId: 'corn', headerId: HEADER },
      { equipment: catalog.equipment },
    );
    expect(Number(dataOf(rated)['areaRateAcH'])).toBeGreaterThan(9);
  });

  test('negative: a header id with no owned fleet record is refused', () => {
    const owned = withOwner(baseState());
    const order = proposedHarvestOrder(owned, 'WO-CH01-UNOWNED');
    const withoutHeader: FarmState = {
      ...owned,
      workOrders: [order],
      machinery: {
        machines: owned.machinery.machines.filter(
          (machine) => machine.equipmentId !== HEADER,
        ),
      },
    };
    const refused = findTool('activate_work_order')!.invoke(
      withoutHeader,
      {
        workOrderId: order.id,
        machineId: COMBINE,
        operatorId: 'W-owner',
        headerId: HEADER,
      },
      toolContext,
    );
    expect(refused.code).toBe('UNKNOWN_MACHINE');
    expect(refused.state).toBe(withoutHeader);
    expect(
      refused.state.workOrders.find((item) => item.id === order.id)?.status,
    ).toBe('proposed');

    const unownedRate = createOperationWorkOrder(
      withoutHeader,
      'harvest',
      { fieldId: 'F-001' },
      { kind: 'harvest_crop', cropId: 'corn', headerId: HEADER },
      { equipment: catalog.equipment },
    );
    const ownedRate = createOperationWorkOrder(
      owned,
      'harvest',
      { fieldId: 'F-001' },
      { kind: 'harvest_crop', cropId: 'corn', headerId: HEADER },
      { equipment: catalog.equipment },
    );
    expect(Number(dataOf(unownedRate)['areaRateAcH'])).toBeLessThan(
      Number(dataOf(ownedRate)['areaRateAcH']),
    );
  });

  test('negative: an undelivered header is refused at activation', () => {
    const owned = withOwner(baseState());
    const order = proposedHarvestOrder(owned, 'WO-CH01-UNDELIVERED');
    const pending = withHeader(owned, {
      availableDay: owned.clock.day + 5,
      availableYearIndex: owned.clock.yearIndex,
    });
    const refused = findTool('activate_work_order')!.invoke(
      { ...pending, workOrders: [order] },
      {
        workOrderId: order.id,
        machineId: COMBINE,
        operatorId: 'W-owner',
        headerId: HEADER,
      },
      toolContext,
    );
    expect(refused.code).toBe('MACHINE_NOT_DELIVERED');
  });

  test('negative: machine capability fails closed for an unowned header id', () => {
    const owned = baseState();
    const order = proposedHarvestOrder(owned, 'WO-CH01-CAP');
    const withoutHeader: FarmState = {
      ...owned,
      machinery: {
        machines: owned.machinery.machines.filter(
          (machine) => machine.equipmentId !== HEADER,
        ),
      },
    };
    const verdict = machineCapabilityVerdict(
      withoutHeader,
      order,
      withoutHeader.machinery.machines.find(
        (machine) => machine.machineId === COMBINE,
      )!,
      catalog.equipment,
    );
    expect(verdict.code).toBe('UNKNOWN_MACHINE');
  });
});

describe('CH-02 a second header acquisition is allowed', () => {
  test('positive: buy_machine stocks a second corn header with the 7-day lead', () => {
    const state = baseState();
    const bought = findTool('buy_machine')!.invoke(
      state,
      { equipmentId: HEADER },
      toolContext,
    );
    expect(bought.code).toBe('OK');
    expect(Number(dataOf(bought)['leadTimeDays'])).toBe(7);
    expect(
      bought.state.machinery.machines.filter(
        (machine) => machine.equipmentId === HEADER,
      ).length,
    ).toBe(2);
    expect(state.finance.cashCents - bought.state.finance.cashCents).toBe(
      2_200_000,
    );
  });

  test('negative: a non-header duplicate is still refused with no cash movement', () => {
    const state = baseState();
    const duplicated = findTool('buy_machine')!.invoke(
      state,
      { equipmentId: COMBINE },
      toolContext,
    );
    expect(duplicated.code).toBe('DUPLICATE_EQUIPMENT');
    expect(duplicated.state).toBe(state);
    expect(dataOf(duplicated)['enablingTool']).toBe('sell_machine');
  });
});

describe('CH-03 configure_machine advertises its combine settings', () => {
  test('positive: the exported schema covers the combine and binding keys', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'configure_machine',
    );
    const properties = Object.keys(
      ((schema?.inputSchema as Record<string, unknown> | undefined)
        ?.properties ?? {}) as Record<string, unknown>,
    );
    const candidatesFor = (key: string): readonly string[] => [
      key,
      key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`),
    ];
    for (const key of [
      'cylinderConcaveMm',
      'fanRpm',
      'groundSpeedKph',
      'rotorSpeedRpm',
      'sieveOpeningMm',
      'machineId',
      'headerId',
      'cropId',
      'operation',
      'attachmentId',
      'options',
      'mismatchOverride',
    ]) {
      expect(candidatesFor(key).some((name) => properties.includes(name))).toBe(
        true,
      );
    }
  });

  test('negative: every handler-read key is admitted by the validation schema', () => {
    const tool = findTool('configure_machine')!;
    const validation = tool.validationInputSchema as
      | { readonly properties?: Record<string, unknown> }
      | undefined;
    const validationKeys = Object.keys(validation?.properties ?? {});
    for (const key of handlerArgSurfaceFor('configure_machine', {
      strict: true,
    })) {
      expect(validationKeys).toContain(key);
    }
  });
});

describe('CH-04 one published combine-setting window authority', () => {
  test('positive: an in-window setting carries no rotor loss above the baseline', () => {
    const tuned = combineLossFromSettings({
      cylinderConcaveMm: COMBINE_SETTING_SAFE_WINDOW.minCylinderConcaveMm,
      fanRpm: COMBINE_SETTING_SAFE_WINDOW.maxFanRpm,
      groundSpeedKph: COMBINE_SETTING_SAFE_WINDOW.maxGroundSpeedKph,
    });
    expect(tuned.rotorLossPct).toBe(0);
    expect(tuned.crackedGrainPct).toBe(0);
  });

  test('negative: one step past the published speed ceiling is penalised', () => {
    const atCeiling = combineLossFromSettings({
      groundSpeedKph: COMBINE_SETTING_SAFE_WINDOW.maxGroundSpeedKph,
    });
    const overCeiling = combineLossFromSettings({
      groundSpeedKph: COMBINE_SETTING_SAFE_WINDOW.maxGroundSpeedKph + 1,
    });
    expect(overCeiling.rotorLossPct).toBeGreaterThan(atCeiling.rotorLossPct);
  });
});

describe('CH-05 lodging is a persisted stand condition', () => {
  function matureCornState(lodgingPct?: number): FarmState {
    const base = baseState();
    return {
      ...base,
      fields: base.fields.map((field) =>
        field.id === 'F-001'
          ? ({
              ...field,
              cropStand: {
                cropId: 'corn',
                plantingYear: base.clock.yearIndex,
                plantingDay: 121,
                stage: 'mature',
                populationFactor: 1,
                seedQuality: 1,
                cumulativeQuality: 1,
                dailyQuality: 1,
                biologicalYieldPerAcre: 180,
                yieldPotentialPerAcre: 180,
                yieldUnit: 'bu',
                qualityHistory: [],
                ...(lodgingPct === undefined ? {} : { lodgingPct }),
                valuation: {
                  kind: 'annual',
                  referencePriceCentsPerUnit: 500,
                  harvestCostCentsPerUnit: 40,
                  expectedCutsPerYear: 1,
                  standLifeYears: 1,
                  establishmentCostCentsPerAcre: 100,
                },
              },
            } as unknown as typeof field)
          : field,
      ),
    } as unknown as FarmState;
  }

  function settledLotQuantity(lodgingPct?: number, day = 1): number {
    const state = matureCornState(lodgingPct);
    const clock = { ...state.clock, day };
    const ordered: FarmState = { ...state, clock };
    const order = completeWorkOrder({
      ...harvestOrder(ordered, 'WO-CH05-LODGE', HEADER, 'W-owner'),
      progressPct: 100,
    });
    const staged: FarmState = { ...ordered, workOrders: [order] };
    const after = applyCropWorkOrderCompletion(
      staged,
      order,
      catalog.crops,
      staged.clock,
      catalog.grainHandling,
      'corn-header-lodging',
    );
    return (
      after.inventory.find((lot) => lot.id === `L-${order.id}`)?.quantity ?? 0
    );
  }

  test('positive: a persisted lodged stand still settles fewer bushels on a calm cut day', () => {
    expect(settledLotQuantity(60, 3)).toBeLessThan(settledLotQuantity(0, 3));
  });

  test('negative: an unstormed stand keeps no lodging penalty on a calm cut day', () => {
    expect(settledLotQuantity(undefined, 3)).toBe(settledLotQuantity(0, 3));
  });
});

describe('CH-06 a mounted header draws extra fuel', () => {
  test('positive: mounting the header raises the burn over a bare combine', () => {
    const bare = machineWeightFuelUpliftPct({});
    const mounted = machineWeightFuelUpliftPct({ headerMounted: true });
    expect(mounted).toBeGreaterThan(bare);
    expect(machineFuelBurnL(10, 32, mounted)).toBeGreaterThan(
      machineFuelBurnL(10, 32, bare),
    );
  });

  test('negative: an unmounted header raises nothing', () => {
    expect(machineWeightFuelUpliftPct({ headerMounted: false })).toBe(
      machineWeightFuelUpliftPct({}),
    );
  });
});

describe('CH-08 routine service is reachable from day 1', () => {
  test('positive: a due header services at Night for the quoted cost', () => {
    const due: FarmState = {
      ...withHeader(baseState(), {
        engineHours: 200,
        lastServiceEngineHours: 0,
      }),
      clock: clockAtTick(3),
    };
    const scheduled = findTool('schedule_maintenance')!.invoke(
      due,
      { machineId: HEADER },
      toolContext,
    );
    expect(scheduled.code).toBe('OK');
    const after = createMachinerySystem().run(scheduled.state, {
      completedClock: scheduled.state.clock,
      seed: 'corn-header-service',
    });
    expect(headerMachine(after).condition).toBe(100);
    expect(headerMachine(after).lastServiceEngineHours).toBe(200);
    expect(headerMachine(after).maintenanceScheduled).toBe(false);
  });

  test('negative: a not-due header is refused and the 100 h clock starts at day 1', () => {
    const fresh = baseState();
    const refused = findTool('schedule_maintenance')!.invoke(
      fresh,
      { machineId: HEADER },
      toolContext,
    );
    expect(refused.code).toBe('SERVICE_NOT_DUE');
    expect(refused.state).toBe(fresh);
    expect(Number(dataOf(refused)['hoursUntilService'])).toBe(100);
  });
});
