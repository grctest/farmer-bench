/**
 * Enhancement slice 02 - spatial engine fixes.
 *
 * Covers: LOD estimate geometry parity (`lod.ts`), profile temperature
 * parity between the two cell-weather paths (`weather-field.ts`), the
 * stratiform/convective precip split, memory estimate including the
 * entry-local thermal arrays (`layers.ts`), zone-acreage validation and
 * write-driven roll-up invalidation (`grid-tick.ts`), the live checksum's
 * accumulator coverage, and the roll-up cache key's geometry identity.
 */
import { beforeEach, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import { isEventActive } from '../../../src/farmbench/engine/events.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  buildGridRefForField,
  buildStartingState,
} from '../../../src/farmbench/engine/scenario.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import {
  createGridRef,
  gridGeometryFor,
} from '../../../src/farmbench/engine/spatial/grid.ts';
import {
  applyGridTickToState,
  createGridWorld,
  ensureFieldGrid,
  GRID_ESTIMATE_LAYERS,
  gridEntryFor,
  gridLiveChecksum,
  resetGridTickStore,
  zoneStripsForField,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  allocFieldGrid,
  gridMemoryBytes,
  LAYER_NAMES,
  QUALITY_CHANNELS,
} from '../../../src/farmbench/engine/spatial/layers.ts';
import {
  decideLOD,
  lodEstimateParityNote,
} from '../../../src/farmbench/engine/spatial/parallel/lod.ts';
import {
  cachedZoneMean,
  createRollupCache,
} from '../../../src/farmbench/engine/spatial/parallel/rollup-cache.ts';
import {
  cellDelta,
  hailSwathForDay,
  standardCellWeatherFor,
} from '../../../src/farmbench/engine/spatial/weather-field.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  convectiveCellForDay,
  dailyWeather,
  fieldWeatherProfileForField,
  weatherForField,
} from '../../../src/farmbench/engine/weather.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-02]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-slice-02';

const soils = {
  nitrogenKgHa: 52.5,
  phosphorusKgHa: 18,
  potassiumKgHa: 130,
  ph: 6.5,
  organicMatterPct: 3,
  moistureMm: 140,
  fieldCapacityMm: 200,
  wiltingPointMm: 80,
};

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

function realismState(fieldId: string): FarmState {
  const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
  return {
    ...base,
    fields: [
      {
        id: fieldId,
        parcelId: base.fields[0]?.parcelId ?? 'P-001',
        acres: 1,
        widthM: 64,
        lengthM: 64,
        soilClass: 'B',
        trafficable: true,
        gddAccrued: 0,
        soil: createSoil('loam'),
        cropStand: cornStand(),
        zones: [{ id: 'Z-01', acres: 1, yieldPotentialPct: 100 }],
        gridRef: buildGridRefForField({
          fieldId,
          widthM: 64,
          lengthM: 64,
        }),
      },
    ],
  };
}

beforeEach(() => {
  resetGridTickStore();
});

describe('LOD estimate geometry', () => {
  test('known dimensions estimate from allocation geometry, not the floor', () => {
    const widthM = 1001;
    const heightM = 1001;
    const base1mCells = gridGeometryFor(widthM, heightM, 1).cells;
    const input = {
      base1mCells,
      layers: 10,
      requestedCellM: 1 as const,
      maxGridMB: 2,
    };
    const legacy = decideLOD(input);
    expect(legacy.cellM).toBe(5);
    expect(legacy.estCells).toBe(Math.floor(base1mCells / 25));
    const exact = decideLOD({ ...input, widthM, heightM });
    expect(exact.cellM).toBe(5);
    expect(exact.estCells).toBe(gridGeometryFor(widthM, heightM, 5).cells);
    expect(exact.estCells).toBeGreaterThan(legacy.estCells);
    const parity = lodEstimateParityNote({ ...input, widthM, heightM });
    expect(parity.estimateCells).toBe(parity.allocationCells);
    expect(parity.deltaCells).toBe(0);
    expect(lodEstimateParityNote(input).deltaCells).toBeGreaterThan(0);
  });
});

describe('cell weather profile parity', () => {
  test('cellDelta bounds elevation and pocket exactly like the standard path', () => {
    const grid = createGridRef('F-WF', 64, 64, 1);
    const swath = hailSwathForDay(SEED, 'F-WF', 5, 0);
    const at = (options: {
      readonly frostPocketOffsetC?: number;
      readonly relativeElevationM?: number;
    }) => cellDelta(grid, 0, 0, SEED, 5, 'morning', swath, 0, options);
    const pocketOnly = at({ frostPocketOffsetC: -2 });
    const elevated = at({ frostPocketOffsetC: -2, relativeElevationM: 300 });
    expect(elevated.tempDeltaC - pocketOnly.tempDeltaC).toBeCloseTo(1.5, 10);
    const low = at({ frostPocketOffsetC: -2, relativeElevationM: -300 });
    expect(low.tempDeltaC - pocketOnly.tempDeltaC).toBeCloseTo(-1.5, 10);

    const weather = dailyWeather(SEED, 5);
    const base = {
      seed: SEED,
      fieldId: 'F-WF',
      weather,
      day: 5,
      widthM: 64,
      lengthM: 64,
      cols: 8,
      rows: 8,
      col: 0,
      row: 0,
    };
    const standardPocket = standardCellWeatherFor({
      ...base,
      profile: { frostPocketOffsetC: -2 },
    });
    const standardElevated = standardCellWeatherFor({
      ...base,
      profile: { frostPocketOffsetC: -2, relativeElevationM: 300 },
    });
    const standardGap = standardElevated.tMinC - standardPocket.tMinC;
    const cellGap = elevated.tempDeltaC - pocketOnly.tempDeltaC;
    expect(Math.abs(standardGap - cellGap)).toBeLessThanOrEqual(0.1 + 1e-9);
  });

  test('precip factor blends stratiform and convective shares when wetness is known', () => {
    const day = 9;
    const storm = convectiveCellForDay(SEED, day);
    const location = { xM: storm.xM, yM: storm.yM };
    const grid = createGridRef('F-PF', 50, 50, 1);
    const swath = hailSwathForDay(SEED, 'F-PF', day, 0);
    const at = (isWetDay: boolean, convectiveCellIntensity: number) =>
      cellDelta(
        grid,
        0,
        0,
        SEED,
        day,
        'morning',
        swath,
        0,
        { isWetDay, convectiveCellIntensity, locationM: location },
        undefined,
        undefined,
        undefined,
        storm,
      );
    const dry = at(false, 1);
    const wetStratiform = at(true, 0);
    const wetConvective = at(true, 1);
    expect(wetStratiform.precipFactor).toBeCloseTo(dry.precipFactor, 10);
    expect(wetConvective.precipFactor).toBeGreaterThan(
      wetStratiform.precipFactor,
    );
    expect(wetConvective.precipFactor).toBe(1.75);
    expect(dry.precipFactor).toBeGreaterThanOrEqual(0.9);
    expect(dry.precipFactor).toBeLessThanOrEqual(1.1);
  });
});

describe('grid memory estimate', () => {
  test('counts the entry-local thermal arrays in both estimate and bytes', () => {
    const field = allocFieldGrid('F-MEM', 10, 10, 1, soils);
    const cells = field.grid.cells;
    expect(GRID_ESTIMATE_LAYERS).toBe(
      LAYER_NAMES.length + QUALITY_CHANNELS.length + 5,
    );
    expect(gridMemoryBytes(field)).toBe(cells * GRID_ESTIMATE_LAYERS * 4);
  });
});

describe('zone strips', () => {
  test('rejects zone acreage over the field beyond the shared tolerance', () => {
    const field = allocFieldGrid('F-ZA', 8, 8, 1, soils);
    expect(() =>
      zoneStripsForField(field, 1, [
        { id: 'Z-A', acres: 0.7 },
        { id: 'Z-B', acres: 0.7 },
      ]),
    ).toThrow(RangeError);
    const strips = zoneStripsForField(field, 1, [
      { id: 'Z-A', acres: 0.5 },
      { id: 'Z-B', acres: 0.5 },
    ]);
    expect(strips['Z-A']?.[0]?.rows).toBe(4);
    expect(strips['Z-B']?.[0]?.rows).toBe(4);
    expect(() =>
      zoneStripsForField(field, 1, [
        { id: 'Z-A', acres: 0.505 },
        { id: 'Z-B', acres: 0.5 },
      ]),
    ).not.toThrow();
  });
});

describe('roll-up invalidation follows writes', () => {
  test('a Night close bumps like any writing tick; a clean tick keeps it', () => {
    const state = realismState('F-RC');
    const world = createGridWorld();
    const cache = world.rollupCache;
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const profile = fieldWeatherProfileForField(field);
    const dryDay =
      Array.from({ length: 365 }, (_, index) => index + 1).find((day) => {
        const local = weatherForField({
          seed: SEED,
          ...(state.climate === undefined ? {} : { climate: state.climate }),
          yearIndex: 0,
          day,
          fieldId: 'F-RC',
          profile,
        });
        const clock = clockAt(day, 'morning');
        const worked = state.workOrders.some(
          (order) => order.lastProgressTick === clock.ticks,
        );
        return (
          local.precipMm === 0 &&
          !worked &&
          !isEventActive(state.events, 'hail', clock.ticks)
        );
      }) ?? 10;
    const morning = clockAt(dryDay, 'morning');
    const night = clockAt(dryDay, 'night');

    applyGridTickToState(state, SEED, morning, { world });
    expect(cache.version).toBe(1);
    // Night now runs the fourth kernel slice, so it writes like any phase.
    applyGridTickToState(state, SEED, night, { world });
    expect(cache.version).toBe(2);
    applyGridTickToState(state, SEED, morning, { world });
    expect(cache.version).toBe(2);
    const entry = gridEntryFor(SEED, 'F-RC', world);
    if (entry === undefined) throw new Error('grid never allocated');
    entry.dirty.markAll();
    applyGridTickToState(state, SEED, morning, { world });
    expect(cache.version).toBe(3);
  });
});

describe('live checksum coverage', () => {
  test('accumulators, weights and qDay all move the live checksum', () => {
    const world = createGridWorld();
    const entry = ensureFieldGrid({
      seed: SEED,
      fieldId: 'F-CK',
      widthM: 32,
      lengthM: 32,
      requestedCellM: 1,
      soils,
      world,
    });
    const initial = gridLiveChecksum(world);
    expect(gridLiveChecksum(world)).toBe(initial);
    entry.field.qDay[0] = 0.5;
    const afterQDay = gridLiveChecksum(world);
    expect(afterQDay).not.toBe(initial);
    entry.field.tickWeight[1] = 2;
    const afterWeight = gridLiveChecksum(world);
    expect(afterWeight).not.toBe(afterQDay);
    entry.field.runningDayQ.water[2] = 3;
    expect(gridLiveChecksum(world)).not.toBe(afterWeight);
  });
});

describe('roll-up cache key identity', () => {
  test('different strips or grids miss; identical input hits', () => {
    const field = allocFieldGrid('F-KEY', 8, 8, 1, soils);
    const cache = createRollupCache('key-test');
    const left = [{ startRow: 0, startCol: 0, rows: 8, cols: 4 }];
    const right = [{ startRow: 0, startCol: 4, rows: 8, cols: 4 }];
    field.layers.moistureMm.fill(2);
    const first = cachedZoneMean(cache, field, 'moistureMm', 'Z-01', left);
    expect(first).toBe(2);
    field.layers.moistureMm.fill(4);
    expect(cachedZoneMean(cache, field, 'moistureMm', 'Z-01', right)).toBe(4);
    // Same strips at the same version is still a memo hit (bump owns change).
    expect(cachedZoneMean(cache, field, 'moistureMm', 'Z-01', left)).toBe(2);
    // A different grid of the same field id must not share the entry.
    const other = allocFieldGrid('F-KEY', 16, 8, 1, soils);
    other.layers.moistureMm.fill(9);
    expect(cachedZoneMean(cache, other, 'moistureMm', 'Z-01', left)).toBe(9);
    // Same field id and geometry, different grid object (two worlds).
    const twin = allocFieldGrid('F-KEY', 8, 8, 1, soils);
    twin.layers.moistureMm.fill(11);
    expect(cachedZoneMean(cache, twin, 'moistureMm', 'Z-01', left)).toBe(11);
  });
});
