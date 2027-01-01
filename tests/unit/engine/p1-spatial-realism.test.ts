/**
 * P1 spatial realism regression suite: night close on zone-planted fields,
 * stable geometry, codec coverage, burn single-source, zonal NAV, cache
 * scoping, coverage caps and delta-backed replay.
 */
import { beforeEach, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { plantZone } from '../../../src/farmbench/engine/crop-zones.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { zoneCropValues } from '../../../src/farmbench/engine/realism/zone-nav.ts';
import {
  buildGridRefForField,
  buildStartingState,
} from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import { createGridRef } from '../../../src/farmbench/engine/spatial/grid.ts';
import {
  applyGridTickToState,
  createGridWorld,
  decodeFieldDelta,
  encodeFieldDelta,
  encodeRecordFieldDelta,
  ensureFieldGrid,
  gridEntryFor,
  gridLiveChecksum,
  gridQualityFactorFor,
  lastGridTickStats,
  resetGridTickStore,
  snapshotFieldGrid,
  zoneStripsForField,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  closeDayCell,
  nutrientCellTick,
} from '../../../src/farmbench/engine/spatial/kernels.ts';
import { allocFieldGrid } from '../../../src/farmbench/engine/spatial/layers.ts';
import {
  cachedZoneMean,
  createRollupCache,
  notifyZoneCommits,
  rollupCacheStats,
} from '../../../src/farmbench/engine/spatial/parallel/rollup-cache.ts';
import {
  applyFertilizerToZones,
  applyManureToZones,
  applySprayToZones,
  burnFactorsForSoil,
  coverageCappedRate,
  qDayForCell,
  type ZonePlot,
} from '../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  gridSnapshotStatus,
  restoreGridSnapshotsForReplay,
} from '../../../src/farmbench/persistence/grid-snapshots.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';

const catalog = await loadCatalogBundle();
const SEED = 'p1-spatial-seed-1';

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

function seedOneZonedState(): FarmState {
  const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
  const field = base.fields[0];
  if (field === undefined) throw new Error('seed farm has no fields');
  const zones = plantZone(
    [{ id: 'Z-01', acres: field.acres, yieldPotentialPct: 100 }],
    {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 1,
      yearIndex: 0,
      zoneAcres: field.acres,
      soilTempC: 14,
      catalogMaxYield: 220,
      referencePriceCentsPerUnit: 500,
    },
  );
  return {
    ...base,
    fields: [
      {
        ...field,
        widthM: 64,
        lengthM: 64,
        zones,
        gridRef: buildGridRefForField({
          fieldId: field.id,
          widthM: 64,
          lengthM: 64,
          cellM: 1,
        }),
      },
    ],
  };
}

beforeEach(() => {
  resetGridTickStore();
});

// @lat: [[spatial-realism#Spatial realism#Grid truth]]
describe('P1 night close covers zone-planted crops', () => {
  test('seed-1 zone stand closes at Night and publishes q_day to state', () => {
    const state = seedOneZonedState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const world = createGridWorld();
    const entry = ensureFieldGrid({
      seed: SEED,
      fieldId: field.id,
      widthM: 64,
      lengthM: 64,
      requestedCellM: 1,
      soils,
      world,
    });
    const morning = {
      yearIndex: 0,
      day: 1,
      phase: 'morning' as const,
      ticks: 1,
    };
    applyGridTickToState(state, SEED, morning, { world });
    entry.dirty.markAll();
    const clock = { yearIndex: 0, day: 1, phase: 'night' as const, ticks: 3 };
    const next = applyGridTickToState(state, SEED, clock, { world });
    expect(entry.lastNightClosed).toEqual({ yearIndex: 0, day: 1 });
    const stats = lastGridTickStats();
    expect(stats[0]?.qDayByZone['Z-01']).toBeGreaterThan(0);
    expect(next.gridQuality?.fields[field.id]?.qDayByZone['Z-01']).toBe(
      stats[0]?.qDayByZone['Z-01'],
    );
    expect(gridQualityFactorFor(next, field.id, 'Z-01')).toBeGreaterThan(0);
  });
});

// @lat: [[spatial-internals#Spatial internals#Cell addressing and hashing]]
describe('P1 grid geometry is single-sourced and stable', () => {
  test('ensureFieldGrid reuses allocs at 1/5/10 m with createGridRef cell counts', () => {
    for (const cellM of [1, 5, 10] as const) {
      const world = createGridWorld();
      const input = {
        seed: SEED,
        fieldId: 'F-GEO',
        widthM: 200,
        lengthM: 809,
        requestedCellM: cellM,
        soils,
        world,
      };
      const first = ensureFieldGrid(input);
      const second = ensureFieldGrid(input);
      expect(second).toBe(first);
      expect(first.field.grid.cells).toBe(
        createGridRef('F-GEO', 200, 809, cellM).cells,
      );
      expect(first.dirty.dirtyCount).toBeGreaterThan(0);
    }
  });

  test('zone strips never give the last zone the headland or another zone rows', () => {
    const entry = ensureFieldGrid({
      seed: SEED,
      fieldId: 'F-STRIP',
      widthM: 64,
      lengthM: 809,
      requestedCellM: 1,
      soils,
      world: createGridWorld(),
    });
    const strips = zoneStripsForField(entry.field, 40, [
      { id: 'Z-big', acres: 0.9 },
      { id: 'Z-tiny', acres: 0.001 },
    ]);
    const bigRows = strips['Z-big']?.[0]?.rows ?? 0;
    const tinyRows = strips['Z-tiny']?.[0]?.rows ?? 0;
    expect(bigRows).toBeLessThanOrEqual(entry.field.grid.rows);
    expect(tinyRows).toBeLessThanOrEqual(1);
    expect(bigRows + tinyRows).toBeLessThan(entry.field.grid.rows);
    expect(strips['Z-tiny']).toEqual([]);
    expect(strips['Z-big']?.[0]?.startRow).toBe(0);
    expect(zoneStripsForField(entry.field, 40, [])).toEqual({});
  });
});

// @lat: [[spatial-internals#Spatial internals#Delta encoding]]
describe('P1 field delta codec handles every LOD and edge chunk', () => {
  test('non-contiguous dirty chunks round-trip at 1/5/10 m', () => {
    for (const cellM of [1, 5, 10] as const) {
      const world = createGridWorld();
      const entry = ensureFieldGrid({
        seed: SEED,
        fieldId: `F-CODEC-${cellM}`,
        widthM: 130,
        lengthM: 130,
        requestedCellM: cellM,
        soils,
        world,
      });
      entry.dirty.clearAll();
      for (const chunkId of entry.dirty.dirtyList()) void chunkId;
      for (let chunkId = 0; chunkId < entry.field.grid.chunks; chunkId += 1) {
        entry.dirty.mark(chunkId);
      }
      const record = encodeFieldDelta(
        SEED,
        entry.field.grid.fieldId,
        'moistureMm',
        world,
      );
      expect(record.kind).toBe('grid-chunk-delta-v1');
      const decoded = decodeFieldDelta(
        new Float32Array(entry.field.grid.cells),
        entry.field.grid,
        record,
      );
      for (let cellIndex = 0; cellIndex < decoded.length; cellIndex += 1) {
        expect(decoded[cellIndex]).toBe(
          entry.field.layers.moistureMm[cellIndex],
        );
      }
      const fromRecord = encodeRecordFieldDelta(
        snapshotFieldGrid(SEED, entry.field.grid.fieldId, world),
        'moistureMm',
      );
      expect(fromRecord.chunkLens).toEqual(record.chunkLens);
    }
  });
});

// @lat: [[spatial-internals#Spatial internals#Cell kernels]]
describe('P1 burn thresholds and q_day math are single-sourced', () => {
  test('grid N burn uses the canonical 1.4x/0.25 curve', () => {
    const total = 100;
    const grid = nutrientCellTick(
      {
        nitrogenKgHa: 200,
        phosphorusKgHa: 10,
        potassiumKgHa: 10,
        demandN: 1,
        demandP: 1,
        demandK: 1,
        fixationN: 0,
        mineralizedN: 0,
      },
      total,
      total,
      total,
    );
    const canonical = burnFactorsForSoil({
      soilNitrogenKgHa: 200,
      soilPhosphorusKgHa: 10,
      soilPotassiumKgHa: 10,
      totalNitrogen: total,
      totalPhosphorus: total,
      totalPotassium: total,
    });
    expect(grid.burnFactorN).toBeCloseTo(canonical.burnFactor, 12);
    expect(grid.burnFactorN).toBeCloseTo(0.85, 12);
  });

  test('qDayForCell matches the canonical closeDayCell product', () => {
    const acc = {
      water: 0.9,
      nutrient: 0.8,
      thermal: 0.7,
      pest: 1,
      physical: 1,
      management: 1,
    };
    const sensitivities = {
      water: 0.25,
      nutrient: 0.2,
      thermal: 0.2,
      pest: 0.15,
      physical: 0.1,
      management: 0.1,
    };
    const running = { ...acc, thermalUnweighted: 0.7 };
    const weight = { plain: 1, thermal: 1, thermalCount: 1 };
    expect(qDayForCell(acc, sensitivities)).toBeCloseTo(
      closeDayCell(running, weight, sensitivities),
      12,
    );
  });
});

// @lat: [[spatial-realism#Spatial realism#Field zones]]
describe('P1 zone crop value and coverage caps', () => {
  test('tool-planted zone stands carry valuation and mark at >0', () => {
    const state = seedOneZonedState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const originalZone = field.zones?.[0];
    expect(originalZone?.cropStand?.valuation).toBeDefined();
    const zoneStand = originalZone?.cropStand;
    if (zoneStand === undefined || originalZone === undefined) {
      throw new Error('zone stand missing');
    }
    const matured: FarmState = {
      ...state,
      fields: [
        {
          ...field,
          zones: [
            {
              ...originalZone,
              cropStand: {
                ...zoneStand,
                stage: 'mature',
                gddAccrued: zoneStand.gddTarget,
                cumulativeQuality: 0.9,
                biologicalYieldPerAcre: 150,
              },
            },
          ],
        },
      ],
    };
    const values = zoneCropValues(matured, matured.fields[0] ?? field);
    expect(values).not.toBeNull();
    expect(values?.growing ?? 0).toBeGreaterThan(0);
    const degraded: FarmState = {
      ...state,
      gridQuality: {
        fields: {
          [field.id]: {
            qDay: 0.5,
            qDayByZone: { 'Z-01': 0.5 },
            yearIndex: 0,
            day: 1,
            checksum: 'x',
          },
        },
      },
    };
    expect(
      zoneCropValues(
        { ...degraded, fields: matured.fields },
        matured.fields[0] ?? field,
      )?.growing,
    ).toBeLessThan(values?.growing ?? 0);
  });

  test('partial passes never deposit above the full-rate equivalent', () => {
    expect(coverageCappedRate(2, 0.5)).toBe(1);
    const plot = (): ZonePlot[] => [
      { id: 'z1', acres: 1, soil: createSoil('loam') },
    ];
    const full = applyFertilizerToZones(plot(), {
      fieldId: 'F',
      workOrderId: 'W1',
      productId: 'fertilizer-n',
      rateLbPerAcre: 100,
      targetZoneIds: ['z1'],
      yearIndex: 0,
      day: 1,
    });
    const half = applyFertilizerToZones(plot(), {
      fieldId: 'F',
      workOrderId: 'W2',
      productId: 'fertilizer-n',
      rateLbPerAcre: 200,
      workedFraction: 0.5,
      targetZoneIds: ['z1'],
      yearIndex: 0,
      day: 1,
    });
    expect(half.zones[0]?.soil.nitrogenKgHa).toBe(
      full.zones[0]?.soil.nitrogenKgHa,
    );
    const sprayFull = applySprayToZones(plot(), {
      fieldId: 'F',
      workOrderId: 'W3',
      productId: 'herbicide-glyphosate',
      rateLPerAcre: 1,
      targetZoneIds: ['z1'],
      yearIndex: 0,
      day: 1,
    });
    const sprayHalf = applySprayToZones(plot(), {
      fieldId: 'F',
      workOrderId: 'W4',
      productId: 'herbicide-glyphosate',
      rateLPerAcre: 2,
      workedFraction: 0.5,
      targetZoneIds: ['z1'],
      yearIndex: 0,
      day: 1,
    });
    expect(sprayHalf.log[0]?.depositLPerAcre).toBe(
      sprayFull.log[0]?.depositLPerAcre,
    );
    const manureBase = {
      fieldId: 'F',
      workOrderId: 'W5',
      speciesId: 'layer',
      targetZoneIds: ['z1'],
      targetAcres: 1000,
      fieldAcres: 2000,
      applicationMethod: 'immediate_incorporation' as const,
      yearIndex: 0,
      day: 100,
    };
    const manureFull = applyManureToZones(plot(), {
      ...manureBase,
      manureKg: 1000,
    });
    const manureHalf = applyManureToZones(plot(), {
      ...manureBase,
      workOrderId: 'W6',
      manureKg: 2000,
      workedFraction: 0.5,
    });
    expect(manureHalf.log[0]?.ratePerAcre).toBe(manureFull.log[0]?.ratePerAcre);
  });
});

// @lat: [[spatial-realism#Spatial realism#Parallel determinism and caching]]
describe('P1 closed q_day reaches harvest settlement', () => {
  test('a degraded zone grid quality lowers the settled corn lot', () => {
    const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const stand = {
      ...createCropStand({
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
          kind: 'annual' as const,
          referencePriceCentsPerUnit: 460,
          harvestCostCentsPerUnit: 92,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      stage: 'mature' as const,
      gddAccrued: 1425,
      cumulativeQuality: 0.9,
      biologicalYieldPerAcre: 180,
    };
    const order: WorkOrderState = {
      id: 'WO-P1-CORN',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      zoneId: 'Z-01',
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: base.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: base.clock.ticks,
      lastProgressTick: base.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'harvest_crop', cropId: 'corn' },
    };
    // The grid factor is the zone's residual against the field mean (finding n:
    // the field q_day is not re-applied on top of the agronomy fold).
    const settle = (zoneQDay: number): FarmState => {
      const state: FarmState = {
        ...base,
        fields: [{ ...field, cropStand: stand }],
        gridQuality: {
          fields: {
            [field.id]: {
              qDay: 1,
              qDayByZone: { 'Z-01': zoneQDay },
              yearIndex: 0,
              day: 200,
              checksum: 'test',
            },
          },
        },
      };
      return applyCropWorkOrderCompletion(
        state,
        order,
        catalog.crops,
        { ...state.clock, phase: 'afternoon' },
        catalog.grainHandling,
      );
    };
    const healthy = settle(1);
    const degraded = settle(0.5);
    const healthyLot = healthy.inventory.at(-1);
    const degradedLot = degraded.inventory.at(-1);
    expect(healthyLot?.quantity ?? 0).toBeGreaterThan(
      degradedLot?.quantity ?? 0,
    );
    // NAV follows settlement because lot value is part of the inventory book.
    expect(healthyLot?.valueCents ?? 0).toBeGreaterThan(
      degradedLot?.valueCents ?? 0,
    );
  });
});

describe('P1 cache scoping and live checksum', () => {
  test('session worlds do not share cached means and commits invalidate both', () => {
    const first = allocFixtureField('a');
    const second = allocFixtureField('b');
    for (const field of [first, second]) {
      field.layers.nitrogenKgHa.fill(99);
    }
    const cacheA = createRollupCache('seed-a');
    const cacheB = createRollupCache('seed-b');
    const strips = [{ startRow: 0, startCol: 0, rows: 4, cols: 4 }];
    expect(cachedZoneMean(cacheA, first, 'nitrogenKgHa', 'z1', strips)).toBe(
      99,
    );
    expect(cachedZoneMean(cacheB, second, 'nitrogenKgHa', 'z1', strips)).toBe(
      99,
    );
    second.layers.nitrogenKgHa.fill(7);
    expect(cachedZoneMean(cacheB, second, 'nitrogenKgHa', 'z1', strips)).toBe(
      99,
    );
    const bumpsBefore = rollupCacheStats(cacheA).bumps;
    notifyZoneCommits(1);
    expect(rollupCacheStats(cacheA).bumps).toBe(bumpsBefore + 1);
    expect(cachedZoneMean(cacheB, second, 'nitrogenKgHa', 'z1', strips)).toBe(
      7,
    );
  });

  test('live checksum changes when rasters diverge', () => {
    const world = createGridWorld();
    const entry = ensureFieldGrid({
      seed: SEED,
      fieldId: 'F-CKS',
      widthM: 32,
      lengthM: 32,
      requestedCellM: 1,
      soils,
      world,
    });
    if (entry === undefined) throw new Error('grid not allocated');
    const before = gridLiveChecksum(world);
    entry.field.layers.moistureMm[0] =
      (entry.field.layers.moistureMm[0] ?? 0) + 1;
    const after = gridLiveChecksum(world);
    expect(after).not.toBe(before);
  });
});

function allocFixtureField(fieldId: string) {
  return allocFieldGrid(fieldId, 4, 4, 1, {
    nitrogenKgHa: 10,
    phosphorusKgHa: 5,
    potassiumKgHa: 5,
    ph: 7,
    organicMatterPct: 3,
    moistureMm: 20,
    fieldCapacityMm: 30,
    wiltingPointMm: 10,
  });
}

// @lat: [[persistence-formats#Persistence formats#Grid snapshots]]
describe('P1 persisted chunk deltas restore in replay', () => {
  test('grid_snapshot records expose snapshot/layer/dirty chunks and restore', () => {
    const state = seedOneZonedState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const world = createGridWorld();
    const entry = ensureFieldGrid({
      seed: SEED,
      fieldId: field.id,
      widthM: 64,
      lengthM: 64,
      requestedCellM: 1,
      soils,
      world,
    });
    entry.dirty.markAll();
    const record = snapshotFieldGrid(SEED, field.id, world);
    const store = openRunStore(':memory:');
    try {
      store.createRun(
        {
          runId: 'p1-grid-replay',
          seed: SEED,
          catalogHash: 'test',
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        state,
      );
      store.commitPhase(
        'p1-grid-replay',
        1,
        'night',
        3,
        {},
        { ...state, clock: { ...state.clock, ticks: state.clock.ticks + 1 } },
        [],
        () => [{ seed: SEED, record }],
      );
      const status = gridSnapshotStatus(store.db, 'p1-grid-replay');
      expect(status.snapshotId).toBeGreaterThan(0);
      expect(status.fields.length).toBeGreaterThan(0);
      expect(status.fields[0]?.layer).toBeDefined();
      expect(status.fields[0]?.dirtyChunkIds.length).toBeGreaterThan(0);
      const replay = restoreGridSnapshotsForReplay(store.db, 'p1-grid-replay');
      expect(replay.restored).toEqual([field.id]);
      const restored = gridEntryFor(SEED, field.id, replay.world);
      expect(restored?.checksum).toBe(record.checksum);
      expect(replay.checksum).toBe(gridLiveChecksum(replay.world));
    } finally {
      store.close();
    }
  });
});
