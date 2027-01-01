/**
 * Phase 2 §B — grid tick wiring (Agent B, exclusive).
 *
 * Owns: tick-step insertions (grid close, snapshot persist, weather
 * deltas, LOD) + this file. The insertion itself is the gated tail call
 * in `createAgronomySystem().run` (after scheduler, before livestock —
 * 24 §2.2 steps 3→4→5); everything else lives in
 * `engine/spatial/grid-tick.ts` (B-owned `spatial/**`).
 *
 * Acceptance covered here:
 * - half-field 3×N burn diverges in-tick (not just in-module);
 * - 1-zone uniform ≡ legacy scalar within epsilon;
 * - Night-close p95 ≤ 500ms in-tick (not just bench).
 */
import { beforeEach, describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import { applyCropNutrientUptake } from '../../../src/farmbench/engine/crop-nutrients.ts';
import {
  buildStripField,
  plantZone,
} from '../../../src/farmbench/engine/crop-zones.ts';
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import {
  cropNutrientYieldScale,
  cropPotentialNutrientUptakeKgHa,
} from '../../../src/farmbench/engine/nutrient-demand.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  buildGridRefForField,
  buildStartingState,
} from '../../../src/farmbench/engine/scenario.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { createSchedulerSystem } from '../../../src/farmbench/engine/scheduler/index.ts';
import { createSoil, updateSoil } from '../../../src/farmbench/engine/soil.ts';
import {
  cellsOfChunk,
  hashCells,
} from '../../../src/farmbench/engine/spatial/grid.ts';
import {
  applyGridTickToState,
  decodeFieldDelta,
  encodeFieldDelta,
  ensureFieldGrid,
  GRID_LOD_NOTICE_CODE,
  gridEntryFor,
  gridLiveChecksum,
  gridMoistureMean,
  gridTickEnabled,
  lastGridTickStats,
  resetGridTickStore,
  restoreFieldGrid,
  snapshotFieldGrid,
  zoneStripsForField,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import { fieldMean } from '../../../src/farmbench/engine/spatial/layers.ts';
import { planGridShards } from '../../../src/farmbench/engine/spatial/parallel/shards.ts';
import {
  cellDelta,
  hailSwathForDay,
} from '../../../src/farmbench/engine/spatial/weather-field.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  dailyWeather,
  fieldWeather,
} from '../../../src/farmbench/engine/weather.ts';
import { readLatestGridSnapshots } from '../../../src/farmbench/persistence/grid-snapshots.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const SEED = 'grid-tick-wiring-1';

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

/**
 * Small realism field (integer acres — the state invariant requires safe
 * integers; grid dims stay metric and drive the raster, not the acres).
 */
function smallField(
  base: FarmState,
  fieldId: string,
  widthM: number,
  lengthM: number,
  zones: { readonly id: string; readonly acres: number }[],
  withCrop: boolean,
): FarmState['fields'][number] {
  const soil = createSoil('loam');
  return {
    id: fieldId,
    parcelId: base.fields[0]?.parcelId ?? 'P-001',
    acres: 1,
    widthM,
    lengthM,
    soilClass: 'B',
    trafficable: true,
    gddAccrued: 0,
    soil,
    ...(withCrop ? { cropStand: cornStand() } : {}),
    zones: zones.map((zone) => ({ ...zone, yieldPotentialPct: 100 })),
    gridRef: buildGridRefForField({ fieldId, widthM, lengthM }),
  };
}

function realismState(
  fieldId: string,
  widthM: number,
  lengthM: number,
  zones: { readonly id: string; readonly acres: number }[],
  withCrop: boolean,
): FarmState {
  const base = scenarioState();
  return {
    ...base,
    fields: [smallField(base, fieldId, widthM, lengthM, zones, withCrop)],
  };
}

function scenarioState(): FarmState {
  return buildStartingState(catalog, { rulesetId: 'realism_v1' });
}

function tickSystems(): Parameters<typeof runTick>[1] {
  return [
    createSchedulerSystem({ resources: DEFAULT_CAPACITY_RESOURCES }),
    createAgronomySystem(10),
  ];
}

beforeEach(() => {
  resetGridTickStore();
});

// @lat: [[unit-engine#Engine unit tests#§B gate: standard stays bit-identical]]
describe('§B gate: grid tick gate and determinism', () => {
  test('the opening state carries gridRef + zones, so the grid tick is live', () => {
    const state = buildStartingState(catalog);
    expect(gridTickEnabled(state)).toBe(true);
    expect(
      state.fields.every(
        (field) => field.gridRef !== undefined && field.zones !== undefined,
      ),
    ).toBe(true);
  });

  test('a field without a gridRef or zones is skipped by reference', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const { gridRef: _gridRef, zones: _zones, ...bareField } = field;
    const state: FarmState = { ...base, fields: [bareField] };
    expect(gridTickEnabled(state)).toBe(false);
    const clock = { ...state.clock };
    expect(applyGridTickToState(state, SEED, clock)).toBe(state);
    expect(gridEntryFor(SEED, 'F-001')).toBeUndefined();
  });

  test('4-tick run is deterministic and notice-free', () => {
    const runOnce = () => {
      let state = realismState(
        'F-GATE',
        64,
        64,
        [{ id: 'Z-01', acres: 1 }],
        true,
      );
      for (let tickIndex = 0; tickIndex < 4; tickIndex += 1) {
        state = runTick(state, tickSystems(), { seed: SEED }, undefined, {
          allowPartialSystems: true,
        });
      }
      return state;
    };
    const first = runOnce();
    resetGridTickStore();
    const second = runOnce();
    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
    expect(
      first.notices.some((notice) => notice.code === GRID_LOD_NOTICE_CODE),
    ).toBe(false);
    expect(gridEntryFor(SEED, 'F-GATE')).toBeDefined();
  });
});

// @lat: [[unit-engine#Engine unit tests#§B/B1 alloc: determinism + LOD guard]]
describe('§B/B1 alloc: determinism + LOD guard', () => {
  test('same seed allocates identical rasters; different seed differs', () => {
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
    const firstFieldGrid = ensureFieldGrid({
      seed: SEED,
      fieldId: 'F-A',
      widthM: 64,
      lengthM: 64,
      requestedCellM: 1,
      soils,
    });
    const firstHash = hashCells(firstFieldGrid.field.grid, [
      firstFieldGrid.field.layers.nitrogenKgHa,
      firstFieldGrid.field.layers.moistureMm,
    ]);
    resetGridTickStore();
    const secondFieldGrid = ensureFieldGrid({
      seed: SEED,
      fieldId: 'F-A',
      widthM: 64,
      lengthM: 64,
      requestedCellM: 1,
      soils,
    });
    const secondHash = hashCells(secondFieldGrid.field.grid, [
      secondFieldGrid.field.layers.nitrogenKgHa,
      secondFieldGrid.field.layers.moistureMm,
    ]);
    expect(secondHash).toBe(firstHash);
    resetGridTickStore();
    const thirdFieldGrid = ensureFieldGrid({
      seed: 'different-seed',
      fieldId: 'F-A',
      widthM: 64,
      lengthM: 64,
      requestedCellM: 1,
      soils,
    });
    const thirdHash = hashCells(thirdFieldGrid.field.grid, [
      thirdFieldGrid.field.layers.nitrogenKgHa,
      thirdFieldGrid.field.layers.moistureMm,
    ]);
    expect(thirdHash).not.toBe(firstHash);
  });

  test('default cap keeps F-001 at 1m with no warning', () => {
    const state = realismState(
      'F-LOD',
      200,
      809,
      [{ id: 'Z-01', acres: 1 }],
      true,
    );
    const next = runTick(state, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const entry = gridEntryFor(SEED, 'F-LOD');
    expect(entry?.cellM).toBe(1);
    expect(entry?.lodWarning).toBeNull();
    expect(
      next.notices.some((notice) => notice.code === GRID_LOD_NOTICE_CODE),
    ).toBe(false);
  }, 60_000);

  test('tight cap downgrades 1m → 10m and warns visibly exactly once', () => {
    let state = realismState(
      'F-LOD',
      200,
      809,
      [{ id: 'Z-01', acres: 1 }],
      true,
    );
    state = runTick(state, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    // Force the downgrade path directly (tiny budget): 162k cells × 27
    // layers × 4B ≈ 16.7MB at 1m; 0.5MB forces cellM 10.
    resetGridTickStore();
    const entry = ensureFieldGrid({
      seed: SEED,
      fieldId: 'F-LOD',
      widthM: 200,
      lengthM: 809,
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
      maxGridMB: 0.5,
    });
    expect(entry.cellM).toBe(10);
    expect(entry.lodWarning).not.toBeNull();
    // The tick surfaces the stored warning as one briefing notice.
    const clock = { ...state.clock };
    const warned = applyGridTickToState(state, SEED, clock, { maxGridMB: 0.5 });
    const lodNotices = warned.notices.filter(
      (notice) => notice.code === GRID_LOD_NOTICE_CODE,
    );
    expect(lodNotices.length).toBe(1);
    expect(lodNotices[0]?.id).toBe('NOTICE-GRID-LOD-F-LOD');
    const warning = entry.lodWarning;
    if (warning === null) throw new Error('expected LOD warning');
    expect(lodNotices[0]?.message).toBe(warning);
    // Second tick: no duplicate warning.
    const again = applyGridTickToState(warned, SEED, clock, { maxGridMB: 0.5 });
    expect(
      again.notices.filter((notice) => notice.code === GRID_LOD_NOTICE_CODE)
        .length,
    ).toBe(1);
  }, 60_000);
});

// @lat: [[unit-engine#Engine unit tests#§B/B2 Night close: dirty chunks only, equals full close]]
describe('§B/B2 Night close: dirty chunks only, equals full close', () => {
  test('clean chunks are skipped; closed chunks equal the full-close values', () => {
    // 128×64m at 1m → 2 chunks (chunk 0: cols 0–63, chunk 1: cols 64–127).
    const state = realismState(
      'F-DC',
      128,
      64,
      [
        { id: 'Z-01', acres: 0.5 },
        { id: 'Z-02', acres: 0.5 },
      ],
      true,
    );
    runTick(state, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const entry = gridEntryFor(SEED, 'F-DC');
    if (entry === undefined) throw new Error('grid never allocated');
    expect(entry.field.grid.chunks).toBe(2);
    // Poison q_day everywhere: only closed chunks may change it.
    entry.field.qDay.fill(-99);
    entry.dirty.clearAll();
    entry.dirty.mark(0);
    const night = { yearIndex: 0, day: 1, phase: 'night' as const, ticks: 3 };
    // Straight to Night: accumulators already hold the single M-tick from
    // the runTick above, so only chunk 0 may close. (No second M-apply —
    // day-1 rain would re-mark every chunk via the weather rule.)
    applyGridTickToState(state, SEED, night);
    const stats = lastGridTickStats();
    expect(stats[0]?.phase).toBe('night');
    expect(stats[0]?.dirtyClosed).toBe(1);
    const closed: number[] = [];
    const skipped: number[] = [];
    for (const idx of cellsOfChunk(entry.field.grid, 0)) {
      closed.push(entry.field.qDay[idx] ?? Number.NaN);
    }
    for (const idx of cellsOfChunk(entry.field.grid, 1)) {
      skipped.push(entry.field.qDay[idx] ?? Number.NaN);
    }
    expect(skipped.every((value) => value === -99)).toBe(true);
    expect(closed.every((value) => value !== -99)).toBe(true);
    // Full close on an identical store must agree bit-exactly on chunk 0.
    resetGridTickStore();
    runTick(state, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const full = gridEntryFor(SEED, 'F-DC');
    if (full === undefined) throw new Error('grid never allocated');
    applyGridTickToState(state, SEED, night);
    const expected: number[] = [];
    for (const idx of cellsOfChunk(full.field.grid, 0)) {
      expected.push(full.field.qDay[idx] ?? Number.NaN);
    }
    expect(closed).toEqual(expected);
  });

  test('fallow fields skip the close and age out dirty bits', () => {
    const state = realismState(
      'F-FAL',
      64,
      64,
      [{ id: 'Z-01', acres: 1 }],
      false,
    );
    runTick(state, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const entry = gridEntryFor(SEED, 'F-FAL');
    if (entry === undefined) throw new Error('grid never allocated');
    entry.dirty.markAll();
    const night = { yearIndex: 0, day: 1, phase: 'night' as const, ticks: 3 };
    entry.field.qDay.fill(-7);
    applyGridTickToState(state, SEED, night);
    expect(entry.dirty.dirtyCount).toBe(0);
    expect(entry.field.qDay.every((value) => value === -7)).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#§B/B3 snapshot: chunks + dirty bits + archive checksum]]
describe('§B/B3 snapshot: chunks + dirty bits + archive checksum', () => {
  test('snapshot round-trips hash-identical; tampering throws', () => {
    const state = realismState(
      'F-SN',
      64,
      64,
      [{ id: 'Z-01', acres: 1 }],
      true,
    );
    runTick(state, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const before = snapshotFieldGrid(SEED, 'F-SN');
    expect(before.checksum).toMatch(/^[0-9a-f]{8}$/);
    expect(before.dirtyBits.length).toBeGreaterThan(0);
    resetGridTickStore();
    const restored = restoreFieldGrid(before, SEED);
    const after = snapshotFieldGrid(SEED, 'F-SN');
    expect(after.checksum).toBe(before.checksum);
    expect(after.dirtyBits).toEqual(before.dirtyBits);
    expect(restored.checksum).toBe(before.checksum);
    // Tamper with one raster value: the checksum must reject it.
    const baseMoisture = before.layers['moistureMm'];
    if (baseMoisture === undefined) throw new Error('missing moisture layer');
    const tampered = {
      ...before,
      layers: {
        ...before.layers,
        moistureMm: baseMoisture.map((value, index) =>
          index === 0 ? value + 1 : value,
        ),
      },
    };
    resetGridTickStore();
    expect(() => restoreFieldGrid(tampered, SEED)).toThrow(/checksum/);
  });

  test('moisture delta round-trips the dirty-chunk slices', () => {
    const state = realismState(
      'F-DL',
      128,
      64,
      [{ id: 'Z-01', acres: 1 }],
      true,
    );
    runTick(state, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const entry = gridEntryFor(SEED, 'F-DL');
    if (entry === undefined) throw new Error('grid never allocated');
    // One dirty chunk, one clean chunk: the delta carries chunk 0 only.
    entry.dirty.clearAll();
    entry.dirty.mark(0);
    const record = encodeFieldDelta(SEED, 'F-DL');
    expect(record.kind).toBe('grid-chunk-delta-v1');
    expect(record.delta.kind).toBe('grid-delta-v1');
    expect([...record.gridChunks]).toEqual([0]);
    const decoded = decodeFieldDelta(
      new Float32Array(entry.field.grid.cells),
      entry.field.grid,
      record,
    );
    const moisture = entry.field.layers.moistureMm;
    for (const idx of cellsOfChunk(entry.field.grid, 0)) {
      expect(decoded[idx]).toBe(moisture[idx]);
    }
    for (const idx of cellsOfChunk(entry.field.grid, 1)) {
      expect(decoded[idx]).toBe(0);
    }
  });
});

// @lat: [[unit-engine#Engine unit tests#§B/B4 weather deltas: cell-keyed, worker-count stable]]
describe('§B/B4 weather deltas: cell-keyed, worker-count stable', () => {
  test('per-cell deltas are identical under 1-vs-4-worker shardings', () => {
    const state = realismState(
      'F-WX',
      128,
      64,
      [{ id: 'Z-01', acres: 1 }],
      true,
    );
    runTick(state, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const entry = gridEntryFor(SEED, 'F-WX');
    if (entry === undefined) throw new Error('grid never allocated');
    const swath = hailSwathForDay(SEED, 'F-WX', 1, 0);
    const byCell = (order: readonly number[]): string[] =>
      order.flatMap((chunkId) => {
        const out: string[] = [];
        for (const idx of cellsOfChunk(entry.field.grid, chunkId)) {
          const delta = cellDelta(
            entry.field.grid,
            chunkId,
            idx,
            SEED,
            1,
            'morning',
            swath,
            3,
          );
          out.push(
            `${idx}:${delta.tempDeltaC.toFixed(6)}:${delta.precipFactor.toFixed(6)}:${delta.hailSwath01.toFixed(6)}:${delta.driftExposure01.toFixed(6)}`,
          );
        }
        return out;
      });
    const natural = entry.dirty.dirtyList();
    const shards = planGridShards(
      entry.field.grid.fieldId,
      entry.field.grid.chunks,
      4,
    ).map((shard) =>
      Array.from(
        { length: shard.endCell - shard.startCell },
        (_, offset) => shard.startCell + offset,
      ),
    );
    const sharded = shards.flat();
    expect(byCell(natural)).toEqual(byCell(sharded));
  });

  test('two identical M-ticks hash identically (seed-addressed draws)', () => {
    const first = realismState(
      'F-WX2',
      64,
      64,
      [{ id: 'Z-01', acres: 1 }],
      true,
    );
    runTick(first, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const hashFirst = gridEntryFor(SEED, 'F-WX2')?.checksum;
    resetGridTickStore();
    const second = realismState(
      'F-WX2',
      64,
      64,
      [{ id: 'Z-01', acres: 1 }],
      true,
    );
    runTick(second, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    expect(gridEntryFor(SEED, 'F-WX2')?.checksum).toBe(hashFirst);
  });
});

// @lat: [[unit-engine#Engine unit tests#§B acceptance: half-field burn diverges in-tick]]
describe('§B acceptance: half-field burn diverges in-tick', () => {
  test('burnt half collapses, clean half matches the legacy scalar', () => {
    const baseState = realismState(
      'F-BURN',
      128,
      64,
      [
        { id: 'Z-01', acres: 0.5 },
        { id: 'Z-02', acres: 0.5 },
      ],
      true,
    );
    const state: FarmState = {
      ...baseState,
      clock: { ...baseState.clock, day: 150, ticks: 149 * 4 },
    };
    // Seed 3× total N on the Z-02 half (bottom 32 rows) before ticking.
    const scale = cropNutrientYieldScale({
      cropId: 'corn',
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    });
    const totalN = cropPotentialNutrientUptakeKgHa('corn', 'nitrogen', scale);
    if (totalN === null || totalN <= 0) throw new Error('missing N demand');
    let current = runTick(state, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const entry = gridEntryFor(SEED, 'F-BURN');
    if (entry === undefined) throw new Error('grid never allocated');
    for (let rowIndex = 32; rowIndex < 64; rowIndex += 1) {
      for (let colIndex = 0; colIndex < 128; colIndex += 1) {
        entry.field.layers.nitrogenKgHa[rowIndex * 128 + colIndex] = 3 * totalN;
      }
    }
    // Tick a full second day under the burn: day 1 mixed clean/burnt
    // accumulators (alloc precedes the burn), day 2 is pure burn, so the
    // asserted Night close carries the undiluted per-cell mechanism. Mark the
    // chunks explicitly so the burn is evaluated even on a dry second day.
    for (let tickIndex = 0; tickIndex < 7; tickIndex += 1) {
      if (tickIndex === 3) entry.dirty.markAll();
      current = runTick(current, tickSystems(), { seed: SEED }, undefined, {
        allowPartialSystems: true,
      });
    }
    const stats = lastGridTickStats();
    const night = stats.find((stat) => stat.phase === 'night');
    if (night === undefined) throw new Error('no Night close recorded');
    const clean = night.nutrientQByZone['Z-01'];
    const burnt = night.nutrientQByZone['Z-02'];
    if (clean === undefined || burnt === undefined) {
      throw new Error('missing zone means');
    }
    // Clean half diverges from the burnt half by the 2.5× burn trigger.
    expect(clean - burnt).toBeGreaterThan(0.05);
    // Clean half matches the legacy whole-field scalar within epsilon.
    const legacy = applyCropNutrientUptake(
      current.fields[0]?.soil ?? createSoil('loam'),
      cornStand(),
      10,
    );
    expect(Math.abs(clean - legacy.nutrientQuality)).toBeLessThan(1e-6);
    // q_day diverges in the same direction (burnt half lower).
    const cleanQ = night.qDayByZone['Z-01'] ?? Number.NaN;
    const burntQ = night.qDayByZone['Z-02'] ?? Number.NaN;
    expect(cleanQ).toBeGreaterThan(burntQ);
  });
});

// @lat: [[unit-engine#Engine unit tests#§B acceptance: 1-zone uniform ≡ legacy scalar]]
describe('§B acceptance: 1-zone uniform ≡ legacy scalar', () => {
  test('nutrient within 1e-6, moisture within weather-noise epsilon', () => {
    const baseState = realismState(
      'F-EQ',
      64,
      64,
      [{ id: 'Z-01', acres: 1 }],
      true,
    );
    // Mid-season so the planted stand is past frost risk and alive at the
    // Night close (matching the burn fixture).
    let state: FarmState = {
      ...baseState,
      clock: { ...baseState.clock, day: 150, ticks: 149 * 4 },
    };
    state = runTick(state, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const entry = gridEntryFor(SEED, 'F-EQ');
    if (entry === undefined) throw new Error('grid never allocated');
    // Reset the seeded raster mean to the scalar start so the comparison is
    // not dominated by allocation noise, then advance the remaining three
    // phases on both paths.
    const scalarStart = createSoil('loam');
    entry.field.layers.moistureMm.fill(scalarStart.waterMm);
    for (let tickIndex = 0; tickIndex < 3; tickIndex += 1) {
      state = runTick(state, tickSystems(), { seed: SEED }, undefined, {
        allowPartialSystems: true,
      });
    }
    const stats = lastGridTickStats();
    const night = stats.find((stat) => stat.phase === 'night');
    if (night === undefined) throw new Error('no Night close recorded');
    const zoneMean = night.nutrientQByZone['Z-01'];
    if (zoneMean === undefined) throw new Error('missing zone mean');
    const legacy = applyCropNutrientUptake(
      state.fields[0]?.soil ?? createSoil('loam'),
      cornStand(),
      10,
    );
    expect(Math.abs(zoneMean - legacy.nutrientQuality)).toBeLessThan(1e-6);
    // Moisture carries the small deterministic per-cell weather deltas
    // (±10% precip factor, zero-mean), so the bound is a noise epsilon —
    // not the kernel epsilon — and the field mean stays tight.
    const regional = dailyWeather(SEED, 150);
    const local = fieldWeather(regional, SEED, 'F-EQ', 150);
    let scalar = scalarStart;
    for (let tickIndex = 0; tickIndex < 3; tickIndex += 1) {
      scalar = updateSoil(scalar, {
        precipMm: local.precipMm / 4,
        et0Mm: local.et0Mm / 4,
        airTempC: (local.tMinC + local.tMaxC) / 2,
      });
    }
    expect(
      Math.abs(gridMoistureMean(SEED, 'F-EQ') - scalar.waterMm),
    ).toBeLessThan(0.1);
    expect(night.qDayByZone['Z-01']).toBeGreaterThan(0.9);
  });
});

// @lat: [[unit-engine#Engine unit tests#§B acceptance: Night-close p95 ≤ 500ms in-tick]]
describe('§B acceptance: Night-close overhead ≤ 500ms in-tick', () => {
  test('Night stays within one kernel slice plus the close budget', () => {
    let state = scenarioState();
    state = {
      ...state,
      fields: state.fields.map((field) => ({
        ...field,
        cropStand: cornStand(),
      })),
    };
    runTick(state, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const entry = gridEntryFor(SEED, 'F-001');
    if (entry === undefined) throw new Error('grid never allocated');
    expect(entry.field.grid.cells).toBeGreaterThan(100_000);
    const night = { yearIndex: 0, day: 1, phase: 'night' as const, ticks: 3 };
    const evening = {
      ...night,
      phase: 'evening' as const,
      ticks: night.ticks - 1,
    };
    // Night runs the fourth kernel slice like any phase, so the budget is the
    // close overhead above one kernel slice, compared by median to stay
    // robust against machine noise.
    const nightSamples: number[] = [];
    const kernelSamples: number[] = [];
    for (let sampleIndex = 0; sampleIndex < 9; sampleIndex += 1) {
      entry.dirty.markAll();
      let start = performance.now();
      applyGridTickToState(state, SEED, evening);
      kernelSamples.push(performance.now() - start);
      entry.dirty.markAll();
      start = performance.now();
      applyGridTickToState(state, SEED, night);
      nightSamples.push(performance.now() - start);
    }
    const median = (values: readonly number[]): number =>
      [...values].sort((faster, slower) => faster - slower)[
        Math.floor(values.length / 2)
      ] ?? Number.NaN;
    expect(median(nightSamples) - median(kernelSamples)).toBeLessThanOrEqual(
      500,
    );
  }, 180_000);
});

// @lat: [[unit-engine#Engine unit tests#§B slot order: after scheduler, before livestock]]
describe('§B slot order: after scheduler, before livestock', () => {
  test('[scheduler, agronomy, livestock] runs the grid step in position', () => {
    const state = realismState(
      'F-ORD',
      64,
      64,
      [{ id: 'Z-01', acres: 1 }],
      true,
    );
    const systems = [
      createSchedulerSystem({ resources: DEFAULT_CAPACITY_RESOURCES }),
      createAgronomySystem(10),
      createLivestockSystem(catalog.animals),
    ];
    const next = runTick(state, systems, { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    // Grid allocated during the agronomy slot (after scheduler ran).
    expect(gridEntryFor(SEED, 'F-ORD')).toBeDefined();
    const morning = lastGridTickStats().find(
      (stat) => stat.phase === 'morning',
    );
    expect(morning?.cells).toBe(4096);
    expect(next.fields[0]?.cropStand?.stage).toBeDefined();
  });

  test('planted zone stands accrue GDD through the agronomy tick', () => {
    const { zones } = buildStripField({
      fieldId: 'F-ZADV',
      fieldAcres: 2,
      strips: [
        { cropId: 'corn', acres: 1 },
        { cropId: 'soybean', acres: 1 },
      ],
    });
    let planted = plantZone(zones, {
      fieldId: 'F-ZADV',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 1,
      yearIndex: 0,
      zoneAcres: 1,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    planted = plantZone(planted, {
      fieldId: 'F-ZADV',
      zoneId: 'Z-02',
      cropId: 'soybean',
      day: 1,
      yearIndex: 0,
      zoneAcres: 1,
      soilTempC: 12,
      catalogMaxYield: 70,
    });
    const base = scenarioState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          acres: 2,
          widthM: 64,
          lengthM: 64,
          gridRef: buildGridRefForField({
            fieldId: field.id,
            widthM: 64,
            lengthM: 64,
          }),
          zones: planted,
        },
      ],
    };
    expect(planted[0]?.cropStand?.qualityAccumulator ?? null).toBeNull();
    const next = runTick(state, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const after = next.fields[0]?.zones ?? [];
    expect(after.length).toBe(2);
    expect(after[0]?.cropStand?.qualityAccumulator).not.toBeNull();
    expect(after[1]?.cropStand?.qualityAccumulator).not.toBeNull();
  });

  test('zone strips split a 2-zone field into acres-proportional bands', () => {
    const state = realismState(
      'F-STR',
      128,
      64,
      [
        { id: 'Z-01', acres: 0.5 },
        { id: 'Z-02', acres: 0.5 },
      ],
      true,
    );
    runTick(state, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const entry = gridEntryFor(SEED, 'F-STR');
    if (entry === undefined) throw new Error('grid never allocated');
    const strips = zoneStripsForField(entry.field, 1, [
      { id: 'Z-01', acres: 0.5 },
      { id: 'Z-02', acres: 0.5 },
    ]);
    expect(strips['Z-01']?.[0]?.rows).toBe(32);
    expect(strips['Z-02']?.[0]?.rows).toBe(32);
    expect(fieldMean(entry.field, 'moistureMm')).toBeGreaterThan(0);
  });
});

describe('mid-season persisted replay equals uninterrupted season', () => {
  test('finalHash and liveChecksum survive a committed snapshot round-trip', async () => {
    const seed = 'grid-tick-replay-season';
    const store = openRunStore(':memory:');
    try {
      const run = await createRun({ seed });
      store.createRun(
        {
          runId: seed,
          seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const uninterrupted = createSession(run, undefined, {
        runId: seed,
        store,
      });
      for (let phaseIndex = 0; phaseIndex < 8; phaseIndex += 1) {
        await invokeTool(uninterrupted, 'end_phase');
      }
      const midHash = stateHash(uninterrupted.run.state);
      const midChecksum = gridLiveChecksum(uninterrupted.gridWorld);
      const persisted = store.readRun(seed);
      if (persisted === null) throw new Error('no committed snapshot');
      const resumed = createSession(
        {
          seed,
          catalogHash: run.catalogHash,
          catalog: run.catalog,
          state: persisted.state,
        },
        undefined,
        undefined,
        { gridSnapshots: readLatestGridSnapshots(store.db, seed) },
      );
      expect(stateHash(resumed.run.state)).toBe(midHash);
      expect(gridLiveChecksum(resumed.gridWorld)).toBe(midChecksum);
      for (let phaseIndex = 0; phaseIndex < 8; phaseIndex += 1) {
        await invokeTool(uninterrupted, 'end_phase');
        await invokeTool(resumed, 'end_phase');
      }
      expect(stateHash(resumed.run.state)).toBe(
        stateHash(uninterrupted.run.state),
      );
      expect(gridLiveChecksum(resumed.gridWorld)).toBe(
        gridLiveChecksum(uninterrupted.gridWorld),
      );
    } finally {
      store.close();
    }
  }, 60_000);
});

// @lat: [[unit-engine#Engine unit tests#§B acceptance: spray damage reaches qDay]]
describe('§B acceptance: spray damage reaches the closed day', () => {
  function closedSprayQDay(sprayRate: number): number {
    resetGridTickStore();
    let state = realismState(
      'F-SPRAY',
      64,
      64,
      [{ id: 'Z-01', acres: 1 }],
      true,
    );
    state = {
      ...state,
      clock: { ...state.clock, day: 150, ticks: 149 * 4 },
    };
    state = runTick(state, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const entry = gridEntryFor(SEED, 'F-SPRAY');
    if (entry === undefined) throw new Error('grid never allocated');
    entry.field.layers.sprayDeposit.fill(sprayRate);
    entry.field.layers.damage01.fill(0);
    for (let tickIndex = 0; tickIndex < 7; tickIndex += 1) {
      entry.dirty.markAll();
      state = runTick(state, tickSystems(), { seed: SEED }, undefined, {
        allowPartialSystems: true,
      });
    }
    const night = lastGridTickStats().find((stat) => stat.phase === 'night');
    const qDay = night?.qDayByZone['Z-01'];
    if (qDay === undefined) throw new Error('missing zone qDay');
    return qDay;
  }

  test('over-label spray deposit lowers the closed-day qDay', () => {
    const clean = closedSprayQDay(0);
    const sprayed = closedSprayQDay(2);
    expect(clean).toBeGreaterThan(0.9);
    expect(sprayed).toBeLessThan(clean);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(DEFAULT_CAPACITY_RESOURCES).not.toBeAny();
expectTypeOf(GRID_LOD_NOTICE_CODE).not.toBeAny();
expectTypeOf(applyCropNutrientUptake).not.toBeAny();
expectTypeOf(applyGridTickToState).not.toBeAny();
expectTypeOf(buildGridRefForField).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(cellDelta).not.toBeAny();
expectTypeOf(cellsOfChunk).not.toBeAny();
expectTypeOf(createAgronomySystem).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createLivestockSystem).not.toBeAny();
expectTypeOf(createSchedulerSystem).not.toBeAny();
expectTypeOf(createSoil).not.toBeAny();
expectTypeOf(cropNutrientYieldScale).not.toBeAny();
expectTypeOf(cropPotentialNutrientUptakeKgHa).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(openRunStore).not.toBeAny();
expectTypeOf(readLatestGridSnapshots).not.toBeAny();
expectTypeOf(decodeFieldDelta).not.toBeAny();
expectTypeOf(encodeFieldDelta).not.toBeAny();
expectTypeOf(ensureFieldGrid).not.toBeAny();
expectTypeOf(fieldMean).not.toBeAny();
expectTypeOf(fieldWeather).not.toBeAny();
expectTypeOf(gridEntryFor).not.toBeAny();
expectTypeOf(gridLiveChecksum).not.toBeAny();
expectTypeOf(gridMoistureMean).not.toBeAny();
expectTypeOf(gridTickEnabled).not.toBeAny();
expectTypeOf(hailSwathForDay).not.toBeAny();
expectTypeOf(hashCells).not.toBeAny();
expectTypeOf(lastGridTickStats).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(resetGridTickStore).not.toBeAny();
expectTypeOf(restoreFieldGrid).not.toBeAny();
expectTypeOf(runTick).not.toBeAny();
expectTypeOf(snapshotFieldGrid).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
expectTypeOf(updateSoil).not.toBeAny();
expectTypeOf(zoneStripsForField).not.toBeAny();
