/** Acceptance regressions for the planter 16-row findings (P16-01..013). */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { machineTierAllowedFor } from '../../../src/farmbench/engine/equipment-acquisition.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
  type WorkOrderEffectData,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { compactionUplift } from '../../../src/farmbench/engine/soil.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { exportToolSchemas } from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import { plantingSeedBufferFor } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-planter-16row]]
const catalog = await loadCatalogBundle();
const catalogView = { machines: catalog.equipment.machines };

type State = ReturnType<typeof buildStartingState>;

/** Opening farm state. */
function baseState(): State {
  return buildStartingState(catalog);
}

/** Source text for wiring regressions that are not observable in isolation. */
function source(relativePath: string): string {
  return readFileSync(
    new URL(`../../../src/farmbench/${relativePath}`, import.meta.url),
    'utf8',
  );
}

/** Minimal whole-field plant order bound to a synthetic planter machine. */
function plantOrder(
  state: State,
  machineId: string,
  overrides: Partial<
    Extract<WorkOrderEffectData, { readonly kind: 'plant_crop' }>
  > = {},
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  const proposed = createWorkOrder({
    id: 'WO-P16',
    operation: 'plant',
    fieldId: field.id,
    acres: field.acres,
    plan,
    priority: 0,
    createdTick: state.clock.ticks,
  });
  const active = activateWorkOrder(
    reserveWorkOrder(proposed, machineId, 'W-owner'),
    state.clock.ticks,
  );
  return {
    ...active,
    effectData: {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 33_500 * field.acres,
      seedUnit: 'seeds/ac',
      populationFactor: 1,
      ...overrides,
    },
  };
}

/** Plant stand produced with a synthetic planter carrying the given configure seam. */
function standFor(
  configure: Record<string, unknown>,
  machineSeam: Record<string, unknown> = {},
) {
  const state = baseState();
  const machine = {
    machineId: 'M-P16',
    equipmentId: 'planter_16row',
    condition: 100,
    engineHours: 0,
    resaleValueCents: 100,
    configure,
    ...machineSeam,
  };
  const staged: State = {
    ...state,
    machinery: { machines: [...state.machinery.machines, machine] },
  };
  const next = applyCropWorkOrderCompletion(
    staged,
    plantOrder(staged, machine.machineId),
    catalog.crops,
    { ...staged.clock, phase: 'afternoon' },
  );
  return {
    stand: next.fields[0]?.cropStand,
    compaction: next.fields[0]?.compaction ?? 0,
  };
}

describe('P16-01 calibration consequences reach the stand', () => {
  test('an overdue planter thins population and seed quality', () => {
    const overdue = standFor({}).stand;
    const calibrated = standFor({}, { calibrationDays: { planter: 0 } }).stand;
    expect(overdue?.populationFactor).toBeLessThan(
      calibrated?.populationFactor ?? 0,
    );
    expect(overdue?.seedQuality).toBeLessThan(calibrated?.seedQuality ?? 0);
    expect(overdue?.yieldPotentialPerAcre).toBeLessThan(
      calibrated?.yieldPotentialPerAcre ?? 0,
    );
  });

  test('a calibrated planter keeps the full seeded population', () => {
    const calibrated = standFor({}, { calibrationDays: { planter: 0 } }).stand;
    expect(calibrated?.populationFactor).toBe(1);
  });
});

describe('P16-02 catalog rate governs plant work', () => {
  test('a 16-row attachment plans 12.2 m and caps at 9 ac/h', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const effect = {
      kind: 'plant_crop' as const,
      cropId: 'corn',
      seedUnits: 33_500 * field.acres,
      seedUnit: 'seeds/ac',
      populationFactor: 1,
    };
    const created = createOperationWorkOrder(
      state,
      'plant',
      {
        fieldId: field.id,
        attachmentId: 'planter_16row',
        implementWidthM: 60,
        speedKmh: 100,
      },
      effect,
      catalog,
    );
    const order = created.state.workOrders.at(-1);
    expect(order?.areaRateAcH).toBeLessThanOrEqual(9);
    expect(order?.areaRateAcH).toBe(9);
  });

  test('an 8-row attachment keeps its lower catalog rate', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const created = createOperationWorkOrder(
      state,
      'plant',
      { fieldId: field.id, attachmentId: 'planter_8row' },
      {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 33_500 * field.acres,
        seedUnit: 'seeds/ac',
        populationFactor: 1,
      },
      catalog,
    );
    expect(created.state.workOrders.at(-1)?.areaRateAcH).toBe(5);
  });
});

describe('P16-03 calibrate requires a kind', () => {
  test('a no-kind call is rejected without restoring condition', async () => {
    const session = createSession(await createRun({ seed: 'p16-calibrate' }));
    const machine = session.run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const before = machine.condition;
    const result = await invokeTool(session, 'calibrate_equipment', {
      machineId: machine.machineId,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(
      session.run.state.machinery.machines.find(
        (candidate) => candidate.machineId === machine.machineId,
      )?.condition,
    ).toBe(before);
  });

  test('a named kind stamps the planter debit', async () => {
    const session = createSession(
      await createRun({ seed: 'p16-calibrate-ok' }),
    );
    const machine = session.run.state.machinery.machines.find(
      (candidate) => candidate.equipmentId === 'planter_8row',
    );
    if (machine === undefined) throw new Error('missing planter');
    // The opening fleet ships calibrated (F-04 NEW-CAL-DEBT); age the stamp so
    // the once-per-interval guard admits a fresh calibration.
    machine.calibrationDays = { planter: -400 };
    const result = await invokeTool(session, 'calibrate_equipment', {
      machineId: machine.machineId,
      kind: 'planter',
    });
    expect(result.code).toBe('OK');
    expect(
      session.run.state.machinery.machines.find(
        (candidate) => candidate.machineId === machine.machineId,
      )?.calibrationDays?.['planter'],
    ).toBeTypeOf('number');
  });
});

describe('P16-04 leased planters return at expiry', () => {
  const leased = {
    machineId: 'M-P16-LEASE',
    equipmentId: 'planter_16row',
    condition: 100,
    engineHours: 0,
    resaleValueCents: 0,
    leased: true,
    leaseExpiryYearIndex: 0,
    leaseExpiryDay: 10,
    winterExposureEligible: true,
  };

  test('an expired lease leaves the fleet and posts a notice', () => {
    const state = baseState();
    const clock = clockAtTick((20 - 1) * 4 + 3);
    const staged: State = {
      ...state,
      clock,
      machinery: { machines: [...state.machinery.machines, leased] },
    };
    const next = createMachinerySystem().run(staged, {
      completedClock: clock,
      seed: 'p16-lease',
    }) as State;
    expect(
      next.machinery.machines.some(
        (item) => item.machineId === leased.machineId,
      ),
    ).toBe(false);
    expect(next.notices.some((item) => item.code === 'LEASE_EXPIRED')).toBe(
      true,
    );
  });

  test('a lease still inside its term remains in the fleet', () => {
    const state = baseState();
    const clock = clockAtTick((5 - 1) * 4 + 3);
    const staged: State = {
      ...state,
      clock,
      machinery: {
        machines: [
          ...state.machinery.machines,
          { ...leased, leaseExpiryDay: 100 },
        ],
      },
    };
    const next = createMachinerySystem().run(staged, {
      completedClock: clock,
      seed: 'p16-lease-live',
    }) as State;
    expect(
      next.machinery.machines.some(
        (item) => item.machineId === leased.machineId,
      ),
    ).toBe(true);
  });
});

describe('P16-05 specialist acquisition is qualification-gated', () => {
  test('an unqualified buyer is refused with an enabling tool', async () => {
    const session = createSession(await createRun({ seed: 'p16-tier' }));
    const cash = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'buy_machine', {
      equipmentId: 'planter_16row',
      machineId: 'M-P16-T2',
    });
    expect(result.code).toBe('TIER_NOT_QUALIFIED');
    const data = result.data as { readonly enablingTool?: string };
    expect(data.enablingTool).toBe('manage_workforce');
    expect(session.run.state.finance.cashCents).toBe(cash);
  });

  test('a persisted qualification admits T2 but T1 needs none', () => {
    const state = baseState();
    expect(machineTierAllowedFor(state, 'T2')).toBe(false);
    expect(machineTierAllowedFor(state, 'T1')).toBe(true);
    const qualified: State = {
      ...state,
      machinery: {
        ...state.machinery,
        operatorQualifiedTiers: ['T2'],
      },
    };
    expect(machineTierAllowedFor(qualified, 'T2')).toBe(true);
  });
});

describe('P16-06 installed precision meter changes establishment', () => {
  test('the fitted meter raises yield potential at the same population', () => {
    const bare = standFor({}).stand;
    const meter = standFor({
      installedOptions: ['precision_seed_meter'],
    }).stand;
    expect(bare?.populationFactor).toBe(meter?.populationFactor);
    expect(meter?.yieldPotentialPerAcre).toBeGreaterThan(
      bare?.yieldPotentialPerAcre ?? 0,
    );
  });

  test('a caller-named wrong plate still loses emergence', () => {
    const state = baseState();
    const machine = {
      machineId: 'M-P16',
      equipmentId: 'planter_16row',
      condition: 100,
      engineHours: 0,
      resaleValueCents: 100,
      configure: { installedOptions: ['precision_seed_meter'] },
    };
    const staged: State = {
      ...state,
      machinery: { machines: [...state.machinery.machines, machine] },
    };
    const order = plantOrder(staged, machine.machineId, {
      seedPlateId: 'soybean_plate',
    });
    const next = applyCropWorkOrderCompletion(staged, order, catalog.crops, {
      ...staged.clock,
      phase: 'afternoon',
    });
    const meter = standFor({
      installedOptions: ['precision_seed_meter'],
    }).stand;
    expect(next.fields[0]?.cropStand?.yieldPotentialPerAcre).toBeLessThan(
      meter?.yieldPotentialPerAcre ?? 0,
    );
  });
});

describe('P16-08 seed is consumed only for a bound order', () => {
  test('activation precedes consumption in the planting path', () => {
    const text = source('tools/registry-work-order-planting.ts');
    const consume = text.indexOf('consumeSeedInventoryForPlantOrder(');
    const activation = text.indexOf('maybeActivateCropWorkOrder(');
    expect(activation).toBeGreaterThan(-1);
    expect(consume).toBeGreaterThan(activation);
  });
});

describe('P16-09 stamped/catalog weight drives compaction', () => {
  test('catalog base weight gives a bare planter a non-zero uplift', () => {
    const bare = compactionUplift({
      saturation: 0.9,
      implementWeightKg: 4_500,
    });
    const none = compactionUplift({ saturation: 0.9 });
    expect(bare).toBeGreaterThan(none);
  });

  test('caller zero cannot erase a stamped heavy implement', () => {
    const field = baseState().fields[0];
    if (field === undefined) throw new Error('missing field');
    const stamped = standFor({ implementWeightKg: 5_200 }).compaction;
    const state = baseState();
    const machine = {
      machineId: 'M-P16',
      equipmentId: 'planter_16row',
      condition: 100,
      engineHours: 0,
      resaleValueCents: 100,
      configure: { implementWeightKg: 5_200 },
    };
    const staged: State = {
      ...state,
      machinery: { machines: [...state.machinery.machines, machine] },
    };
    const order = plantOrder(staged, machine.machineId, {
      implementWeightKg: 0,
    });
    const next = applyCropWorkOrderCompletion(staged, order, catalog.crops, {
      ...staged.clock,
      phase: 'afternoon',
    });
    expect(next.fields[0]?.compaction).toBe(stamped);
  });
});

describe('P16-10 plant capability is checked on the bound implement', () => {
  test('a planter-capable unit passes; a bare tractor is refused', () => {
    const state = baseState();
    const tractor = state.machinery.machines.find(
      (item) => item.equipmentId === 'row_crop_tractor_150',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const order = plantOrder(state, tractor.machineId);
    const bare = machineCapabilityVerdict(state, order, tractor, catalogView);
    expect(bare.ok).toBe(false);
    const attached = {
      ...tractor,
      attachmentId: 'planter_16row',
    };
    expect(
      machineCapabilityVerdict(state, order, attached, catalogView).ok,
    ).toBe(true);
  });
});

describe('P16-11 overdue notice names its enabling tool', () => {
  test('the planter alert maps to calibrate_equipment', () => {
    expect(noticeEnablingTool('PLANTER_UNCALIBRATED')).toBe(
      'calibrate_equipment',
    );
    expect(noticeEnablingTool('NO_SUCH_NOTICE_CODE')).toBeUndefined();
  });
});

describe('P16-12 lease schema exposes factory option aliases', () => {
  test('provider schemas list all three option keys', () => {
    const schema = exportToolSchemas().find(
      (item) => item.name === 'lease_machine',
    );
    const inputSchema = schema?.inputSchema ?? {};
    const properties =
      (
        inputSchema as {
          readonly properties?: Record<string, unknown>;
        }
      ).properties ?? {};
    expect(properties['options']).toBeDefined();
    expect(properties['optionIds']).toBeDefined();
    expect(properties['option_ids']).toBeDefined();
  });
});

describe('P16-13 service becomes due automatically at the interval', () => {
  const tractorId = 'row_crop_tractor_150';

  test('an overdue crossing posts one service at Night', () => {
    const state = baseState();
    const clock = clockAtTick((state.clock.yearIndex * 365 + 100 - 1) * 4 + 3);
    const staged: State = {
      ...state,
      clock,
      machinery: {
        machines: state.machinery.machines.map((item) =>
          item.equipmentId === tractorId
            ? {
                ...item,
                engineHours: 200,
                lastServiceEngineHours: 50,
                condition: 70,
              }
            : item,
        ),
      },
    };
    const next = createMachinerySystem().run(staged, {
      completedClock: clock,
      seed: 'p16-service',
    }) as State;
    const serviced = next.machinery.machines.find(
      (item) => item.equipmentId === tractorId,
    );
    expect(serviced?.condition).toBe(100);
    expect(serviced?.lastServiceEngineHours).toBe(200);
    expect(
      next.notices.filter((item) => item.code === 'MAINTENANCE_COMPLETED'),
    ).toHaveLength(1);
  });

  test('a healthy machine is untouched; no cash defers service', () => {
    const state = baseState();
    const clock = clockAtTick((state.clock.yearIndex * 365 + 100 - 1) * 4 + 3);
    const build = (
      cashCents: number,
      engineHours: number,
      lastServiceEngineHours: number,
    ): State => ({
      ...state,
      clock,
      finance: { ...state.finance, cashCents },
      machinery: {
        machines: state.machinery.machines.map((item) =>
          item.equipmentId === tractorId
            ? { ...item, engineHours, lastServiceEngineHours, condition: 70 }
            : item,
        ),
      },
    });
    const healthy = createMachinerySystem().run(
      build(state.finance.cashCents, 20, 20),
      { completedClock: clock, seed: 'p16-healthy' },
    ) as State;
    expect(
      healthy.machinery.machines.find((item) => item.equipmentId === tractorId)
        ?.condition,
    ).toBe(70);
    const broke = createMachinerySystem().run(build(0, 200, 50), {
      completedClock: clock,
      seed: 'p16-broke',
    }) as State;
    expect(
      broke.machinery.machines.find((item) => item.equipmentId === tractorId)
        ?.condition,
    ).toBe(70);
    expect(
      broke.notices.some((item) => item.code === 'MAINTENANCE_DEFERRED'),
    ).toBe(true);
  });
});

describe('F-P16-01 a worn planter slows the planting rate', () => {
  test('condition 60 planter works fewer acres per tick than condition 100', () => {
    const base = baseState();
    const tractor = base.machinery.machines.find(
      (item) => item.equipmentId === 'row_crop_tractor_150',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const workedAcresFor = (planterCondition: number): number => {
      const planter = {
        machineId: 'M-P16-RATE',
        equipmentId: 'planter_16row',
        condition: planterCondition,
        engineHours: 0,
        resaleValueCents: 100,
        calibrationDays: { planter: 0 },
      };
      const order: WorkOrderState = {
        ...plantOrder(base, tractor.machineId),
        configuredAttachmentId: 'planter_16row',
        operatorId: 'W-owner',
      };
      const state: State = {
        ...base,
        machinery: {
          machines: [
            ...base.machinery.machines.map((item) =>
              item.machineId === tractor.machineId
                ? { ...item, attachmentId: 'planter_16row' }
                : item,
            ),
            planter,
          ],
        },
        workOrders: [order],
      };
      const result = runScheduler(
        state,
        4,
        state.clock,
        { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
        catalog.crops,
        'p16-worn-rate',
        catalog.equipment,
      );
      return result.state.workOrders[0]?.progressPct ?? 0;
    };
    const fresh = workedAcresFor(100);
    const worn = workedAcresFor(60);
    expect(fresh).toBeGreaterThan(0);
    expect(worn).toBeGreaterThan(0);
    expect(worn).toBeLessThan(fresh);
  });
});

describe('F-P16-09 calibrate_equipment is idempotent within the interval', () => {
  test('a same-day repeat returns ALREADY_CALIBRATED and charges no hours', async () => {
    const session = createSession(
      await createRun({ seed: 'p16-calibrate-twice' }),
    );
    const machine = session.run.state.machinery.machines.find(
      (candidate) => candidate.equipmentId === 'planter_8row',
    );
    if (machine === undefined) throw new Error('missing planter');
    // The opening fleet ships calibrated (NEW-CAL-DEBT); age the stamp so the
    // first call is a real calibration and the same-day repeat is the no-op.
    machine.calibrationDays = { planter: -400 };
    const first = await invokeTool(session, 'calibrate_equipment', {
      machineId: machine.machineId,
      kind: 'planter',
    });
    expect(first.code).toBe('OK');
    const workedAfterFirst =
      session.run.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
    const second = await invokeTool(session, 'calibrate_equipment', {
      machineId: machine.machineId,
      kind: 'planter',
    });
    expect(second.code).toBe('ALREADY_CALIBRATED');
    const workedAfterSecond =
      session.run.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
    expect(workedAfterSecond).toBe(workedAfterFirst);
  });
});

describe('F-P16-03 no-till coulter earns a residue-cutting credit', () => {
  test('a fitted coulter raises yield potential on high-residue ground', () => {
    const base = baseState();
    const residueField = { ...base.fields[0], residueKgHa: 3_000 };
    if (residueField === undefined) throw new Error('missing field');
    const standForResidue = (
      configure: Record<string, unknown>,
    ): number | undefined => {
      const machine = {
        machineId: 'M-P16-C',
        equipmentId: 'planter_16row',
        condition: 100,
        engineHours: 0,
        resaleValueCents: 100,
        configure,
      };
      const staged: State = {
        ...base,
        fields: [residueField, ...base.fields.slice(1)],
        machinery: { machines: [...base.machinery.machines, machine] },
      };
      const next = applyCropWorkOrderCompletion(
        staged,
        plantOrder(staged, machine.machineId),
        catalog.crops,
        { ...staged.clock, phase: 'afternoon' },
      );
      return next.fields[0]?.cropStand?.yieldPotentialPerAcre;
    };
    const bare = standForResidue({});
    const coulter = standForResidue({
      installedOptions: ['no_till_coulter'],
    });
    expect(coulter).toBeGreaterThan(bare ?? 0);
  });

  test('a coulter on clean ground does not add a free bonus', () => {
    const clean = standFor({}).stand;
    const coulterClean = standFor({
      installedOptions: ['no_till_coulter'],
    }).stand;
    expect(coulterClean?.yieldPotentialPerAcre).toBe(
      clean?.yieldPotentialPerAcre,
    );
  });
});

describe('F-P16-04 seed buffer is sized by the planter rate', () => {
  test('20 acres at 9 ac/h exposes a 1-hour / 9-acre buffer', () => {
    const buffer = plantingSeedBufferFor({
      acres: 20,
      acresPerHour: 9,
      seedUnits: 33_500 * 20,
    });
    expect(buffer.acresPerHour).toBe(9);
    expect(buffer.bufferHours).toBe(1);
    expect(buffer.bufferAcres).toBe(9);
    expect(buffer.coveredAcres).toBe(29);
    expect(buffer.bufferSeedUnits).toBe(33_500 * 9);
    expect(buffer.runHoursAtRate).toBeCloseTo(2.22, 1);
  });

  test('the booking response publishes the seed buffer', () => {
    const text = source('tools/registry-work-order-planting.ts');
    expect(text).toContain('seedBuffer: plantingSeedBufferFor(');
  });
});

describe('F-P16-07 an underpowered tractor carries structured hp data', () => {
  test('configure_machine names the 150 hp shortfall', async () => {
    const session = createSession(
      await createRun({ seed: 'p16-underpowered' }),
    );
    session.run.state = {
      ...session.run.state,
      machinery: {
        ...session.run.state.machinery,
        machines: [
          ...session.run.state.machinery.machines,
          {
            machineId: 'M-P16-UNDER',
            equipmentId: 'planter_16row',
            condition: 100,
            engineHours: 0,
            resaleValueCents: 0,
          } as (typeof session.run.state.machinery.machines)[number],
        ],
      },
    };
    const tractor = session.run.state.machinery.machines.find(
      (item) => item.equipmentId === 'utility_tractor_75',
    );
    if (tractor === undefined) throw new Error('missing 75 hp tractor');
    const result = await invokeTool(session, 'configure_machine', {
      machineId: tractor.machineId,
      attachmentId: 'M-P16-UNDER',
    });
    expect(result.code).toBe('IMPLEMENT_INCOMPATIBLE');
    const data = result.data as {
      readonly requiredPowerHp?: number;
      readonly offeredPowerHp?: number | null;
    };
    expect(data.requiredPowerHp).toBe(150);
    expect(data.offeredPowerHp).toBe(75);
  });
});

describe('F-P16-02 a leased planter is calibration-fresh on delivery', () => {
  test('lease_machine stamps calibrationDays for the planter', async () => {
    const session = createSession(await createRun({ seed: 'p16-lease-cal' }));
    const qualified: State = {
      ...session.run.state,
      finance: { ...session.run.state.finance, cashCents: 50_000_000 },
      machinery: {
        ...session.run.state.machinery,
        operatorQualifiedTiers: ['T2'],
      },
    };
    session.run.state = qualified;
    const leased = await invokeTool(session, 'lease_machine', {
      equipmentId: 'planter_16row',
      machineId: 'M-P16-LEASE-CAL',
    });
    expect(leased.code).toBe('OK');
    const machine = session.run.state.machinery.machines.find(
      (item) => item.equipmentId === 'planter_16row' && item.leased === true,
    );
    expect(machine?.calibrationDays?.['planter']).toBeTypeOf('number');
  });
});
