/** SQLite persistence helpers for run-scoped grid truth snapshots. */
import type { Database } from 'bun:sqlite';
import { canonicalStringify, sha256HexUtf8 } from '../core/canonical.ts';
import {
  createGridWorld,
  decodeFieldDelta,
  encodeRecordFieldDelta,
  type GridChunkDelta,
  type GridSnapshotRecord,
  type GridTickSnapshot,
  gridLiveChecksum,
  restoreFieldGrid,
} from '../engine/spatial/grid-tick.ts';
import {
  type GridSnapshot,
  gridSnapshotChecksumV2,
} from '../engine/spatial/io.ts';
import { LAYER_NAMES } from '../engine/spatial/layers.ts';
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
        record: { ...record, kind: 'grid-chunk-delta-v1', deltas },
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
  const { snapshotId } = latestGridSnapshotId(db, runId);
  if (snapshotId === null) return [];
  const read = db.prepare(
    'SELECT seed, record_json, record_hash FROM grid_snapshot WHERE snapshot_id = ? ORDER BY field_id',
  );
  let rows: { seed: string; record_json: string; record_hash: string }[];
  try {
    rows = read.all(snapshotId) as typeof rows;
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
    return { seed: row.seed, record: persisted.record };
  });
}

/** Snapshot id + run id of the newest persisted state snapshot. */
function latestGridSnapshotId(
  db: Database,
  runId: string,
): { readonly snapshotId: number | null } {
  const latest = db.prepare(
    'SELECT id FROM state_snapshot WHERE run_id = ? ORDER BY id DESC LIMIT 1',
  );
  try {
    const row = latest.get(runId) as { id: number } | null;
    return { snapshotId: row?.id ?? null };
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
} {
  const { snapshotId } = latestGridSnapshotId(db, runId);
  const fields = readLatestGridSnapshots(db, runId).flatMap(
    ({ seed, record }) => {
      const persisted = isGridDeltaSnapshotRecord(record) ? record : null;
      return (persisted?.deltas ?? []).map((delta) => ({
        fieldId: record.fieldId,
        seed,
        layer: delta.layer,
        dirtyChunkIds: [...delta.gridChunks],
      }));
    },
  );
  return { snapshotId, fields };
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
): {
  readonly world: ReturnType<typeof createGridWorld>;
  readonly checksum: string;
  readonly restored: readonly string[];
  readonly verifiedChecksums: Readonly<Record<string, string>>;
  readonly deltaStats: Readonly<Record<string, GridSnapshotDeltaStats>>;
} {
  const world = createGridWorld();
  const restored: string[] = [];
  const verifiedChecksums: Record<string, string> = {};
  const deltaStats: Record<string, GridSnapshotDeltaStats> = {};
  for (const { seed, record } of readLatestGridSnapshots(db, runId)) {
    const entry = restoreFieldGrid(record, seed, world);
    const persisted = isGridDeltaSnapshotRecord(record) ? record : null;
    for (const delta of persisted?.deltas ?? []) {
      const data = decodeFieldDelta(
        entry.field.layers[delta.layer],
        entry.field.grid,
        delta,
      );
      entry.field.layers[delta.layer].set(data);
    }
    verifiedChecksums[record.fieldId] = assertRestoredGridChecksum(
      record,
      entry.field.layers,
    );
    deltaStats[record.fieldId] = gridSnapshotDeltaStats(record);
    restored.push(record.fieldId);
  }
  return {
    world,
    checksum: gridLiveChecksum(world),
    restored,
    verifiedChecksums,
    deltaStats,
  };
}
