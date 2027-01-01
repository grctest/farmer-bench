/** Isolated W8 wiring tests: weather-driven wear, lay-up, power, energy and storage. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  binDustFireRisk,
  performBinEntry,
} from '../../../src/farmbench/engine/bin-entry.ts';
import { compactionAfterPass } from '../../../src/farmbench/engine/crop-operations.ts';
import {
  convertFieldToEnergy,
  energyCapacityFactor,
  energyKwhForDay,
  energySeasonSolarMjTotal,
  settleEnergyContracts,
} from '../../../src/farmbench/engine/diversified-enterprises.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  applyFloodAssetExposure,
  applyStructureWeatherDamage,
  protectAssetsFromFlood,
  STRUCTURE_DAMAGE_EVENT_IDS,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  applyMachineWear,
  COLD_WEAR_MULTIPLIER,
  coldStartFailureRisk,
  machineBreakdownProbability,
  machineColdExposureLossPct,
  terrainFuelUplift,
  trafficRiskUplift,
  weatherWearMultiplier,
} from '../../../src/farmbench/engine/machinery.ts';
import {
  createMachinerySystem,
  tillageImplementBreakageHazard,
} from '../../../src/farmbench/engine/machinery-system.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import {
  advancePowerNight,
  generatorBurnForNight,
  generatorUsable,
  reportGridOutage,
  reportStormGridOutage,
  stormOutageDays,
} from '../../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  createSoil,
  isTrafficable,
  TRAFFICABILITY_MAX_WFPS,
} from '../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { storageAirForDay } from '../../../src/farmbench/engine/storage-logistics.ts';
import { fieldWorkable } from '../../../src/farmbench/engine/tile-drainage.ts';
import { weatherForRunDay } from '../../../src/farmbench/engine/weather.ts';
import { assessWorkWindow } from '../../../src/farmbench/engine/work-windows.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { COUNTERFACTUAL_LENSES } from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import { isDomainRejectionCode } from '../../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-engine#Engine unit tests#w8-environmental-readiness]]
const catalog = await loadCatalogBundle();

function activeOrder(
  fieldId: string,
  machineId: string,
  tick: number,
  hours: number,
) {
  const field = { acres: 20, widthM: 200, lengthM: 400 };
  return {
    ...activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: `WO-W8-${machineId}`,
          operation: 'till',
          fieldId,
          acres: field.acres,
          plan: planOperation(field, {
            implementWidthM: 6,
            speedKmh: 8,
            baseEfficiency: 0.75,
          }),
          createdTick: Math.max(0, tick - 1),
        }),
        machineId,
        'W-owner',
      ),
      tick,
    ),
    lastProgressTick: tick,
    lastProgressHours: hours,
    trafficOverride: true,
  };
}

describe('W8 weather-driven machinery effects', () => {
  test('mud and frozen contexts lift wear and fuel but neutral context does not', () => {
    expect(weatherWearMultiplier(undefined)).toBe(1);
    expect(weatherWearMultiplier({ waterFraction: 0.9 })).toBe(2.5);
    expect(weatherWearMultiplier({ temperatureC: 0 })).toBe(1.6);
    expect(terrainFuelUplift({ waterFraction: 0.9 })).toBe(0.15);
    expect(terrainFuelUplift({ temperatureC: 0 })).toBe(0.05);
    expect(terrainFuelUplift(undefined)).toBe(0);
  });

  test('cold-start helper is the single risk source and cold wear applies COLD_WEAR_MULTIPLIER', () => {
    expect(coldStartFailureRisk(false, true)).toBe(0.25);
    expect(coldStartFailureRisk(true, true)).toBe(0);
    expect(coldStartFailureRisk(false, false)).toBe(0);
    expect(machineColdExposureLossPct(-5, 0.25)).toBeGreaterThan(
      machineColdExposureLossPct(-1, 0.25),
    );
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const warm = applyMachineWear(machine, { hours: 4, wearFactor: 0.5 });
    const cold = applyMachineWear(machine, {
      hours: 4,
      wearFactor: COLD_WEAR_MULTIPLIER,
    });
    const warmLoss = machine.condition - warm.condition;
    const coldLoss = machine.condition - cold.condition;
    expect(COLD_WEAR_MULTIPLIER).toBe(4);
    expect(coldLoss / warmLoss).toBeCloseTo(8, 6);
  });

  test('a working machine in freezing weather records its cold-start risk', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    const machine = base.machinery.machines[0];
    if (field === undefined || machine === undefined)
      throw new Error('missing fixtures');
    const ready = {
      ...base,
      fields: [{ ...field, soil: { ...field.soil, temperatureC: -2 } }],
      machinery: {
        machines: [
          {
            ...machine,
            fuelTankL: 100,
            fuelCapacityL: 200,
            winterDiesel: false,
          },
        ],
      },
      workOrders: [
        activeOrder(field.id, machine.machineId, base.clock.ticks, 2),
      ],
    };
    const next = createMachinerySystem().run(ready, {
      completedClock: { ...base.clock, day: 330, phase: 'night' },
      seed: 'w8-cold-risk',
    });
    expect(next.machinery.machines[0]?.coldStartRiskPct).toBeGreaterThan(0);
    expect(next.machinery.machines[0]?.condition).toBeLessThan(
      machine.condition,
    );
  });

  test('winter lay-up suppresses overnight cold-soak damage in standard', () => {
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const withFuel = {
      ...base,
      machinery: {
        machines: [
          {
            ...machine,
            fuelTankL: 100,
            fuelCapacityL: 200,
            winterDiesel: false,
          },
        ],
      },
    };
    const field = base.fields[0];
    const busyOrder =
      field === undefined
        ? undefined
        : reserveWorkOrder(
            createWorkOrder({
              id: 'WO-W8-COLD-SOAK',
              operation: 'till',
              fieldId: field.id,
              acres: field.acres,
              plan: planOperation(
                {
                  acres: field.acres,
                  widthM: field.widthM,
                  lengthM: field.lengthM,
                },
                { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
              ),
              createdTick: base.clock.ticks,
            }),
            machine.machineId,
            'W-owner',
          );
    const nightClock = { ...base.clock, day: 340, phase: 'night' as const };
    const exposed = createMachinerySystem().run(
      {
        ...withFuel,
        structures: base.structures.filter(
          (structure) => structure.id !== 'machine_shed',
        ),
        ...(busyOrder === undefined ? {} : { workOrders: [busyOrder] }),
      },
      {
        completedClock: nightClock,
        seed: '1',
      },
    );
    const stored = createMachinerySystem().run(
      {
        ...withFuel,
        runConfig: { rulesetId: 'realism_v1' as const },
        machinery: {
          machines: [
            {
              ...machine,
              fuelTankL: 100,
              fuelCapacityL: 200,
              winterDiesel: false,
              laidUp: true,
              layUpYearIndex: base.clock.yearIndex,
              layUpDay: 330,
            },
          ],
        },
      },
      { completedClock: nightClock, seed: '1' },
    );
    expect(exposed.machinery.machines[0]?.condition).toBeLessThan(
      stored.machinery.machines[0]?.condition ?? 0,
    );
    expect(
      exposed.notices.some((notice) => notice.code === 'MACHINE_COLD_EXPOSURE'),
    ).toBe(true);
  });
});

describe('W8 power continuity', () => {
  test('outage cause is carried and load-based fuel burns per carried night', () => {
    const base = buildStartingState(catalog);
    const reported = reportGridOutage(base, 3, 'derecho');
    if (!reported.ok) throw new Error('outage failed');
    expect(reported.state.extendedSystems?.power?.cause).toBe('derecho');
    expect(generatorBurnForNight(20)).toBe(1);
    expect(generatorBurnForNight(40)).toBe(2);
    const storm = reportStormGridOutage(base, 'derecho', 0.75);
    if (!storm.ok) throw new Error('storm outage failed');
    expect(storm.state.extendedSystems?.power?.cause).toBe('derecho');
    expect(STRUCTURE_DAMAGE_EVENT_IDS).toContain('derecho');
    expect(stormOutageDays('derecho', 0.5)).toBe(2);
    expect(stormOutageDays('fire')).toBeNull();
    expect(generatorUsable(reported.state)).toBe(false);
    expect(
      advancePowerNight(reported.state).extendedSystems?.power?.gridUp,
    ).toBe(false);
    expect(
      advancePowerNight(reported.state).extendedSystems?.power
        ?.outageDaysRemaining,
    ).toBe(2);
  });
});

describe('W8 metered energy and condition', () => {
  test('metered kWh follows solar and condition derates capacity', () => {
    expect(energyKwhForDay(20, 12, 0.8)).toBeGreaterThan(
      energyKwhForDay(5, 12, 0.8),
    );
    expect(energyCapacityFactor(100)).toBe(1);
    expect(energyCapacityFactor(30)).toBe(0.3);
  });

  test('settlement records solar, kWh and applies structure condition', () => {
    const base = buildStartingState(catalog);
    const settleClock = { ...base.clock, day: 365 };
    const rich = {
      ...base,
      clock: settleClock,
      finance: { ...base.finance, cashCents: 100_000_000 },
    };
    const converted = convertFieldToEnergy(
      rich,
      rich.fields[0]?.id ?? 'F-001',
      'solar',
      settleClock,
    );
    if (!converted.ok) throw new Error('conversion failed');
    const damaged = {
      ...converted.state,
      structures: converted.state.structures.map((structure) =>
        structure.id.startsWith('ENERGY-')
          ? { ...structure, condition: 25 }
          : structure,
      ),
    };
    const seasonSolar = energySeasonSolarMjTotal(
      settleClock.day,
      (day) =>
        weatherForRunDay({ seed: 'w8', yearIndex: settleClock.yearIndex, day })
          .solarMj,
    );
    const healthy = settleEnergyContracts(
      converted.state,
      settleClock,
      seasonSolar,
    );
    const derated = settleEnergyContracts(damaged, settleClock, seasonSolar);
    if (!healthy.ok || !derated.ok) throw new Error('settlement failed');
    expect(seasonSolar).toBeGreaterThan(0);
    expect(healthy.data?.['solarMjSeasonTotal']).toBeGreaterThan(0);
    expect(healthy.data?.['kwhGenerated']).toBeGreaterThan(0);
    expect(derated.data?.['conditionFactor']).toBe(0.25);
    expect(derated.revenueCents).toBeLessThan(healthy.revenueCents);
  });
});

describe('W8 storage and structure consequences', () => {
  test('weather air resolves from the day and bin risk responds to humidity', () => {
    const base = buildStartingState(catalog);
    const air = storageAirForDay(
      {},
      weatherForRunDay({
        seed: 'w8-air',
        yearIndex: base.clock.yearIndex,
        day: base.clock.day,
      }),
    );
    expect(air.source).toBe('weather');
    const lot = {
      id: 'L-RISK',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 1_000_000,
      moisturePct: 24,
      wetHoldingHours: 1000,
    };
    expect(binDustFireRisk(lot, 30, 80)).toBeGreaterThan(
      binDustFireRisk(lot, 30, 35),
    );
    const entered = performBinEntry(
      {
        ...base,
        inventory: [
          lot,
          {
            id: 'L-HARNESS',
            productId: 'safety_harness',
            quantity: 1,
            unit: 'each',
            valueCents: 1,
          },
        ],
        extendedSystems: {
          ...base.extendedSystems,
          binEntrySafety: {
            oxygenPct: 21,
            harnessLotId: 'L-HARNESS',
            standbyObserverId: 'W-OBSERVER',
          },
        },
        labour: {
          wagesPayableCents: 0,
          workers: [
            {
              id: 'W-OBSERVER',
              role: 'observer',
              skill: 0.6,
              hourlyWageCents: 1_000,
              shiftHours: 8,
              fatigue: 0,
              payAccruedCents: 0,
              employed: true,
            },
          ],
        },
      },
      {
        lotId: 'L-RISK',
        oxygenPct: 21,
        harnessUsed: true,
        standbyObserver: true,
      },
      { airTemperatureC: 30, relativeHumidityPct: 80 },
      base.clock,
    );
    expect(entered.code).toBe('OK');
    expect(entered.data['recorded']).toBe(true);
  });

  test('storm and flood damage write down structures and protection prevents it', () => {
    const base = buildStartingState(catalog);
    const storm = applyStructureWeatherDamage(base, {
      eventId: 'derecho',
      severity: 1,
      structureIds: base.structures.slice(0, 1).map((item) => item.id),
      clock: base.clock,
    });
    expect(storm.writeDownCents).toBeGreaterThan(0);
    expect(storm.damagedIds).toHaveLength(1);

    const target = base.machinery.machines[0];
    if (target === undefined) throw new Error('missing machine');
    const protectedState = protectAssetsFromFlood(base, [
      target.machineId,
    ]).state;
    const damaged = applyFloodAssetExposure(base, base.clock, 1);
    const protectedDamage = applyFloodAssetExposure(
      protectedState,
      base.clock,
      1,
    );
    expect(damaged.damagedIds).toContain(target.machineId);
    expect(protectedDamage.damagedIds).not.toContain(target.machineId);
  });
});

describe('mud-trafficability readiness regressions', () => {
  test('frozen and saturated till bookings are registered domain rejections', async () => {
    for (const soilPatch of [
      { temperatureC: 0 },
      { temperatureC: 15, waterMm: 200 },
    ]) {
      const run = await createRun({ seed: '1' });
      const session = createSession(run);
      const state = session.run.state as FarmState;
      session.run = {
        ...session.run,
        state: {
          ...state,
          fields: state.fields.map((field) =>
            field.id === 'F-001'
              ? {
                  ...field,
                  trafficable: false,
                  soil: { ...field.soil, ...soilPatch },
                }
              : field,
          ),
        },
      };
      const res = await invokeTool(session, 'start_work_order', {
        operation: 'till',
        fieldId: 'F-001',
      });
      expect(res.ok).toBe(false);
      expect(res.code).toBe('TRAFFICABILITY');
      expect(isDomainRejectionCode(res.code)).toBe(true);
      expect((res.data as { enablingTool?: string }).enablingTool).toBeTruthy();
    }
  });

  test('spray work window honours trafficability', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    await invokeTool(session, 'manage_work_windows', { action: 'enable' });
    const state = session.run.state as FarmState;
    session.run = {
      ...session.run,
      state: {
        ...state,
        fields: state.fields.map((field) =>
          field.id === 'F-001'
            ? {
                ...field,
                trafficable: false,
                soil: { ...field.soil, temperatureC: 0 },
              }
            : field,
        ),
      },
    };
    expect(
      assessWorkWindow(session.run.state as FarmState, false).spray.code,
    ).toBe('TRAFFICABILITY');
    const read = await invokeTool(session, 'manage_work_windows', {
      action: 'read',
      fieldId: 'F-001',
    });
    const spray = (read.data as { windows: { spray: { code: string } } })
      .windows.spray;
    expect(spray.code).toBe('TRAFFICABILITY');
  });

  test('mud wear shares the trafficability PAW basis and wet compaction is reachable', () => {
    expect(weatherWearMultiplier({ waterFraction: 0.9 })).toBe(2.5);
    expect(
      weatherWearMultiplier({
        waterFraction: 0.9,
        plantAvailableWaterFraction: 0.6,
      }),
    ).toBe(1);
    expect(TRAFFICABILITY_MAX_WFPS).toBeLessThanOrEqual(0.58);
    expect(
      isTrafficable({ ...createSoil('loam'), waterMm: 200, temperatureC: 15 }),
    ).toBe(false);
    const wet = compactionAfterPass({
      soil: {
        waterMm: 200,
        saturation: 0.4,
        fieldCapacityMm: 200,
        wiltingPointMm: 80,
      },
      compaction: 0.1,
      physics: {},
    });
    expect(wet.wetBase).toBeCloseTo(0.25, 10);
  });

  test('mud raises breakdown probability and tillage implement breakage', () => {
    const base = machineBreakdownProbability(0.05, {
      inRegime: false,
      neglectUplift: 0,
      coldRisk: 0,
    });
    const wet = machineBreakdownProbability(0.05, {
      inRegime: false,
      neglectUplift: 0,
      coldRisk: 0,
      trafficRiskUplift: trafficRiskUplift({ waterFraction: 0.9 }),
    });
    expect(trafficRiskUplift({ waterFraction: 0.9 })).toBeCloseTo(0.075, 6);
    expect(wet).toBeGreaterThan(base);
    expect(
      tillageImplementBreakageHazard(4, 50, false, { waterFraction: 0.9 }),
    ).toBeGreaterThan(tillageImplementBreakageHazard(4, 50, false));
  });

  test('fieldWorkable prefers live soil and respects flood', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const frozen = {
      ...field,
      trafficable: true,
      soil: { ...field.soil, temperatureC: 0 },
    };
    expect(fieldWorkable(frozen)).toBe(false);
    const dry = {
      ...field,
      trafficable: false,
      soil: { ...field.soil, temperatureC: 15, waterMm: 100 },
    };
    expect(fieldWorkable(dry)).toBe(true);
    expect(fieldWorkable(dry, undefined, true)).toBe(false);
  });

  test('get_field_status publishes pre-work wear and thresholds; machinery status publishes points', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const fieldStatus = await invokeTool(session, 'get_field_status', {
      fieldId: 'F-001',
    });
    const row = (
      fieldStatus.data as {
        fields: {
          trafficabilityMaxWfps?: number;
          trafficabilityMaxWaterFraction?: number;
          workWearMultiplier?: number;
          terrainFuelUpliftPct?: number;
          mudRisk?: string;
        }[];
      }
    ).fields[0];
    expect(row?.trafficabilityMaxWfps).toBe(TRAFFICABILITY_MAX_WFPS);
    expect(row?.trafficabilityMaxWaterFraction).toBe(0.85);
    expect(row?.workWearMultiplier).toBe(1);
    expect(row?.terrainFuelUpliftPct).toBe(0);
    expect(row?.mudRisk).toBe('firm');
    const machineryStatus = await invokeTool(
      session,
      'get_machinery_status',
      {},
    );
    const machine = (
      machineryStatus.data as {
        machines: { weatherWearDeltaPoints?: number }[];
      }
    ).machines[0];
    expect(machine?.weatherWearDeltaPoints).toBe(0);
  });

  test('mud-trafficability lens is flagged as an opening-state proxy', () => {
    const lens = COUNTERFACTUAL_LENSES.find(
      (candidate) => candidate.id === 'mud-trafficability-machine-wear-farmer',
    );
    expect(lens?.proxy).toBe(true);
  });

  test('forcing frozen work can swap a full summer tank for winter grade', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const state = session.run.state as FarmState;
    session.run = {
      ...session.run,
      state: {
        ...state,
        fields: state.fields.map((field) =>
          field.id === 'F-001'
            ? {
                ...field,
                trafficable: false,
                soil: { ...field.soil, temperatureC: 0 },
              }
            : field,
        ),
      },
    };
    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'chisel_plow_12ft',
      operation: 'till',
      tyrePressureKpa: 60,
    });
    await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId: 'F-001',
      machineId: 'row_crop_tractor_150',
      operator: 'W-owner',
      trafficOverride: true,
    });
    const order = (session.run.state as FarmState).workOrders.at(-1) as {
      id: string;
    };
    const refused = await invokeTool(session, 'activate_work_order', {
      workOrderId: order.id,
      machineId: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(refused.code).toBe('COLD_START_REFUSED');
    expect(
      (refused.data as { operationalHint?: string }).operationalHint,
    ).toContain('drainFirst');
    const refueled = await invokeTool(session, 'refuel', {
      machineId: 'row_crop_tractor_150',
      litres: 120,
      source: 'pump',
      grade: 'winter',
      drainFirst: true,
    });
    expect(refueled.code).toBe('OK');
    const activated = await invokeTool(session, 'activate_work_order', {
      workOrderId: order.id,
      machineId: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(activated.code).toBe('OK');
  });
});
