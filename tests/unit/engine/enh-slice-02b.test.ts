/**
 * Enhancement slice 02b - spatial engine fixes (round 2).
 *
 * Covers: world-scoped last-tick stats, nutrient raster pools advancing,
 * compaction/pH mirrored from field state, default-path GDD accumulation,
 * `closeDayCell` sensitivity validation, and `lastNightClosed` persistence.
 */
import { beforeEach, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  buildGridRefForField,
  buildStartingState,
} from '../../../src/farmbench/engine/scenario.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import {
  applyGridTickToState,
  createGridWorld,
  gridEntryFor,
  lastGridTickStats,
  resetGridTickStore,
  restoreFieldGrid,
  snapshotFieldGrid,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  closeDayCell,
  DEFAULT_SENSITIVITIES,
} from '../../../src/farmbench/engine/spatial/kernels.ts';
import { fieldMean } from '../../../src/farmbench/engine/spatial/layers.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-02b]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-slice-02b';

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

function baseState(fieldId: string, withCrop = true): FarmState {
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
        ...(withCrop ? { cropStand: cornStand() } : {}),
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

function stateWithCompaction(fieldId: string, compaction: number): FarmState {
  const state = baseState(fieldId);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return { ...state, fields: [{ ...field, compaction }] };
}

/** Deterministic day with the heaviest regional rain in the first year. */
function wettestDay(): number {
  let bestDay = 1;
  let bestPrecip = Number.NEGATIVE_INFINITY;
  for (let day = 1; day <= 365; day += 1) {
    const precip = dailyWeather(SEED, day).precipMm;
    if (precip > bestPrecip) {
      bestPrecip = precip;
      bestDay = day;
    }
  }
  return bestDay;
}

/** Deterministic warmest day (positive GDD for a base-10 crop). */
function warmestDay(): number {
  let bestDay = 150;
  let bestTemp = Number.NEGATIVE_INFINITY;
  for (let day = 1; day <= 365; day += 1) {
    const weather = dailyWeather(SEED, day);
    const mean = (weather.tMinC + weather.tMaxC) / 2;
    if (mean > bestTemp) {
      bestTemp = mean;
      bestDay = day;
    }
  }
  return bestDay;
}

function entryOrThrow(
  world: ReturnType<typeof createGridWorld>,
  fieldId: string,
) {
  const entry = gridEntryFor(SEED, fieldId, world);
  if (entry === undefined) {
    throw new Error(`grid never allocated for ${fieldId}`);
  }
  return entry;
}

beforeEach(() => {
  resetGridTickStore();
});

describe('world-scoped tick stats', () => {
  test('two interleaved worlds keep their own last stats', () => {
    const stateA = baseState('F-STAT-A');
    const stateB = baseState('F-STAT-B');
    const worldA = createGridWorld();
    const worldB = createGridWorld();
    applyGridTickToState(stateA, SEED, clockAt(1, 'morning'), {
      world: worldA,
    });
    applyGridTickToState(stateB, SEED, clockAt(1, 'morning'), {
      world: worldB,
    });
    expect(lastGridTickStats(worldA).map((stat) => stat.fieldId)).toEqual([
      'F-STAT-A',
    ]);
    expect(lastGridTickStats(worldB).map((stat) => stat.fieldId)).toEqual([
      'F-STAT-B',
    ]);
    // A later tick in B must not overwrite what A reports.
    applyGridTickToState(stateB, SEED, clockAt(2, 'morning'), {
      world: worldB,
    });
    expect(lastGridTickStats(worldA)[0]?.fieldId).toBe('F-STAT-A');
    // The no-argument form stays the legacy process-global view.
    expect(lastGridTickStats()[0]?.fieldId).toBe('F-STAT-B');
    // Resetting one world clears only that world's stats.
    resetGridTickStore(worldA);
    expect(lastGridTickStats(worldA)).toEqual([]);
    expect(lastGridTickStats(worldB)[0]?.fieldId).toBe('F-STAT-B');
  });
});

describe('nutrient raster pools', () => {
  test('a cropped tick depletes N/P/K while a fallow tick leaves them unchanged', () => {
    const cropped = baseState('F-NUT');
    const world = createGridWorld();
    applyGridTickToState(cropped, SEED, clockAt(1, 'morning'), { world });
    const entry = entryOrThrow(world, 'F-NUT');
    entry.dirty.markAll();
    const before = {
      nitrogen: fieldMean(entry.field, 'nitrogenKgHa'),
      phosphorus: fieldMean(entry.field, 'phosphorusKgHa'),
      potassium: fieldMean(entry.field, 'potassiumKgHa'),
    };
    applyGridTickToState(cropped, SEED, clockAt(2, 'morning'), { world });
    expect(fieldMean(entry.field, 'nitrogenKgHa')).toBeLessThan(
      before.nitrogen,
    );
    expect(fieldMean(entry.field, 'phosphorusKgHa')).toBeLessThan(
      before.phosphorus,
    );
    expect(fieldMean(entry.field, 'potassiumKgHa')).toBeLessThan(
      before.potassium,
    );

    const fallow = baseState('F-FALLOW', false);
    const fallowWorld = createGridWorld();
    applyGridTickToState(fallow, SEED, clockAt(1, 'morning'), {
      world: fallowWorld,
    });
    const fallowEntry = entryOrThrow(fallowWorld, 'F-FALLOW');
    fallowEntry.dirty.markAll();
    const fallowNitrogen = fieldMean(fallowEntry.field, 'nitrogenKgHa');
    applyGridTickToState(fallow, SEED, clockAt(2, 'morning'), {
      world: fallowWorld,
    });
    expect(fieldMean(fallowEntry.field, 'nitrogenKgHa')).toBeCloseTo(
      fallowNitrogen,
      10,
    );
  });
});

describe('compaction and pH mirror field state', () => {
  test('a compacted field infiltrates less on the wettest day', () => {
    const day = wettestDay();
    const loose = stateWithCompaction('F-COMP', 0);
    const compacted = stateWithCompaction('F-COMP', 1);
    const looseWorld = createGridWorld();
    const compactedWorld = createGridWorld();
    applyGridTickToState(loose, SEED, clockAt(day, 'morning'), {
      world: looseWorld,
    });
    applyGridTickToState(compacted, SEED, clockAt(day, 'morning'), {
      world: compactedWorld,
    });
    const looseEntry = entryOrThrow(looseWorld, 'F-COMP');
    const compactedEntry = entryOrThrow(compactedWorld, 'F-COMP');
    expect(looseEntry.field.layers.compaction01[0]).toBe(0);
    expect(compactedEntry.field.layers.compaction01[0]).toBe(1);
    expect(fieldMean(compactedEntry.field, 'moistureMm')).toBeLessThan(
      fieldMean(looseEntry.field, 'moistureMm'),
    );
  });
});

describe('thermal accumulation on the default path', () => {
  test('GDD advances the thermal layer for a crop and stays put when fallow', () => {
    const day = warmestDay();
    const cropped = baseState('F-GDD');
    const world = createGridWorld();
    applyGridTickToState(cropped, SEED, clockAt(day, 'morning'), { world });
    expect(
      fieldMean(entryOrThrow(world, 'F-GDD').field, 'gddAccum'),
    ).toBeGreaterThan(0);

    const fallow = baseState('F-GDD-FALLOW', false);
    const fallowWorld = createGridWorld();
    applyGridTickToState(fallow, SEED, clockAt(day, 'morning'), {
      world: fallowWorld,
    });
    expect(
      fieldMean(entryOrThrow(fallowWorld, 'F-GDD-FALLOW').field, 'gddAccum'),
    ).toBe(0);
  });
});

describe('quality close sensitivities', () => {
  const running = {
    water: 0.9,
    nutrient: 0.8,
    thermal: 0.7,
    thermalUnweighted: 0.7,
    pest: 1,
    physical: 1,
    management: 1,
  };
  const weight = { plain: 1, thermal: 1, thermalCount: 1 };

  test('rejects a sensitivity map that does not sum to 1', () => {
    expect(() => closeDayCell(running, weight, { water: 0.5 })).toThrow(
      RangeError,
    );
    expect(() =>
      closeDayCell(running, weight, {
        ...DEFAULT_SENSITIVITIES,
        water: 0.5,
      }),
    ).toThrow(RangeError);
  });

  test('the canonical map still closes to a bounded product', () => {
    const qDay = closeDayCell(running, weight, DEFAULT_SENSITIVITIES);
    expect(qDay).toBeGreaterThan(0);
    expect(qDay).toBeLessThanOrEqual(1);
  });
});

describe('last Night close survives a snapshot round trip', () => {
  test('restore reads the persisted close marker', () => {
    const state = baseState('F-NIGHT');
    const world = createGridWorld();
    applyGridTickToState(state, SEED, clockAt(1, 'night'), { world });
    const snapshot = snapshotFieldGrid(SEED, 'F-NIGHT', world);
    expect(snapshot.lastNightClosed).toEqual({ yearIndex: 0, day: 1 });
    const restored = restoreFieldGrid(snapshot, SEED, createGridWorld());
    expect(restored.lastNightClosed).toEqual({ yearIndex: 0, day: 1 });
  });

  test('an older record without the marker restores as null', () => {
    const state = baseState('F-NIGHT-OLD');
    const world = createGridWorld();
    applyGridTickToState(state, SEED, clockAt(1, 'night'), { world });
    const snapshot = snapshotFieldGrid(SEED, 'F-NIGHT-OLD', world);
    const legacy = { ...snapshot, lastNightClosed: undefined };
    const restored = restoreFieldGrid(legacy, SEED, createGridWorld());
    expect(restored.lastNightClosed).toBeNull();
  });
});
