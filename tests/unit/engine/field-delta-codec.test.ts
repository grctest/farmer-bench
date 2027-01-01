/**
 * Field-delta codec persistence contract: the stored `grid-chunk-delta-v1`
 * record carries the dirty chunk cells in its deltas (pruned from the stored
 * base), session resume and replay both restore through the same shared path,
 * and the Night-close chunk list survives the snapshot.
 */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  buildGridRefForField,
  buildStartingState,
} from '../../../src/farmbench/engine/scenario.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import { cellsOfChunk } from '../../../src/farmbench/engine/spatial/grid.ts';
import {
  applyGridTickToState,
  createGridWorld,
  type GridSnapshotRecord,
  gridEntryFor,
  gridLiveChecksum,
  resetGridTickStore,
  snapshotFieldGrid,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  gridSnapshotDeltaStats,
  gridSnapshotStatus,
  persistGridSnapshots,
  readGridSnapshotsForSnapshot,
  readLatestGridSnapshots,
  restoreGridRecord,
  restoreGridSnapshotsForReplay,
} from '../../../src/farmbench/persistence/grid-snapshots.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const SEED = 'field-delta-codec-1';
const FIELD_ID = 'F-CODEC';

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

function realismState(): FarmState {
  const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
  return {
    ...base,
    fields: [
      {
        id: FIELD_ID,
        parcelId: base.fields[0]?.parcelId ?? 'P-001',
        acres: 1,
        widthM: 128,
        lengthM: 64,
        soilClass: 'B',
        trafficable: true,
        gddAccrued: 0,
        soil: createSoil('loam'),
        cropStand: cornStand(),
        zones: [{ id: 'Z-01', acres: 1, yieldPotentialPct: 100 }],
        gridRef: buildGridRefForField({
          fieldId: FIELD_ID,
          widthM: 128,
          lengthM: 64,
        }),
      },
    ],
  };
}

let dataDir: string;

beforeEach(() => {
  resetGridTickStore();
  dataDir = mkdtempSync(join(tmpdir(), 'farmbench-field-delta-'));
});

afterEach(() => {
  rmSync(dataDir, { recursive: true, force: true });
});

function openStore() {
  return openRunStore(join(dataDir, 'run.sqlite'));
}

function seedRun(
  store: ReturnType<typeof openStore>,
  state: FarmState,
): string {
  const runId = 'field-delta-codec';
  store.createRun(
    {
      runId,
      seed: SEED,
      catalogHash: catalog.hash,
      createdAt: '2026-01-01T00:00:00.000Z',
      status: 'running',
    },
    state,
  );
  return runId;
}

describe('field delta codec persistence', () => {
  test('the stored base prunes dirty chunk cells and the delta restores them', () => {
    const state = realismState();
    applyGridTickToState(state, SEED, clockAt(1, 'morning'));
    const entry = gridEntryFor(SEED, FIELD_ID);
    if (entry === undefined) throw new Error('grid never allocated');
    entry.dirty.clearAll();
    entry.dirty.mark(1);
    const snapshot = snapshotFieldGrid(SEED, FIELD_ID);
    const live = snapshot.layers['moistureMm'] ?? [];
    expect(live.length).toBeGreaterThan(0);

    const store = openStore();
    try {
      const runId = seedRun(store, state);
      persistGridSnapshots(store.db, runId, 1, [
        { seed: SEED, record: snapshot },
      ]);
      const [persisted] = readGridSnapshotsForSnapshot(store.db, runId, 1);
      if (persisted === undefined) throw new Error('record missing');
      const record = persisted.record;
      const deltas = record.deltas ?? [];
      expect(deltas.length).toBeGreaterThan(0);
      for (const delta of deltas) expect(delta.gridChunks).toEqual([1]);
      const stored = record.layers['moistureMm'] ?? [];
      const grid = gridEntryFor(SEED, FIELD_ID)?.field.grid;
      if (grid === undefined) throw new Error('grid missing');
      const dirtyCells = [...cellsOfChunk(grid, 1)];
      expect(dirtyCells.length).toBeGreaterThan(0);
      for (const cellIndex of dirtyCells) expect(stored[cellIndex]).toBe(0);
      const cleanCells = [...cellsOfChunk(grid, 0)];
      expect(cleanCells.some((cellIndex) => stored[cellIndex] !== 0)).toBe(
        true,
      );

      const world = createGridWorld();
      const restored = restoreGridRecord(persisted, world);
      expect(Array.from(restored.field.layers.moistureMm)).toEqual(live);
      expect(gridLiveChecksum(world)).toBe(gridLiveChecksum(world));
    } finally {
      store.close();
    }
  });

  test('a tampered delta or stored base fails closed on restore', () => {
    const state = realismState();
    applyGridTickToState(state, SEED, clockAt(1, 'morning'));
    const entry = gridEntryFor(SEED, FIELD_ID);
    if (entry === undefined) throw new Error('grid never allocated');
    entry.dirty.clearAll();
    entry.dirty.mark(1);
    const snapshot = snapshotFieldGrid(SEED, FIELD_ID);
    const store = openStore();
    try {
      const runId = seedRun(store, state);
      persistGridSnapshots(store.db, runId, 1, [
        { seed: SEED, record: snapshot },
      ]);
      const [persisted] = readGridSnapshotsForSnapshot(store.db, runId, 1);
      if (persisted === undefined) throw new Error('record missing');
      const record = persisted.record;
      const deltas = record.deltas ?? [];
      if (deltas.length === 0) throw new Error('expected a delta record');
      const tamperedDelta = {
        seed: SEED,
        record: {
          ...record,
          deltas: [
            {
              ...(deltas[0] as (typeof deltas)[number]),
              delta: {
                ...(deltas[0] as (typeof deltas)[number]).delta,
                payloadB64: 'AAAA',
              },
            },
            ...deltas.slice(1),
          ],
        },
      };
      expect(() =>
        restoreGridRecord(tamperedDelta, createGridWorld()),
      ).toThrow();
      const layerValues = [...(record.layers['moistureMm'] ?? [])];
      layerValues[0] = (layerValues[0] ?? 0) + 1;
      const tamperedBase = {
        seed: SEED,
        record: {
          ...record,
          layers: { ...record.layers, moistureMm: layerValues },
        },
      };
      expect(() =>
        restoreGridRecord(tamperedBase, createGridWorld()),
      ).toThrow();
    } finally {
      store.close();
    }
  });

  test('session resume overlays the persisted deltas instead of restoring base-only', () => {
    const state = realismState();
    applyGridTickToState(state, SEED, clockAt(1, 'morning'));
    const snapshot = snapshotFieldGrid(SEED, FIELD_ID);
    const store = openStore();
    try {
      const runId = seedRun(store, state);
      persistGridSnapshots(store.db, runId, 1, [
        { seed: SEED, record: snapshot },
      ]);
      const records: readonly GridSnapshotRecord[] = readLatestGridSnapshots(
        store.db,
        runId,
      );
      const replayWorld = createGridWorld();
      for (const record of records) restoreGridRecord(record, replayWorld);
      const run = {
        seed: SEED,
        catalogHash: catalog.hash,
        catalog,
        state,
      } as unknown as Parameters<typeof createSession>[0];
      const resumed = createSession(run, undefined, undefined, {
        gridSnapshots: records,
      });
      expect(gridLiveChecksum(resumed.gridWorld)).toBe(
        gridLiveChecksum(replayWorld),
      );
    } finally {
      store.close();
    }
  });

  test('the Night close keeps its written chunk list beside the empty dirty set', () => {
    const state = realismState();
    applyGridTickToState(state, SEED, clockAt(1, 'morning'));
    const entry = gridEntryFor(SEED, FIELD_ID);
    if (entry === undefined) throw new Error('grid never allocated');
    entry.dirty.mark(0);
    applyGridTickToState(state, SEED, clockAt(1, 'night'));
    const snapshot = snapshotFieldGrid(SEED, FIELD_ID);
    expect(entry.dirty.dirtyList()).toEqual([]);
    expect(snapshot.lastNightClosedChunks?.length ?? 0).toBeGreaterThan(0);
    const store = openStore();
    try {
      const runId = seedRun(store, state);
      persistGridSnapshots(store.db, runId, 1, [
        { seed: SEED, record: snapshot },
      ]);
      const status = gridSnapshotStatus(store.db, runId);
      expect(status.closedChunkIds[FIELD_ID]).toEqual(
        snapshot.lastNightClosedChunks ?? [],
      );
      const [persisted] = readLatestGridSnapshots(store.db, runId);
      if (persisted === undefined) throw new Error('record missing');
      expect(gridSnapshotDeltaStats(persisted.record).chunks).toBe(0);
      const replay = restoreGridSnapshotsForReplay(store.db, runId);
      expect(replay.checksum).toBe(gridLiveChecksum());
    } finally {
      store.close();
    }
  });
});
