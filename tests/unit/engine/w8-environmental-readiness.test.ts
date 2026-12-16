/** Isolated W8 wiring tests: weather-driven wear, lay-up, power, energy and storage. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  binDustFireRisk,
  performBinEntry,
} from '../../../src/farmbench/engine/bin-entry.ts';
import {
  convertFieldToEnergy,
  energyCapacityFactor,
  energyKwhForDay,
  energySeasonSolarMjTotal,
  settleEnergyContracts,
} from '../../../src/farmbench/engine/diversified-enterprises.ts';
import {
  applyFloodAssetExposure,
  applyStructureWeatherDamage,
  protectAssetsFromFlood,
  STRUCTURE_DAMAGE_EVENT_IDS,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  coldStartFailureRisk,
  machineColdExposureLossPct,
  terrainFuelUplift,
  weatherWearMultiplier,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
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
import { storageAirForDay } from '../../../src/farmbench/engine/storage-logistics.ts';
import { weatherForRunDay } from '../../../src/farmbench/engine/weather.ts';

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
        'W-001',
      ),
      tick,
    ),
    lastProgressTick: tick,
    lastProgressHours: hours,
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

  test('cold-start helper is the single risk source and cold wear doubles', () => {
    expect(coldStartFailureRisk(false, true)).toBe(0.25);
    expect(coldStartFailureRisk(true, true)).toBe(0);
    expect(coldStartFailureRisk(false, false)).toBe(0);
    expect(machineColdExposureLossPct(-5, 0.25)).toBeGreaterThan(
      machineColdExposureLossPct(-1, 0.25),
    );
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
    const nightClock = { ...base.clock, day: 340, phase: 'night' as const };
    const exposed = createMachinerySystem().run(withFuel, {
      completedClock: nightClock,
      seed: 'w8-exposure',
    });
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
      { completedClock: nightClock, seed: 'w8-exposure' },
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
