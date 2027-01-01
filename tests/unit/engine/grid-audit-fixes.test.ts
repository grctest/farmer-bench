/**
 * Spatial audit fixes (GRID-01..GRID-08): four-phase annual conservation,
 * union of dirty sources, fallow accumulator resets, stride-aligned shard
 * parity, world-scoped zone deltas, water-kernel oracle parity, delta-codec
 * hardening and LOD warnings.
 */
import { beforeEach, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  buildGridRefForField,
  buildStartingState,
} from '../../../src/farmbench/engine/scenario.ts';
import {
  createSoil,
  drainageRateMmPerHour,
  infiltrationCapacity,
  updateSoilWithFlux,
} from '../../../src/farmbench/engine/soil.ts';
import {
  applyGridTickToState,
  clearPendingZoneCommitDeltas,
  createGridWorld,
  decodeFieldDelta,
  encodeFieldDelta,
  ensureFieldGrid,
  gridEntryFor,
  gridMoistureMean,
  queueZoneCommitDelta,
  resetGridTickStore,
  shardParityNoticeForEntry,
  snapshotFieldGrid,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  type GridSnapshot,
  gridSnapshotChecksumV2,
  restoreGrid,
} from '../../../src/farmbench/engine/spatial/io.ts';
import {
  closeDayCell,
  DEFAULT_SENSITIVITIES,
  waterCellTick,
} from '../../../src/farmbench/engine/spatial/kernels.ts';
import { QUALITY_CHANNELS } from '../../../src/farmbench/engine/spatial/layers.ts';
import { decideLOD } from '../../../src/farmbench/engine/spatial/parallel/lod.ts';
import {
  nightCloseShardedInline,
  nightCloseSync,
} from '../../../src/farmbench/engine/spatial/parallel/pool.ts';
import {
  computeDirtyChunks,
  decodeDelta,
  encodeDelta,
} from '../../../src/farmbench/engine/spatial/parallel/snapshot-delta.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  fieldWeatherProfileForField,
  weatherForField,
} from '../../../src/farmbench/engine/weather.ts';

const catalog = await loadCatalogBundle();
const SEED = 'grid-audit-fixes-1';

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
    readonly zones?: readonly { readonly id: string; readonly acres: number }[];
    readonly withCrop?: boolean;
  } = {},
): FarmState {
  const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
  const widthM = options.widthM ?? 32;
  const lengthM = options.lengthM ?? 32;
  const zones = options.zones ?? [{ id: 'Z-01', acres: 1 }];
  return {
    ...base,
    fields: [
      {
        id: fieldId,
        parcelId: base.fields[0]?.parcelId ?? 'P-001',
        acres: 1,
        widthM,
        lengthM,
        soilClass: 'B',
        trafficable: true,
        gddAccrued: 0,
        soil: createSoil('loam'),
        ...(options.withCrop === false ? {} : { cropStand: cornStand() }),
        zones: zones.map((zone) => ({ ...zone, yieldPotentialPct: 100 })),
        gridRef: buildGridRefForField({ fieldId, widthM, lengthM }),
      },
    ],
  };
}

function meanOf(values: Float32Array): number {
  let sum = 0;
  for (const value of values) sum += value;
  return values.length === 0 ? 0 : sum / values.length;
}

/** First dry, unhailed, unworked day so dirty marking comes only from the test. */
function dryDay(state: FarmState, fieldId: string): number {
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
    if (
      local.precipMm === 0 &&
      !state.workOrders.some(
        (order) => order.lastProgressTick === clockAt(day, 'morning').ticks,
      )
    ) {
      return day;
    }
  }
  throw new Error('no dry day in the year');
}

beforeEach(() => {
  resetGridTickStore();
});

// @lat: [[unit-engine#Engine unit tests#grid audit fixes]]
describe('GRID-01 four-phase annual conservation', () => {
  test('kernel water and ET over a year equal the scalar oracle', () => {
    const soil = createSoil('loam');
    let scalar = soil;
    let kernelWater = soil.waterMm;
    let scalarEt = 0;
    let kernelEt = 0;
    for (let day = 1; day <= 365; day += 1) {
      for (let phase = 0; phase < 4; phase += 1) {
        const precipMm = ((day * 7 + phase * 3) % 13) * 0.4;
        const et0Mm = 0.8 + ((day + phase) % 5) * 0.3;
        const result = updateSoilWithFlux(scalar, {
          precipMm,
          et0Mm,
          airTempC: 18,
        });
        scalar = result.soil;
        scalarEt += result.waterFlux.evapotranspirationMm;
        const kernel = waterCellTick({
          waterMm: kernelWater,
          precipMm,
          et0Mm,
          fieldCapacityMm: soil.fieldCapacityMm,
          wiltingPointMm: soil.wiltingPointMm,
          tile01: 0,
          compaction01: 0,
        });
        kernelWater = kernel.waterMm;
        kernelEt += kernel.evapotranspirationMm;
      }
    }
    expect(kernelWater).toBeCloseTo(scalar.waterMm, 9);
    expect(kernelEt).toBeCloseTo(scalarEt, 9);
  });

  test('grid water and ET over a year match the scalar path', () => {
    const fieldId = 'F-YEAR';
    const widthM = 16;
    const lengthM = 16;
    const state = realismState(fieldId, { widthM, lengthM });
    const soil = createSoil('loam');
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const entry = ensureFieldGrid({
      seed: SEED,
      fieldId,
      widthM,
      lengthM,
      requestedCellM: 1,
      soils: {
        nitrogenKgHa: field.soil.nitrogenKgHa,
        phosphorusKgHa: field.soil.phosphorusKgHa,
        potassiumKgHa: field.soil.potassiumKgHa,
        ph: field.soil.ph,
        organicMatterPct: field.soil.organicMatterPct,
        moistureMm: soil.waterMm,
        fieldCapacityMm: soil.fieldCapacityMm,
        wiltingPointMm: soil.wiltingPointMm,
      },
    });
    entry.field.layers.moistureMm.fill(soil.waterMm);
    let current = state;
    const profile = fieldWeatherProfileForField(field);
    let scalar = createSoil('loam');
    let scalarEt = 0;
    let gridEt = 0;
    let gridGdd = 0;
    let expectedGdd = 0;
    const phases = ['morning', 'afternoon', 'evening', 'night'] as const;
    for (let day = 1; day <= 365; day += 1) {
      const local = weatherForField({
        seed: SEED,
        ...(state.climate === undefined ? {} : { climate: state.climate }),
        yearIndex: 0,
        day,
        fieldId,
        profile,
      });
      for (let phase = 0; phase < 4; phase += 1) {
        entry.dirty.markAll();
        current = applyGridTickToState(
          current,
          SEED,
          clockAt(day, phases[phase] as SimClock['phase']),
        );
      }
      const receipt = entry.lastDayClose;
      if (receipt === null) throw new Error('no Night receipt');
      // Feed the scalar the same field-mean precipitation the grid applied.
      const dayPrecipMm = receipt.precipMm / entry.field.grid.cells;
      for (let phase = 0; phase < 4; phase += 1) {
        const result = updateSoilWithFlux(scalar, {
          precipMm: dayPrecipMm / 4,
          et0Mm: local.et0Mm / 4,
          airTempC: (local.tMinC + local.tMaxC) / 2,
        });
        scalar = result.soil;
        scalarEt += result.waterFlux.evapotranspirationMm;
      }
      gridEt += receipt.etMm;
      gridGdd += receipt.gddWeight;
      expectedGdd +=
        entry.field.grid.cells *
        Math.max(0, (local.tMinC + local.tMaxC) / 2 - 10);
    }
    expect(
      Math.abs(gridMoistureMean(SEED, fieldId) - scalar.waterMm),
    ).toBeLessThan(1);
    expect(Math.abs(gridEt / entry.field.grid.cells - scalarEt)).toBeLessThan(
      1,
    );
    // Four slices per day: the annual thermal weight matches the scalar
    // budget (three slices would land near 0.75).
    expect(gridGdd / expectedGdd).toBeGreaterThan(0.98);
    expect(gridGdd / expectedGdd).toBeLessThan(1.02);
  }, 120_000);
});

describe('GRID-02 union of dirty sources', () => {
  test('a coverage order no longer discards other dirty chunks', () => {
    const fieldId = 'F-UNION';
    const state = realismState(fieldId, { widthM: 128, lengthM: 64 });
    const day = dryDay(state, fieldId);
    const clock = clockAt(day, 'morning');
    applyGridTickToState(state, SEED, clock);
    const entry = gridEntryFor(SEED, fieldId);
    if (entry === undefined) throw new Error('grid never allocated');
    expect(entry.field.grid.chunks).toBe(2);
    entry.dirty.clearAll();
    entry.dirty.mark(1);
    const worked: FarmState = {
      ...state,
      workOrders: [
        {
          fieldId,
          lastProgressTick: clock.ticks,
          coverage: { dirtyChunks: [0] },
        } as unknown as FarmState['workOrders'][number],
      ],
    };
    applyGridTickToState(worked, SEED, clock);
    expect(entry.dirty.dirtyList()).toEqual([0, 1]);
  });

  test('a zero-weight close is neutral, not quality zero', () => {
    expect(closeDayCell({}, {}, DEFAULT_SENSITIVITIES)).toBe(1);
    expect(
      closeDayCell(
        {
          water: 0,
          nutrient: 0,
          thermal: 0,
          pest: 0,
          physical: 0,
          management: 0,
        },
        { plain: 0, thermal: 0, thermalCount: 0 },
        DEFAULT_SENSITIVITIES,
      ),
    ).toBe(1);
  });
});

describe('GRID-03 fallow Night resets', () => {
  test('clearing without a close zeroes accumulators and drops cached quality', () => {
    const fieldId = 'F-FALLOW';
    const state = realismState(fieldId);
    applyGridTickToState(state, SEED, clockAt(1, 'morning'));
    const entry = gridEntryFor(SEED, fieldId);
    if (entry === undefined) throw new Error('grid never allocated');
    expect(entry.field.tickWeight.some((value) => value > 0)).toBe(true);
    const fallow: FarmState = {
      ...state,
      fields: state.fields.map((field) => {
        const { cropStand: _stand, ...bare } = field;
        return {
          ...bare,
          zones: (field.zones ?? []).map((zone) => {
            const { cropStand: _zoneStand, ...bareZone } = zone;
            return bareZone;
          }),
        };
      }),
    };
    const after = applyGridTickToState(fallow, SEED, clockAt(1, 'night'));
    expect(entry.field.tickWeight.every((value) => value === 0)).toBe(true);
    expect(entry.field.tickWeightThermal.every((value) => value === 0)).toBe(
      true,
    );
    expect(entry.thermalUnweighted.every((value) => value === 0)).toBe(true);
    expect(entry.thermalCount.every((value) => value === 0)).toBe(true);
    for (const channel of QUALITY_CHANNELS) {
      expect(
        entry.field.runningDayQ[channel].every((value) => value === 0),
      ).toBe(true);
    }
    expect(after.gridQuality?.fields[fieldId]).toBeUndefined();
  });
});

describe('GRID-04 stride-aligned shard parity', () => {
  const layers = 3;
  const cells = 1000;
  const raster = Float32Array.from(
    { length: cells * layers },
    (_, index) => Math.sin(index * 0.37) * 100,
  );
  const input = {
    rasters: [raster],
    layers,
    herd: new Float64Array(0),
    cellsPerField: cells,
  };

  test('non-aligned shard counts match the reference close', () => {
    const reference = nightCloseSync(input).value;
    for (const shardCount of [1, 2, 3, 7, 11]) {
      const sharded = nightCloseShardedInline({ ...input, shardCount }).value;
      expect(sharded).toBeCloseTo(reference, 6);
      expect(Number(sharded.toFixed(6))).toBe(Number(reference.toFixed(6)));
    }
  });

  test('the live parity notice reports canonical identity', () => {
    const entry = ensureFieldGrid({
      seed: SEED,
      fieldId: 'F-PARITY',
      widthM: 63,
      lengthM: 63,
      requestedCellM: 1,
      soils: {
        nitrogenKgHa: 52.5,
        phosphorusKgHa: 18,
        potassiumKgHa: 130,
        ph: 6.5,
        organicMatterPct: 3,
        moistureMm: 140,
        fieldCapacityMm: 200,
        wiltingPointMm: 80,
      },
    });
    const notice = shardParityNoticeForEntry(
      entry,
      'F-PARITY',
      clockAt(1, 'morning'),
    );
    expect(notice.metadata?.['checksumIdentical']).toBe(true);
  });

  test('grid partials merge in raster order, not lexicographic field id', () => {
    const second = raster.map((value) => value * 0.5);
    const ordered = {
      ...input,
      rasters: [raster, second],
      fieldIds: ['F-9', 'F-1'],
    };
    const reference = nightCloseSync(ordered).value;
    const sharded = nightCloseShardedInline({
      ...ordered,
      shardCount: 3,
    }).value;
    expect(Number(sharded.toFixed(6))).toBe(Number(reference.toFixed(6)));
  });
});

describe('GRID-05 world-scoped zone deltas', () => {
  test('a delta queued for one world never reaches another', () => {
    const fieldId = 'F-WORLD';
    const state = realismState(fieldId, { widthM: 128, lengthM: 64 });
    const worldA = createGridWorld();
    const worldB = createGridWorld();
    queueZoneCommitDelta(
      { fieldId, zoneId: 'Z-01', nitrogenKgHa: 500 },
      worldA,
    );
    const clock = clockAt(dryDay(state, fieldId), 'morning');
    applyGridTickToState(state, SEED, clock, { world: worldB });
    const entryB = gridEntryFor(SEED, fieldId, worldB);
    if (entryB === undefined) throw new Error('world B never allocated');
    const untouched = meanOf(entryB.field.layers.nitrogenKgHa);
    applyGridTickToState(state, SEED, clock, { world: worldA });
    const entryA = gridEntryFor(SEED, fieldId, worldA);
    if (entryA === undefined) throw new Error('world A never allocated');
    expect(meanOf(entryA.field.layers.nitrogenKgHa)).toBeGreaterThan(
      untouched + 100,
    );
  });

  test('clearing pending deltas keeps that world untouched', () => {
    const fieldId = 'F-CLEAR';
    const state = realismState(fieldId, { widthM: 128, lengthM: 64 });
    const controlWorld = createGridWorld();
    const clearedWorld = createGridWorld();
    queueZoneCommitDelta(
      { fieldId, zoneId: 'Z-01', nitrogenKgHa: 500 },
      clearedWorld,
    );
    clearPendingZoneCommitDeltas(clearedWorld);
    const clock = clockAt(dryDay(state, fieldId), 'morning');
    applyGridTickToState(state, SEED, clock, { world: controlWorld });
    applyGridTickToState(state, SEED, clock, { world: clearedWorld });
    const control = gridEntryFor(SEED, fieldId, controlWorld);
    const cleared = gridEntryFor(SEED, fieldId, clearedWorld);
    if (control === undefined || cleared === undefined) {
      throw new Error('grid never allocated');
    }
    expect(meanOf(cleared.field.layers.nitrogenKgHa)).toBeCloseTo(
      meanOf(control.field.layers.nitrogenKgHa),
      6,
    );
  });

  test('Night-applied deltas are re-marked dirty for the next day', () => {
    const fieldId = 'F-NIGHT-DELTA';
    const state = realismState(fieldId, {
      widthM: 128,
      lengthM: 64,
      zones: [
        { id: 'Z-01', acres: 0.5 },
        { id: 'Z-02', acres: 0.5 },
      ],
    });
    const world = createGridWorld();
    queueZoneCommitDelta({ fieldId, zoneId: 'Z-01', nitrogenKgHa: 200 }, world);
    applyGridTickToState(state, SEED, clockAt(1, 'night'), { world });
    const entry = gridEntryFor(SEED, fieldId, world);
    if (entry === undefined) throw new Error('grid never allocated');
    // Both chunks were cleared by the close and re-marked from the delta.
    expect(entry.dirty.dirtyList()).toEqual([0, 1]);
    const cols = entry.field.grid.cols;
    let worked = 0;
    let untouched = 0;
    for (let row = 0; row < 32; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        worked += entry.field.layers.nitrogenKgHa[row * cols + col] ?? 0;
      }
    }
    for (let row = 32; row < 64; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        untouched += entry.field.layers.nitrogenKgHa[row * cols + col] ?? 0;
      }
    }
    expect(worked).toBeGreaterThan(untouched + 100 * 32 * cols);
  });
});

describe('GRID-06 water kernel oracle parity', () => {
  test('high-tile cell with hours, retention and tile capacity matches the oracle', () => {
    const soil = createSoil('loam');
    const wet = {
      ...soil,
      waterMm: soil.fieldCapacityMm - 5,
    };
    const hours = 12;
    const capacity =
      infiltrationCapacity(soil.texture, soil.organicMatterPct) * hours;
    const drainageRate = drainageRateMmPerHour(soil.texture);
    const update = {
      precipMm: 30,
      et0Mm: 6,
      airTempC: 20,
      hours,
      drainageRetentionFactor: 0.4,
      drainageRateMmPerHour: drainageRate,
      tileDrainageMm: 25,
    };
    const oracle = updateSoilWithFlux(wet, update);
    const kernel = waterCellTick({
      waterMm: wet.waterMm,
      precipMm: update.precipMm,
      et0Mm: update.et0Mm,
      fieldCapacityMm: wet.fieldCapacityMm,
      wiltingPointMm: wet.wiltingPointMm,
      tile01: 1,
      compaction01: 0,
      hours,
      drainageRetentionFactor: update.drainageRetentionFactor,
      drainageRateMmPerHour: drainageRate,
      infiltrationCapacityMm: capacity,
      tileDrainageMm: update.tileDrainageMm,
    });
    expect(kernel.infiltrationMm).toBeCloseTo(
      oracle.waterFlux.infiltrationMm,
      6,
    );
    expect(kernel.drainageMm).toBeCloseTo(oracle.waterFlux.drainageMm, 6);
    expect(kernel.evapotranspirationMm).toBeCloseTo(
      oracle.waterFlux.evapotranspirationMm,
      6,
    );
    expect(kernel.waterMm).toBeCloseTo(oracle.soil.waterMm, 6);
  });

  test('tile drainage stops at the oracle tile floor', () => {
    const soil = createSoil('loam');
    const tileFloorMm =
      soil.wiltingPointMm + 0.6 * (soil.fieldCapacityMm - soil.wiltingPointMm);
    const kernel = waterCellTick({
      waterMm: soil.fieldCapacityMm,
      precipMm: 100,
      et0Mm: 0,
      fieldCapacityMm: soil.fieldCapacityMm,
      wiltingPointMm: soil.wiltingPointMm,
      tile01: 1,
      compaction01: 0,
    });
    expect(kernel.waterMm).toBeCloseTo(tileFloorMm, 6);
    expect(kernel.waterMm).toBeGreaterThanOrEqual(soil.wiltingPointMm);
  });
});

describe('GRID-07 delta codec hardening', () => {
  const base = new Float32Array(128).fill(0.25);
  const curr = base.slice();
  curr[5] = 0.75;
  curr[70] = 0.5;
  const dirty = computeDirtyChunks(base, curr, 32);

  test('round trip still holds and checksumV2 covers the geometry', () => {
    const delta = encodeDelta(curr, dirty, 32);
    expect(delta.dirtyChunks).toEqual([0, 2]);
    expect(delta.checksumV2).toBeDefined();
    expect(decodeDelta(base, delta)).toEqual(curr);
    expect(() =>
      decodeDelta(base, { ...delta, dirtyChunks: [2, 0] }),
    ).toThrow();
    expect(() =>
      decodeDelta(base, { ...delta, checksumV2: 'deadbeef' }),
    ).toThrow(/checksumV2/);
    expect(() => decodeDelta(base, { ...delta, payloadB64: 'AAAA' })).toThrow();
  });

  test('restore requires checksumV2 and validates every array length', () => {
    const state = realismState('F-SNAP');
    applyGridTickToState(state, SEED, clockAt(1, 'morning'));
    const snapshot = snapshotFieldGrid(SEED, 'F-SNAP');
    const legacy = { ...snapshot, checksumV2: undefined };
    expect(() => restoreGrid(legacy as unknown as GridSnapshot)).toThrow(
      /checksumV2/,
    );
    const misSized = { ...snapshot, qDay: snapshot.qDay.slice(1) };
    const resigned = {
      ...misSized,
      checksumV2: gridSnapshotChecksumV2(misSized as GridSnapshot),
    };
    expect(() => restoreGrid(resigned as GridSnapshot)).toThrow(/qDay/);
  });

  test('field delta decode rejects unsorted chunk ids', () => {
    const fieldId = 'F-DELTA';
    const state = realismState(fieldId, { widthM: 128, lengthM: 64 });
    applyGridTickToState(state, SEED, clockAt(1, 'morning'));
    const entry = gridEntryFor(SEED, fieldId);
    if (entry === undefined) throw new Error('grid never allocated');
    entry.dirty.clearAll();
    entry.dirty.mark(0);
    entry.dirty.mark(1);
    const record = encodeFieldDelta(SEED, fieldId);
    expect(record.gridChunks.length).toBe(2);
    const reversed = {
      ...record,
      gridChunks: [...record.gridChunks].reverse(),
      chunkLens: [...record.chunkLens].reverse(),
    };
    expect(() =>
      decodeFieldDelta(
        new Float32Array(entry.field.grid.cells),
        entry.field.grid,
        reversed,
      ),
    ).toThrow(/sorted/);
  });
});

describe('GRID-08 LOD warnings and entry reuse', () => {
  test('an over-cap 10m decision still warns', () => {
    const decision = decideLOD({
      base1mCells: 100_000,
      layers: 30,
      requestedCellM: 10,
      maxGridMB: 0.001,
    });
    expect(decision.cellM).toBe(10);
    expect(decision.degraded).toBe(false);
    expect(decision.warning).not.toBeNull();
    expect(decision.warning).toContain('LOD guard');
  });

  test('an accepted 10m entry is reused instead of reallocated', () => {
    const input = {
      seed: SEED,
      fieldId: 'F-REUSE',
      widthM: 64,
      lengthM: 64,
      requestedCellM: 1 as const,
      soils: {
        nitrogenKgHa: 52.5,
        phosphorusKgHa: 18,
        potassiumKgHa: 130,
        ph: 6.5,
        organicMatterPct: 3,
        moistureMm: 140,
        fieldCapacityMm: 200,
        wiltingPointMm: 80,
      },
      maxGridMB: 0.001,
    };
    const first = ensureFieldGrid(input);
    expect(first.cellM).toBe(10);
    expect(first.lodWarning).not.toBeNull();
    expect(ensureFieldGrid(input)).toBe(first);
  });
});
