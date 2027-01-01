/** SQLite persistence helpers for run-scoped grid truth snapshots. */
import type { Database } from 'bun:sqlite';
import { canonicalStringify, sha256HexUtf8 } from '../core/canonical.ts';
import {
  cellsOfChunk,
  createGridRef,
  DirtyChunks,
  hashCells,
} from '../engine/spatial/grid.ts';
import {
  createGridWorld,
  decodeFieldDelta,
  encodeRecordFieldDelta,
  type GridChunkDelta,
  type GridFieldEntry,
  type GridSnapshotRecord,
  type GridTickSnapshot,
  type GridWorld,
  gridLiveChecksum,
  restoreFieldGrid,
} from '../engine/spatial/grid-tick.ts';
import {
  type GridSnapshot,
  gridSnapshotChecksumV2,
} from '../engine/spatial/io.ts';
import { LAYER_NAMES, type LayerName } from '../engine/spatial/layers.ts';
import { decodeJsonArtifact, PersistedDataError } from './persisted-json.ts';

// @lat: [[persistence-formats#Persistence formats#Grid snapshots]]
/** Wire record stored in `grid_snapshot`: base rasters + per-layer chunk deltas. */
export interface GridDeltaSnapshotRecord extends GridSnapshotRecord {
  readonly record: GridTickSnapshot & {
    readonly kind: 'grid-chunk-delta-v1';
    readonly deltas: readonly GridChunkDelta[];
  };
}

/** True when a loaded record uses the delta wire format. */
function isGridDeltaSnapshotRecord(
  snapshot: GridTickSnapshot,
): snapshot is GridDeltaSnapshotRecord['record'] {
  return (
    snapshot.kind === 'grid-chunk-delta-v1' && Array.isArray(snapshot.deltas)
  );
}

/**
 * Zeroes the cells of every dirty chunk in the stored base rasters. The chunk
 * deltas are authoritative for those cells, so keeping both copies stored the
 * same data twice (36.3 MB written against 11.6 MB of raw Float32 base).
 */
function pruneDirtyBaseLayers(
  record: GridSnapshotRecord['record'],
): Record<string, number[]> {
  const grid = createGridRef(
    record.fieldId,
    record.widthM,
    record.heightM,
    record.cellM as 1 | 5 | 10,
  );
  const dirty = new DirtyChunks(grid.chunks);
  dirty.restore(Uint8Array.from(record.dirtyBits));
  const dirtyCells: number[] = [];
  for (const chunkId of dirty.dirtyList()) {
    for (const cellIndex of cellsOfChunk(grid, chunkId)) {
      dirtyCells.push(cellIndex);
    }
  }
  if (dirtyCells.length === 0) return record.layers;
  const layers: Record<string, number[]> = {};
  for (const [layer, values] of Object.entries(record.layers)) {
    const pruned = [...values];
    for (const cellIndex of dirtyCells) pruned[cellIndex] = 0;
    layers[layer] = pruned;
  }
  return layers;
}

/** Persists grid records for one state snapshot. */
export function persistGridSnapshots(
  db: Database,
  runId: string,
  snapshotId: number,
  records: readonly GridSnapshotRecord[],
): void {
  const statement = db.prepare(
    'INSERT INTO grid_snapshot (snapshot_id, run_id, field_id, seed, record_json, record_hash) VALUES (?, ?, ?, ?, ?, ?)',
  );
  try {
    for (const { seed, record } of records) {
      const deltas = encodeAllLayerDeltas(record);
      const persisted: GridDeltaSnapshotRecord = {
        seed,
        record: {
          ...record,
          layers: pruneDirtyBaseLayers(record),
          kind: 'grid-chunk-delta-v1',
          deltas,
        },
      };
      const json = canonicalStringify(persisted);
      statement.run(
        snapshotId,
        runId,
        record.fieldId,
        seed,
        json,
        sha256HexUtf8(json),
      );
    }
  } finally {
    statement.finalize();
  }
}

/** Encodes every LAYER raster of one record as a dirty-chunk delta. */
function encodeAllLayerDeltas(
  record: GridSnapshotRecord['record'],
): readonly GridChunkDelta[] {
  return Object.keys(record.layers)
    .sort()
    .map((layer) =>
      encodeRecordFieldDelta(
        record,
        layer as Parameters<typeof encodeRecordFieldDelta>[1],
      ),
    );
}

/** Loads grid records attached to the newest snapshot. */
export function readLatestGridSnapshots(
  db: Database,
  runId: string,
): readonly GridSnapshotRecord[] {
  const snapshotId = latestStateSnapshotId(db, runId);
  if (snapshotId === null) return [];
  return readGridSnapshotsForSnapshot(db, runId, snapshotId);
}

/**
 * Loads the grid records stored for one specific state snapshot id. Returns an
 * empty list when that frame has no grid rows (the tick-0 opening frame has no
 * allocated grid; replay re-derives it deterministically from the seed).
 */
export function readGridSnapshotsForSnapshot(
  db: Database,
  runId: string,
  snapshotId: number,
): readonly GridSnapshotRecord[] {
  const read = db.prepare(
    'SELECT seed, record_json, record_hash FROM grid_snapshot WHERE snapshot_id = ? AND run_id = ? ORDER BY field_id',
  );
  let rows: { seed: string; record_json: string; record_hash: string }[];
  try {
    rows = read.all(snapshotId, runId) as typeof rows;
  } finally {
    read.finalize();
  }
  return rows.map((row) => {
    const persisted = decodeJsonArtifact(
      row.record_json,
      'grid snapshot record',
    ) as GridDeltaSnapshotRecord;
    if (sha256HexUtf8(canonicalStringify(persisted)) !== row.record_hash) {
      throw new PersistedDataError(
        'INVALID_PERSISTED_DATA',
        'grid snapshot record hash does not match its stored digest',
      );
    }
    return {
      seed: row.seed,
      record: persisted.record,
      recordHash: row.record_hash,
    };
  });
}

/** True when the given state snapshot id exists for this run. */
export function stateSnapshotExists(
  db: Database,
  runId: string,
  snapshotId: number,
): boolean {
  const statement = db.prepare(
    'SELECT 1 AS found FROM state_snapshot WHERE run_id = ? AND id = ?',
  );
  try {
    return statement.get(runId, snapshotId) !== null;
  } finally {
    statement.finalize();
  }
}

/** Snapshot id of the newest persisted state snapshot for a run. */
export function latestStateSnapshotId(
  db: Database,
  runId: string,
): number | null {
  const latest = db.prepare(
    'SELECT id FROM state_snapshot WHERE run_id = ? ORDER BY id DESC LIMIT 1',
  );
  try {
    const row = latest.get(runId) as { id: number } | null;
    return row?.id ?? null;
  } finally {
    latest.finalize();
  }
}

/** Public grid status for replay/observability: snapshot, layer, dirty chunks. */
export function gridSnapshotStatus(
  db: Database,
  runId: string,
): {
  readonly snapshotId: number | null;
  readonly fields: readonly {
    readonly fieldId: string;
    readonly seed: string;
    readonly layer: string;
    readonly dirtyChunkIds: readonly number[];
  }[];
  /** Chunk ids the last Night close wrote, per field (the Night dirty set is empty). */
  readonly closedChunkIds: Readonly<Record<string, readonly number[]>>;
} {
  const snapshotId = latestStateSnapshotId(db, runId);
  const records = readLatestGridSnapshots(db, runId);
  const closedChunkIds: Record<string, readonly number[]> = {};
  for (const { record } of records) {
    closedChunkIds[record.fieldId] = [...(record.lastNightClosedChunks ?? [])];
  }
  const fields = records.flatMap(({ seed, record }) => {
    const persisted = isGridDeltaSnapshotRecord(record) ? record : null;
    return (persisted?.deltas ?? []).map((delta) => ({
      fieldId: record.fieldId,
      seed,
      layer: delta.layer,
      dirtyChunkIds: [...delta.gridChunks],
    }));
  });
  return { snapshotId, fields, closedChunkIds };
}

/** Public `get_grid_status` seam: snapshot id, layer and dirty-chunk ids. */
export const getGridStatus = gridSnapshotStatus;

export function assertRestoredGridChecksum(
  record: GridTickSnapshot,
  layers: Readonly<Record<string, Readonly<Float32Array>>>,
): string {
  const overlaid: Record<string, number[]> = {};
  for (const name of LAYER_NAMES) {
    const raster = layers[name];
    overlaid[name] =
      raster === undefined ? (record.layers[name] ?? []) : Array.from(raster);
  }
  const snapshot: GridSnapshot = {
    version: 1,
    fieldId: record.fieldId,
    widthM: record.widthM,
    heightM: record.heightM,
    cellM: record.cellM,
    rows: record.rows,
    cols: record.cols,
    layers: overlaid,
    tickWeight: record.tickWeight,
    tickWeightThermal: record.tickWeightThermal,
    runningDayQ: record.runningDayQ,
    qDay: record.qDay,
    dirtyBits: record.dirtyBits,
    fieldCapacityMm: record.fieldCapacityMm,
    wiltingPointMm: record.wiltingPointMm,
    checksum: record.checksum,
    ...(record.checksumV2 === undefined
      ? {}
      : { checksumV2: record.checksumV2 }),
  };
  const computed = gridSnapshotChecksumV2(snapshot);
  if (record.checksumV2 !== undefined && computed !== record.checksumV2) {
    throw new PersistedDataError(
      'INVALID_PERSISTED_DATA',
      `grid snapshot ${record.fieldId} checksumV2 mismatch after delta overlay`,
    );
  }
  const grid = createGridRef(
    record.fieldId,
    record.widthM,
    record.heightM,
    record.cellM as 1 | 5 | 10,
  );
  const rasters = LAYER_NAMES.map((name) => {
    const raster = layers[name];
    if (raster !== undefined) return raster as Float32Array;
    return Float32Array.from(record.layers[name] ?? []);
  });
  if (
    rasters.every((raster) => raster.length === grid.cells) &&
    hashCells(grid, rasters) !== record.checksum
  ) {
    throw new PersistedDataError(
      'INVALID_PERSISTED_DATA',
      `grid snapshot ${record.fieldId} raster checksum mismatch after delta overlay`,
    );
  }
  return computed;
}

export interface GridSnapshotDeltaStats {
  readonly layers: number;
  readonly chunks: number;
  readonly cells: number;
}

export function gridSnapshotDeltaStats(
  record: GridTickSnapshot,
): GridSnapshotDeltaStats {
  const deltas = isGridDeltaSnapshotRecord(record) ? record.deltas : [];
  let chunks = 0;
  let cells = 0;
  for (const delta of deltas) {
    chunks += delta.gridChunks.length;
    for (const length of delta.chunkLens) cells += length;
  }
  return { layers: deltas.length, chunks, cells };
}

/**
 * Replay entry point: rebuilds live rasters from the newest persisted grid
 * records (base rasters restore allocations; chunk deltas re-apply the exact
 * dirty slices) into a fresh world. Returns that world plus its live checksum.
 */
export function restoreGridSnapshotsForReplay(
  db: Database,
  runId: string,
): RestoredGridSnapshot {
  const snapshotId = latestStateSnapshotId(db, runId);
  if (snapshotId === null) return restoreGridRecords([]);
  return restoreGridSnapshotsForSnapshot(db, runId, snapshotId);
}

/**
 * Rebuilds live rasters from the grid records stored for one state snapshot
 * id, verifying every record hash/checksumV2 and returning the whole-world
 * checksum. An opening frame with no grid rows restores an empty world.
 */
export function restoreGridSnapshotsForSnapshot(
  db: Database,
  runId: string,
  snapshotId: number,
): RestoredGridSnapshot {
  return restoreGridRecords(
    readGridSnapshotsForSnapshot(db, runId, snapshotId),
  );
}

export interface RestoredGridSnapshot {
  readonly world: ReturnType<typeof createGridWorld>;
  readonly checksum: string;
  readonly restored: readonly string[];
  readonly verifiedChecksums: Readonly<Record<string, string>>;
  readonly deltaStats: Readonly<Record<string, GridSnapshotDeltaStats>>;
  readonly recordCount: number;
}

/**
 * The single restore path for a persisted grid record: rebuilds the base
 * rasters, overlays every persisted chunk delta, and verifies the record's
 * raster digests over the reconstructed layers. Session resume
 * (`dispatcher.ts#createSession`) and replay
 * (`restoreGridSnapshotsForReplay`) both go through here so a delta-carrying
 * record can never restore base-only.
 */
export function restoreGridRecord(
  { seed, record }: GridSnapshotRecord,
  world: GridWorld,
): GridFieldEntry {
  return restoreGridRecordChecked({ seed, record }, world).entry;
}

function restoreGridRecordChecked(
  { seed, record }: GridSnapshotRecord,
  world: GridWorld,
): { readonly entry: GridFieldEntry; readonly verifiedChecksum: string } {
  const persisted = isGridDeltaSnapshotRecord(record) ? record : null;
  const entry = restoreFieldGrid(record, seed, world, {
    verifyChecksum: persisted === null,
  });
  for (const delta of persisted?.deltas ?? []) {
    const layer = entry.field.layers[delta.layer as LayerName];
    if (layer === undefined) {
      throw new PersistedDataError(
        'INVALID_PERSISTED_DATA',
        `grid snapshot ${record.fieldId} carries a delta for unknown layer ${delta.layer}`,
      );
    }
    layer.set(decodeFieldDelta(layer, entry.field.grid, delta));
  }
  const verifiedChecksum = assertRestoredGridChecksum(
    record,
    entry.field.layers,
  );
  return { entry, verifiedChecksum };
}

function restoreGridRecords(
  records: readonly GridSnapshotRecord[],
): RestoredGridSnapshot {
  const world = createGridWorld();
  const restored: string[] = [];
  const verifiedChecksums: Record<string, string> = {};
  const deltaStats: Record<string, GridSnapshotDeltaStats> = {};
  for (const snapshotRecord of records) {
    const { record } = snapshotRecord;
    const restoredRecord = restoreGridRecordChecked(snapshotRecord, world);
    verifiedChecksums[record.fieldId] = restoredRecord.verifiedChecksum;
    deltaStats[record.fieldId] = gridSnapshotDeltaStats(record);
    restored.push(record.fieldId);
  }
  return {
    world,
    checksum: gridLiveChecksum(world),
    restored,
    verifiedChecksums,
    deltaStats,
    recordCount: records.length,
  };
}
