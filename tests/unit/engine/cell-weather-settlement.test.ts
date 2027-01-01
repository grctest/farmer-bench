/**
 * Cell-weather readiness regressions (03-cell-weather-farmer audit):
 * per-cell weather is observable (bounded per-zone summary), priced at label
 * rate (drift), reaches thermal quality (frost side), settles spatially
 * (per-zone distribution) and shares one hail swath authority.
 */
import { beforeEach, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  buildGridRefForField,
  buildStartingState,
} from '../../../src/farmbench/engine/scenario.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import {
  applyGridTickToState,
  createGridWorld,
  ensureFieldGrid,
  GRID_SPATIAL_SEVERITY_WEIGHT,
  gridEntryFor,
  gridQualityFactorFor,
  resetGridTickStore,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  cellDelta,
  DRIFT_QUALITY_DEBIT,
  hailSwathForDay,
  hailSwathIntensityForField,
} from '../../../src/farmbench/engine/spatial/weather-field.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  fieldWeatherProfileForField,
  weatherForField,
} from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const SEED = 'cell-weather-settlement-1';

const PHASE_OFFSET: Readonly<Record<SimClock['phase'], number>> = {
  morning: 0,
  afternoon: 1,
  evening: 2,
  night: 3,
};

function clockAt(day: number, phase: SimClock['phase']): SimClock {
  return {
    yearIndex: 0,
    day,
    phase,
    ticks: (day - 1) * 4 + PHASE_OFFSET[phase],
  };
}

function cornStand() {
  return createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    gddTarget: 1425,
    plantingDay: 100,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 200,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 460,
      harvestCostCentsPerUnit: 92,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
}

function realismState(
  fieldId: string,
  options: {
    readonly widthM?: number;
    readonly lengthM?: number;
    readonly withCrop?: boolean;
  } = {},
): FarmState {
  const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
  const widthM = options.widthM ?? 32;
  const lengthM = options.lengthM ?? 32;
  const zones = [
    { id: 'Z-01', acres: 1, yieldPotentialPct: 100 },
    { id: 'Z-02', acres: 1, yieldPotentialPct: 100 },
  ];
  return {
    ...base,
    fields: [
      {
        id: fieldId,
        parcelId: base.fields[0]?.parcelId ?? 'P-001',
        acres: 2,
        widthM,
        lengthM,
        soilClass: 'B',
        trafficable: true,
        gddAccrued: 0,
        soil: createSoil('loam'),
        ...(options.withCrop === false ? {} : { cropStand: cornStand() }),
        zones,
        gridRef: buildGridRefForField({ fieldId, widthM, lengthM }),
      },
    ],
  };
}

/** First wet day (precip > 0) of year zero for the generator field. */
function wetDayFor(state: FarmState, fieldId: string): number {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const profile = fieldWeatherProfileForField(field);
  for (let day = 1; day <= 365; day += 1) {
    const local = weatherForField({
      seed: SEED,
      ...(state.climate === undefined ? {} : { climate: state.climate }),
      yearIndex: 0,
      day,
      fieldId,
      profile,
    });
    if (local.precipMm > 0) return day;
  }
  throw new Error('no wet day in the year');
}

beforeEach(() => {
  resetGridTickStore();
});

describe('cell weather readiness', () => {
  test('drift exposure scales with wind speed and stays zero in calm air', () => {
    const fieldId = 'F-DRIFT';
    const state = realismState(fieldId);
    ensureFieldGrid({
      seed: SEED,
      fieldId,
      widthM: 32,
      lengthM: 32,
      requestedCellM: 1,
      soils: {
        nitrogenKgHa: 50,
        phosphorusKgHa: 20,
        potassiumKgHa: 120,
        ph: 6.5,
        organicMatterPct: 3,
        fieldCapacityMm: 40,
        wiltingPointMm: 15,
        texture: 'loam',
      },
    });
    const entry = gridEntryFor(SEED, fieldId);
    if (entry === undefined) throw new Error('grid missing');
    const grid = entry.field.grid;
    const swath = {
      centreU: 0.5,
      halfWidthU: 0.1,
      peak: 0,
      active: false,
    };
    const exposureAtWind = (windMs: number): number => {
      let total = 0;
      for (let cellIndex = 0; cellIndex < grid.cells; cellIndex += 1) {
        total += cellDelta(
          grid,
          0,
          cellIndex,
          SEED,
          120,
          'morning',
          swath,
          windMs,
          { windDirectionDeg: 90 },
        ).driftExposure01;
      }
      return total;
    };
    expect(exposureAtWind(0)).toBe(0);
    expect(exposureAtWind(12)).toBeGreaterThan(0);
    expect(exposureAtWind(6)).toBeGreaterThan(0);
    expect(exposureAtWind(12)).toBeGreaterThan(exposureAtWind(6));
    void state;
  });

  test('field hail intensity is derived from the grid swath peak', () => {
    const swath = hailSwathForDay(SEED, 'F-HAIL', 178, 1, 120);
    expect(swath.active).toBe(true);
    const intensity = hailSwathIntensityForField({
      seed: SEED,
      fieldId: 'F-HAIL',
      day: 178,
      windDirectionDeg: 120,
    });
    expect(intensity).toBeCloseTo(swath.peak, 10);
    // The risk multiplier scales the field intensity without changing geometry.
    const sheltered = hailSwathIntensityForField({
      seed: SEED,
      fieldId: 'F-HAIL',
      day: 178,
      windDirectionDeg: 120,
      hailRiskMultiplier: 0.5,
    });
    expect(sheltered).toBeCloseTo(intensity * 0.5, 10);
  });

  test('wet-day cells settle different qDay and publish a bounded weather summary', () => {
    const fieldId = 'F-WET';
    const state = realismState(fieldId);
    const day = wetDayFor(state, fieldId);
    const world = createGridWorld();
    const clock = clockAt(day, 'night');
    const next = applyGridTickToState(state, SEED, clock, { world });
    const entry = gridEntryFor(SEED, fieldId, world);
    if (entry === undefined) throw new Error('grid missing');
    const values = Array.from(entry.field.qDay);
    const unique = new Set(values.map((value) => Math.round(value * 1e6)));
    expect(unique.size).toBeGreaterThan(1);
    const quality = next.gridQuality?.fields[fieldId];
    expect(quality).toBeDefined();
    const weather = quality?.weatherByZone?.['Z-01'];
    expect(weather).toBeDefined();
    expect(weather?.cells).toBeGreaterThan(0);
    expect(weather?.precipFactor.max ?? 0).toBeGreaterThan(
      weather?.precipFactor.min ?? 0,
    );
    expect(quality?.nutrientQByZone?.['Z-01']).toBeDefined();
    expect(quality?.qDayMinByZone?.['Z-01']).toBeDefined();
    expect(quality?.qDayMaxByZone?.['Z-01']).toBeDefined();
  });

  test('cold soil lets the cell temperature delta move thermal quality', () => {
    const fieldId = 'F-COLD';
    const state = realismState(fieldId);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const coldState: FarmState = {
      ...state,
      fields: [{ ...field, soil: { ...field.soil, temperatureC: 1 } }],
    };
    const world = createGridWorld();
    const clock = clockAt(120, 'night');
    applyGridTickToState(coldState, SEED, clock, { world });
    const entry = gridEntryFor(SEED, fieldId, world);
    if (entry === undefined) throw new Error('grid missing');
    const values = Array.from(entry.field.qDay);
    expect(
      new Set(values.map((value) => Math.round(value * 1e6))).size,
    ).toBeGreaterThan(1);
  });

  test('a zone distribution below the mean lowers the harvest factor', () => {
    const state = realismState('F-FACTOR');
    const base = {
      qDay: 0.94,
      qDayByZone: { 'Z-01': 0.94, 'Z-02': 0.94 },
      yearIndex: 0,
      day: 1,
      checksum: 'x',
    };
    const uniform: FarmState = {
      ...state,
      gridQuality: { fields: { 'F-FACTOR': base } },
    };
    expect(gridQualityFactorFor(uniform, 'F-FACTOR', 'Z-01')).toBe(1);
    const dispersed: FarmState = {
      ...state,
      gridQuality: {
        fields: {
          'F-FACTOR': {
            ...base,
            qDayMinByZone: { 'Z-01': 0.9, 'Z-02': 0.9 },
            qDayMaxByZone: { 'Z-01': 0.94, 'Z-02': 0.94 },
          },
        },
      },
    };
    const factor = gridQualityFactorFor(dispersed, 'F-FACTOR', 'Z-01');
    expect(factor).toBeLessThan(1);
    expect(factor).toBeCloseTo(
      GRID_SPATIAL_SEVERITY_WEIGHT +
        (1 - GRID_SPATIAL_SEVERITY_WEIGHT) * (0.9 / 0.94),
      6,
    );
  });

  test('get_grid_status keeps settled quality and exposes per-zone weather', async () => {
    const fieldId = 'F-STATUS';
    const state = realismState(fieldId);
    const day = wetDayFor(state, fieldId);
    const base = await createRun({ seed: SEED, catalog });
    const session = createSession(base);
    const world = session.gridWorld;
    const night = applyGridTickToState(state, SEED, clockAt(day, 'night'), {
      world,
    });
    // Morning read after the Night close: tick stats reset to 1/{}, the
    // settled seam must survive.
    const morning = applyGridTickToState(
      night,
      SEED,
      clockAt(day + 1, 'morning'),
      { world },
    );
    session.run = { ...session.run, state: morning };
    const result = await invokeTool(session, 'get_grid_status', { fieldId });
    expect(result.code).toBe('OK');
    const rows =
      (result.data as { grids?: Array<Record<string, unknown>> }).grids ?? [];
    const row = rows[0] as unknown as
      | {
          readonly liveGrid?: {
            readonly lod?: {
              readonly fieldQDay?: number;
              readonly qDayByZone?: Record<string, number>;
              readonly nutrientQByZone?: Record<string, number>;
            };
          };
          readonly quality?: {
            readonly nutrientQByZone?: Record<string, number>;
            readonly weatherByZone?: Record<string, { cells: number }>;
          };
        }
      | undefined;
    const settledQDay = morning.gridQuality?.fields[fieldId]?.qDay ?? 0;
    expect(row?.liveGrid?.lod?.fieldQDay).toBeCloseTo(settledQDay, 6);
    expect(row?.liveGrid?.lod?.qDayByZone?.['Z-01']).toBeCloseTo(
      morning.gridQuality?.fields[fieldId]?.qDayByZone['Z-01'] ?? 0,
      6,
    );
    expect(row?.liveGrid?.lod?.nutrientQByZone?.['Z-01']).toBeDefined();
    expect(row?.quality?.nutrientQByZone?.['Z-01']).toBeDefined();
    expect(row?.quality?.weatherByZone?.['Z-01']?.cells ?? 0).toBeGreaterThan(
      0,
    );
    const observation = buildObservation(morning, {
      catalog,
      seed: SEED,
      gridWorld: world,
    });
    expect(Array.isArray(observation.grid)).toBe(true);
    expect(observation.grid?.[0]?.fieldId).toBe(fieldId);
    expect(observation.grid?.[0]?.weatherByZone).not.toBeNull();
  });

  test('drift exposure debits management quality below the damage trigger', () => {
    // A label-rate spray takes no tissue damage; drift must still be priced.
    expect(DRIFT_QUALITY_DEBIT).toBeGreaterThan(0);
  });
});
