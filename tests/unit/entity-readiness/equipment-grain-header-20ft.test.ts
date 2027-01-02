/** Acceptance regressions for the grain-header-20ft findings (F-01..F-11). */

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
  checkMachineConfigure,
  machineFuelBurnL,
  machineWeightFuelUpliftPct,
  realisticResaleValueCents,
} from '../../../src/farmbench/engine/machinery.ts';
import { environmentalReadinessAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  activateWorkOrder,
  completeWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-grain-header-20ft]]
const catalog = await loadCatalogBundle();
const toolContext = { catalog };
const HEADER = 'grain_header_20ft';
const CORN_HEADER = 'corn_header_8row';

/** Opening `standard` farm state. */
function baseState(): FarmState {
  return buildStartingState(catalog);
}

/** Tool result payload. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** The owned opening header machine record. */
function headerMachine(state: FarmState) {
  const machine = state.machinery.machines.find(
    (item) => item.equipmentId === HEADER,
  );
  if (machine === undefined) throw new Error('opening header missing');
  return machine;
}

/** Replaces a machine record while preserving the rest of state. */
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

/** Replaces the opening header record while preserving the rest of state. */
function withHeader(
  state: FarmState,
  patch: Record<string, unknown>,
): FarmState {
  return withMachine(state, headerMachine(state).machineId, patch);
}

/** State with a mature soybean stand on F-001 (field and every zone). */
function withSoybeans(state: FarmState): FarmState {
  const stand = {
    cropId: 'soybean',
    plantingYear: state.clock.yearIndex,
    plantingDay: 121,
    stage: 'mature',
    populationFactor: 1,
    yieldPotentialPerAcre: 55,
    yieldUnit: 'bu',
    gddAccrued: 2000,
    gddTarget: 1800,
  };
  return {
    ...state,
    clock: { ...state.clock, day: 230 },
    fields: state.fields.map((field) =>
      field.id === 'F-001'
        ? ({
            ...field,
            cropStand: stand,
            zones: (field.zones ?? []).map((zone) => ({
              ...zone,
              cropStand: stand,
            })),
          } as typeof field)
        : field,
    ),
  } as FarmState;
}

/** Opening state with the owner on the payroll so switch hours can be charged. */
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

/** An active harvest order bound to a machine, for switch-hour tests. */
function activeHarvestOrder(state: FarmState, machineId: string) {
  const field = state.fields[0]!;
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6.1, speedKmh: 8, baseEfficiency: 0.8 },
  );
  return activateWorkOrder(
    reserveWorkOrder(
      createWorkOrder({
        id: 'WO-GH-SWITCH',
        operation: 'harvest',
        fieldId: field.id,
        acres: field.acres,
        plan,
        createdTick: state.clock.ticks,
      }),
      machineId,
      'W-owner',
    ),
    state.clock.ticks,
  );
}

describe('F-01 published opening resale is the persisted resale', () => {
  test('positive: the condition-60 anchor derives the full-condition basis and persisted quote', () => {
    const header = headerMachine(baseState());
    expect(header.condition).toBe(60);
    expect(header.fullConditionValueCents).toBe(
      Math.round((800_000 * 100) / 60),
    );
    // The persisted resale is the engine's same-day appraisal quote on that
    // basis, never marked above the published 800000 anchor (GH-04).
    expect(header.resaleValueCents).toBeLessThanOrEqual(800_000);
    expect(header.resaleValueCents).toBe(
      realisticResaleValueCents(header, header.condition),
    );
  });

  test('negative: NAV bucket carries the anchor, not the old 288000 figure', () => {
    const header = headerMachine(baseState());
    expect(header.resaleValueCents).not.toBe(288_000);
    expect(header.resaleValueCents).toBeGreaterThan(288_000);
  });
});

describe('F-02 header switch hours are charged, not just reported', () => {
  test('positive: switching from the corn header charges one operator hour', () => {
    let state = withOwner(
      withMachine(baseState(), 'combine_class7', {
        headerId: CORN_HEADER,
      }),
    );
    state = {
      ...state,
      workOrders: [
        ...state.workOrders,
        activeHarvestOrder(state, 'combine_class7'),
      ],
    };
    const result = findTool('configure_machine')!.invoke(
      state,
      { machineId: 'combine_class7', headerId: HEADER },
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
      withMachine(baseState(), 'combine_class7', {
        headerId: HEADER,
      }),
    );
    state = {
      ...state,
      workOrders: [
        ...state.workOrders,
        activeHarvestOrder(state, 'combine_class7'),
      ],
    };
    const result = findTool('configure_machine')!.invoke(
      state,
      { machineId: 'combine_class7', headerId: HEADER },
      toolContext,
    );
    expect(result.code).toBe('OK');
    expect(Number(dataOf(result)['switchHours'])).toBe(0);
    expect(Number(dataOf(result)['switchKm'])).toBe(0);
    expect(dataOf(result)['switchLabour']).toBeUndefined();
  });
});

describe('F-03 header width and 8 kph rating govern capacity', () => {
  function planFor(args: Record<string, unknown>) {
    return createOperationWorkOrder(
      withSoybeans(baseState()),
      'harvest',
      { fieldId: 'F-001', ...args },
      {
        kind: 'harvest_crop',
        cropId: 'soybean',
        headerId: HEADER,
      },
      { equipment: catalog.equipment },
    );
  }

  test('positive: the plan uses the catalog 6.1 m width at the 8 kph ceiling', () => {
    const result = planFor({});
    expect(result.code).toBe('OK');
    const physics = planOperation(
      { acres: 40, widthM: 200, lengthM: 809 },
      { implementWidthM: 6.1, speedKmh: 8, baseEfficiency: 0.8 },
    );
    expect(Number(dataOf(result)['areaRateAcH'])).toBeCloseTo(
      physics.areaRateAcH,
      6,
    );
  });

  test('negative: inflated caller geometry is ignored and cannot raise capacity', () => {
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

describe('F-04 a header cannot be mounted on a non-combine', () => {
  test('positive: configure rejects a header on the utility tractor', () => {
    const state = baseState();
    const result = findTool('configure_machine')!.invoke(
      state,
      { machineId: 'utility_tractor_75', headerId: HEADER },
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
      { machineId: 'combine_class7', headerId: HEADER },
      toolContext,
    );
    expect(result.code).toBe('OK');
    expect(
      result.state.machinery.machines.find(
        (machine) => machine.machineId === 'combine_class7',
      )?.headerId,
    ).toBe(HEADER);
  });

  test('engine predicate: no catalog kind leaves the legacy path permissive', () => {
    expect(
      checkMachineConfigure({
        powerHp: null,
        nextHeaderId: HEADER,
        headerMount: 'combine',
      }).ok,
    ).toBe(true);
  });
});

describe('F-05 acknowledged mismatch prices a real bushel loss', () => {
  test('positive: an override forces the wrong header and stamps the loss', () => {
    const state = withSoybeans(baseState());
    const result = findTool('harvest_field')!.invoke(
      state,
      { fieldId: 'F-001', headerId: CORN_HEADER, mismatchOverride: true },
      toolContext,
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    const order = result.state.workOrders.find(
      (item) =>
        (item.effectData as { readonly headerId?: string } | undefined)
          ?.headerId === CORN_HEADER,
    );
    expect(order?.effectData).toMatchObject({ headerMismatch: true });

    const lot = harvestToInventory({
      id: 'L-MM',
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

  test('negative: the scoped grain header loses nothing and a bare mismatch is refused', () => {
    const state = withSoybeans(baseState());
    const scoped = findTool('harvest_field')!.invoke(
      state,
      { fieldId: 'F-001', headerId: HEADER },
      toolContext,
    );
    expect(['OK', 'QUEUED']).toContain(scoped.code);
    const order = scoped.state.workOrders.find(
      (item) =>
        (item.effectData as { readonly headerId?: string } | undefined)
          ?.headerId === HEADER,
    );
    expect(order?.effectData).not.toHaveProperty('headerMismatch', true);

    const refused = findTool('harvest_field')!.invoke(
      state,
      { fieldId: 'F-001', headerId: CORN_HEADER },
      toolContext,
    );
    expect(refused.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(refused.state).toBe(state);
  });
});

describe('F-06 persisted combine settings are observable', () => {
  test('positive: configured settings appear in get_machinery_status', () => {
    const state = baseState();
    const configured = findTool('configure_machine')!.invoke(
      state,
      {
        machineId: 'combine_class7',
        cylinderConcaveMm: 12,
        fanRpm: 900,
        groundSpeedKph: 7,
      },
      toolContext,
    );
    expect(configured.code).toBe('OK');
    const status = findTool('get_machinery_status')!.invoke(
      configured.state,
      { machineId: 'combine_class7' },
      toolContext,
    );
    expect(status.code).toBe('OK');
    const machines = dataOf(status)['machines'] as readonly Record<
      string,
      unknown
    >[];
    const combine = machines.find(
      (machine) => machine['machineId'] === 'combine_class7',
    );
    expect(combine?.['combineSettings']).toMatchObject({
      cylinderConcaveMm: 12,
      fanRpm: 900,
      groundSpeedKph: 7,
    });
  });

  test('negative: an unconfigured machine reports no settings', () => {
    const status = findTool('get_machinery_status')!.invoke(
      baseState(),
      { machineId: 'grain_header_20ft' },
      toolContext,
    );
    expect(status.code).toBe('OK');
    const machines = dataOf(status)['machines'] as readonly Record<
      string,
      unknown
    >[];
    const header = machines.find(
      (machine) => machine['machineId'] === 'grain_header_20ft',
    );
    expect(header?.['combineSettings']).toBeNull();
  });
});

describe('F-07b a pending repair cannot be claimed twice', () => {
  test('positive: a second claim while out of service is safely refused', () => {
    const state = baseState();
    const first = findTool('repair_machine')!.invoke(
      state,
      { machineId: HEADER },
      toolContext,
    );
    expect(first.code).toBe('OK');
    const readyTick = first.state.machinery.machines.find(
      (machine) => machine.machineId === HEADER,
    )?.readyTick;
    expect(readyTick).toBeGreaterThan(state.clock.ticks);

    const second = findTool('repair_machine')!.invoke(
      first.state,
      { machineId: HEADER },
      toolContext,
    );
    expect(second.code).toBe('REPAIR_ALREADY_PENDING');
    expect(second.state).toBe(first.state);
  });

  test('negative: after the ready tick a fresh repair is allowed', () => {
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
    expect(
      again.state.machinery.machines.find(
        (machine) => machine.machineId === HEADER,
      )?.readyTick,
    ).toBeGreaterThan(elapsed.clock.ticks);
  });
});

describe('F-08a storms damage uncovered headers, not laid-up ones', () => {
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
      next.notices.some((notice) => notice.code === 'MACHINE_STORM_DAMAGE'),
    ).toBe(true);
  });

  test('negative: a laid-up header inside a standing shed takes no storm write-down', () => {
    const base = baseState();
    const state = withHeader(base, {
      laidUp: true,
      layUpStructureId: 'machine_shed',
      layUpYearIndex: base.clock.yearIndex,
    });
    const next = applyMachineStormDamage(state, {
      eventId: 'winter_storm',
      severity: 1,
      clock: state.clock,
    });
    expect(headerMachine(next)).toEqual(headerMachine(state));
    expect(
      next.notices.some(
        (notice) =>
          notice.code === 'MACHINE_STORM_DAMAGE' &&
          notice.message.includes(HEADER),
      ),
    ).toBe(false);
  });

  test('negative: a bare laid-up stamp with no shed reference stays exposed', () => {
    const state = withHeader(baseState(), { laidUp: true });
    const next = applyMachineStormDamage(state, {
      eventId: 'winter_storm',
      severity: 1,
      clock: state.clock,
    });
    expect(headerMachine(next).condition).toBeLessThan(
      headerMachine(state).condition,
    );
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

  test('negative: a standing, stone-free stand keeps the untuned base loss', () => {
    expect(combineLossFromSettings({ lodgingPct: 0 }).rotorLossPct).toBe(
      COMBINE_UNTUNED_ROTOR_LOSS_PCT,
    );
    expect(combineLossFromSettings({}).rotorLossPct).toBe(
      COMBINE_UNTUNED_ROTOR_LOSS_PCT,
    );
  });
});

describe('F-11 condition-band service alert names repair_machine', () => {
  test('positive: condition 45 raises a repairable imminent-service alert', () => {
    const state = withHeader(baseState(), { condition: 45 });
    const alerts = environmentalReadinessAlerts(state, undefined);
    const alert = alerts.find(
      (item) => item.id === `machine:condition_service:${HEADER}`,
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('repair_machine');
  });

  test('negative: a healthy condition raises no such alert', () => {
    const state = withHeader(baseState(), { condition: 70 });
    const alerts = environmentalReadinessAlerts(state, undefined);
    expect(
      alerts.some((item) => item.id === `machine:condition_service:${HEADER}`),
    ).toBe(false);
  });
});

/** A proposed (unbound) harvest order for activation tests. */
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
      cropId: 'soybean',
      headerId: HEADER,
    },
  });
}

describe('GH-03 a harvest order must bind an owned fleet header', () => {
  test('positive: an owned delivered header binds and refills the 6.1 m capacity', () => {
    const owned = withSoybeans(withOwner(baseState()));
    const order = proposedHarvestOrder(owned, 'WO-GH03-OWNED');
    const activated = findTool('activate_work_order')!.invoke(
      { ...owned, workOrders: [order] },
      {
        workOrderId: order.id,
        machineId: 'combine_class7',
        operatorId: 'W-owner',
        headerId: HEADER,
      },
      toolContext,
    );
    expect(activated.code).toBe('OK');
    expect(
      activated.state.workOrders.find((item) => item.id === order.id)
        ?.configuredHeaderId,
    ).toBe(HEADER);
  });

  test('negative: a header id with no owned fleet record is refused and changes nothing', () => {
    const owned = withSoybeans(withOwner(baseState()));
    const order = proposedHarvestOrder(owned, 'WO-GH03-UNOWNED');
    const withoutHeader: FarmState = {
      ...owned,
      workOrders: [order],
      machinery: {
        machines: owned.machinery.machines.filter(
          (machine) => machine.equipmentId !== HEADER,
        ),
      },
    };
    const cashBefore = withoutHeader.finance.cashCents;
    const refused = findTool('activate_work_order')!.invoke(
      withoutHeader,
      {
        workOrderId: order.id,
        machineId: 'combine_class7',
        operatorId: 'W-owner',
        headerId: HEADER,
      },
      toolContext,
    );
    expect(refused.code).toBe('UNKNOWN_MACHINE');
    expect(refused.state).toBe(withoutHeader);
    expect(refused.state.finance.cashCents).toBe(cashBefore);
    expect(
      refused.state.workOrders.find((item) => item.id === order.id)?.status,
    ).toBe('proposed');

    const unownedRate = createOperationWorkOrder(
      withoutHeader,
      'harvest',
      { fieldId: 'F-001' },
      { kind: 'harvest_crop', cropId: 'soybean', headerId: HEADER },
      { equipment: catalog.equipment },
    );
    const ownedRate = createOperationWorkOrder(
      owned,
      'harvest',
      { fieldId: 'F-001' },
      { kind: 'harvest_crop', cropId: 'soybean', headerId: HEADER },
      { equipment: catalog.equipment },
    );
    expect(Number(dataOf(unownedRate)['areaRateAcH'])).toBeLessThan(
      Number(dataOf(ownedRate)['areaRateAcH']),
    );
  });

  test('negative: an undelivered header is refused at activation', () => {
    const owned = withSoybeans(withOwner(baseState()));
    const order = proposedHarvestOrder(owned, 'WO-GH03-UNDELIVERED');
    const pending = withHeader(owned, {
      availableDay: owned.clock.day + 5,
      availableYearIndex: owned.clock.yearIndex,
    });
    const refused = findTool('activate_work_order')!.invoke(
      { ...pending, workOrders: [order] },
      {
        workOrderId: order.id,
        machineId: 'combine_class7',
        operatorId: 'W-owner',
        headerId: HEADER,
      },
      toolContext,
    );
    expect(refused.code).toBe('MACHINE_NOT_DELIVERED');
  });
});

describe('GH-01 / GHA-02 one published combine-setting window authority', () => {
  test('positive: an in-window setup is tuned with zero rotor loss', () => {
    const tuned = combineLossFromSettings({
      cylinderConcaveMm: COMBINE_SETTING_SAFE_WINDOW.minCylinderConcaveMm,
      fanRpm: COMBINE_SETTING_SAFE_WINDOW.maxFanRpm,
      groundSpeedKph: COMBINE_SETTING_SAFE_WINDOW.maxGroundSpeedKph,
    });
    expect(tuned.rotorLossPct).toBe(0);
    expect(tuned.crackedGrainPct).toBe(0);
  });

  test('negative: one step outside the published window is penalised', () => {
    const atCeiling = combineLossFromSettings({
      groundSpeedKph: COMBINE_SETTING_SAFE_WINDOW.maxGroundSpeedKph,
    });
    const overCeiling = combineLossFromSettings({
      groundSpeedKph: COMBINE_SETTING_SAFE_WINDOW.maxGroundSpeedKph + 1,
    });
    expect(overCeiling.rotorLossPct).toBeGreaterThan(atCeiling.rotorLossPct);

    const tight = combineLossFromSettings({
      cylinderConcaveMm: COMBINE_SETTING_SAFE_WINDOW.minCylinderConcaveMm - 1,
    });
    expect(tight.crackedGrainPct).toBeGreaterThan(0);
  });
});

describe('GHA-01 a mounted grain header draws extra fuel', () => {
  test('positive: mounting the header raises the fuel uplift over a bare combine', () => {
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

describe('GH-02 lodging is a persisted stand condition read at settlement', () => {
  function matureSoyState(lodgingPct?: number): FarmState {
    const base = baseState();
    return {
      ...base,
      fields: base.fields.map((field) =>
        field.id === 'F-001'
          ? ({
              ...field,
              cropStand: {
                cropId: 'soybean',
                plantingYear: base.clock.yearIndex,
                plantingDay: 121,
                stage: 'mature',
                populationFactor: 1,
                seedQuality: 1,
                cumulativeQuality: 1,
                dailyQuality: 1,
                biologicalYieldPerAcre: 55,
                yieldPotentialPerAcre: 55,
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

  function settledQuantity(lodgingPct?: number, day = 1): number {
    const state = matureSoyState(lodgingPct);
    const ordered: FarmState = {
      ...state,
      clock: { ...state.clock, day },
    };
    const bound = activateWorkOrder(
      reserveWorkOrder(
        proposedHarvestOrder(ordered, 'WO-GH02-LODGE'),
        'combine_class7',
        'W-owner',
      ),
      ordered.clock.ticks,
    );
    const order = completeWorkOrder({ ...bound, progressPct: 100 });
    const staged: FarmState = { ...ordered, workOrders: [order] };
    const after = applyCropWorkOrderCompletion(
      staged,
      order,
      catalog.crops,
      staged.clock,
      catalog.grainHandling,
      'grain-header-lodging',
    );
    return (
      after.inventory.find((lot) => lot.id === `L-${order.id}`)?.quantity ?? 0
    );
  }

  test('positive: a persisted lodged stand still loses bushels on a calm following day', () => {
    expect(settledQuantity(60)).toBeLessThan(settledQuantity(0));
  });

  test('negative: an unstormed stand keeps no lodging penalty', () => {
    expect(settledQuantity(undefined)).toBe(settledQuantity(0));
  });
});
