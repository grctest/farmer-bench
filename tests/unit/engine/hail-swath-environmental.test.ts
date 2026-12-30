/** End-to-end hail-swath environment checks: seed-0 storm, severity, outlook and response. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { uniform } from '../../../src/farmbench/core/rng.ts';
import { hailReplantRecommendedForStand } from '../../../src/farmbench/engine/crop-kill-gates.ts';
import { growingCropValueCents } from '../../../src/farmbench/engine/crop-valuation.ts';
import {
  advanceAllZones,
  cropWeatherStress,
  zoneHarvestYieldPerAcre,
} from '../../../src/farmbench/engine/crop-zones.ts';
import { createEventSystem } from '../../../src/farmbench/engine/events.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  type CropStand,
  createCropStand,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { terminationAllowedForStand } from '../../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();

function cornStand(stage: CropStand['stage']): CropStand {
  return {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      upperTempC: 30,
      gddTarget: 1_425,
      plantingDay: 1,
      plantingYear: 0,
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
    stage,
  };
}

function hailStormDay(seed: string, yearIndex = 0): number {
  const annualProbability = 0.2;
  const draw = uniform(seed, 'events', yearIndex, 'hail-season', 5);
  return draw < annualProbability
    ? 1 + Math.floor((draw / annualProbability) * 365)
    : 0;
}

function firstFieldRow(data: unknown): Record<string, unknown> {
  const fields = (data as { fields: readonly Record<string, unknown>[] })
    .fields;
  const row = fields[0];
  if (row === undefined) throw new Error('missing field row');
  return row;
}

describe('hail swath environmental readiness', () => {
  test('seed 1 sees a hail storm in year 0', async () => {
    const day = hailStormDay('1');
    expect(day).toBeGreaterThan(0);
    const run = await createRun({ seed: '1' });
    const system = createEventSystem(catalog.events);
    const next = system.run(run.state, {
      completedClock: { ...run.state.clock, day, phase: 'night' },
      seed: '1',
    });
    const hail = next.events.find((event) => event.eventId === 'hail');
    expect(hail).toBeDefined();
    expect(hail?.rawSeverity).toBeDefined();
  });

  test('a seeded hail event can roll high severity', async () => {
    let chosen: { seed: string; day: number } | undefined;
    for (let index = 0; index < 500 && chosen === undefined; index += 1) {
      const seed = `hail-sev-${index}`;
      const day = hailStormDay(seed);
      const raw = uniform(seed, 'events', 0, 'hail-severity', 0);
      if (day > 0 && raw >= 0.75) chosen = { seed, day };
    }
    expect(chosen).toBeDefined();
    if (chosen === undefined) return;
    const run = await createRun({ seed: chosen.seed });
    const next = createEventSystem(catalog.events).run(run.state, {
      completedClock: { ...run.state.clock, day: chosen.day, phase: 'night' },
      seed: chosen.seed,
    });
    const hail = next.events.find((event) => event.eventId === 'hail');
    expect(hail?.severity).toBe('high');
  });

  test('get_field_status and get_field_microclimate publish the hail outlook', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const status = await invokeTool(session, 'get_field_status', {
      fieldId: 'F-001',
    });
    expect(status.code).toBe('OK');
    const row = firstFieldRow(status.data);
    expect(row['locationM']).toBeDefined();
    const outlook = row['hailOutlook'] as {
      eventId: string;
      days: readonly { day: number; fieldSwathIntensity01: number }[];
    };
    expect(outlook.eventId).toBe('hail');
    expect(outlook.days.length).toBeGreaterThan(0);

    const micro = await invokeTool(session, 'get_field_microclimate', {
      fieldId: 'F-001',
    });
    expect(micro.code).toBe('OK');
    const microRow = (
      micro.data as { microclimates: readonly Record<string, unknown>[] }
    ).microclimates[0];
    expect(microRow).toBeDefined();
    const local = microRow?.['localWeather'] as Record<string, unknown>;
    expect(typeof local['windDirectionDeg']).toBe('number');
    expect(microRow?.['hailOutlook']).toBeDefined();
  });

  test('a surviving hail-damaged stand can be terminated and replanted', () => {
    expect(
      terminationAllowedForStand({
        cropId: 'corn',
        stage: 'grain_fill',
        hailDamagePct: 0.4,
      }),
    ).toBe(true);
    expect(
      terminationAllowedForStand({
        cropId: 'corn',
        stage: 'grain_fill',
        hailDamagePct: 0.1,
      }),
    ).toBe(false);
    expect(hailReplantRecommendedForStand({ hailDamagePct: 0.35 })).toBe(true);
    expect(hailReplantRecommendedForStand({ deathCause: 'hail' })).toBe(true);
  });

  test('straddling zones receive different hail damage', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const zones = [
      {
        id: 'Z-01',
        acres: 20,
        cropStand: { ...cornStand('grain_fill'), cumulativeQuality: 1 },
        standStatus: 'active' as const,
      },
      {
        id: 'Z-02',
        acres: 20,
        cropStand: { ...cornStand('grain_fill'), cumulativeQuality: 1 },
        standStatus: 'active' as const,
      },
    ];
    const advanced = advanceAllZones(zones, {
      day: 120,
      yearIndex: 0,
      phase: 'night',
      tMinC: 18,
      tMaxC: 28,
      gddScale: 0.25,
      soilTempC: 20,
      hailIntensityForZone: (zone) => (zone.id === 'Z-02' ? 0.9 : 0),
    });
    const shed = advanced.find((zone) => zone.id === 'Z-01');
    const struck = advanced.find((zone) => zone.id === 'Z-02');
    expect(shed?.cropStand?.hailDamagePct).toBeUndefined();
    expect(struck?.cropStand?.hailDamagePct ?? 0).toBeGreaterThan(0.3);
    expect(struck?.cropStand?.hailYieldFactor ?? 1).toBeLessThan(0.7);
  });

  test('a hail yield factor cuts settled yield and standing-crop value', () => {
    const stand = { ...cornStand('grain_fill'), hailYieldFactor: 0.7 };
    const withoutHail = zoneHarvestYieldPerAcre(stand, {});
    const struck = zoneHarvestYieldPerAcre(
      { ...stand, hailYieldFactor: 1 },
      {},
    );
    expect(withoutHail.biologicalYieldPerAcre).toBeCloseTo(
      struck.biologicalYieldPerAcre * 0.7,
      6,
    );
    expect(growingCropValueCents(stand, 10)).toBeCloseTo(
      growingCropValueCents({ ...stand, hailYieldFactor: 1 }, 10) * 0.7,
      4,
    );
    const stress = cropWeatherStress({
      field: { ...buildStartingState(catalog).fields[0], cropStand: stand },
      weather: { tMinC: 10, tMaxC: 20, precipMm: 0 } as never,
      drought: false,
      workOrders: [],
      ticks: 0,
      hailDamagePct: 0.4,
    } as never);
    expect(stress.hailReplantRecommended).toBe(true);
  });
});
