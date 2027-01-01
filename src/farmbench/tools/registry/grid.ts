/** Public grid observability tool: live geometry plus persisted snapshot truth. */
import type { Database } from 'bun:sqlite';
import { headlandAcres } from '../../engine/field-zones.ts';
import { attachRealismZonesForAcquiredField } from '../../engine/scenario.ts';
import {
  WORK_ORDER_MASK_CELL_CAP,
  WORK_ORDER_MASK_RUN_CAP,
  workOrderCoverageNote,
} from '../../engine/scheduler/work-orders.ts';
import { buildFieldGridRef } from '../../engine/spatial/field-grid-ref.ts';
import { gridGeometryFor } from '../../engine/spatial/grid.ts';
import {
  encodeFieldDelta,
  GRID_DAY_CLOSE_SAMPLES,
  GRID_ESTIMATE_LAYERS,
  type GridFieldEntry,
  gridEntryFor,
  gridFieldCropped,
  gridLiveChecksum,
  gridLiveChecksums,
  gridMemoryMBForEstimate,
  gridMoistureMean,
  gridShardParityForEntry,
  lastGridTickStats,
  zoneStripsForField,
} from '../../engine/spatial/grid-tick.ts';
import { DEFAULT_SENSITIVITIES } from '../../engine/spatial/kernels.ts';
import {
  DEFAULT_ADVANCED_LAYERS,
  type FieldGrid,
  fieldMean,
  fieldRollup,
  LAYER_NAMES,
  LAYER_UNITS,
  type LayerName,
  layerExtent,
  QUALITY_CHANNELS,
  QUALITY_LAYER,
  type QualityChannel,
  readCell,
} from '../../engine/spatial/layers.ts';
import {
  DEFAULT_MAX_GRID_MB,
  decideLOD,
} from '../../engine/spatial/parallel/lod.ts';
import {
  cachedFieldRollup,
  cachedZoneMean,
  cachedZoneQDayMean,
  rollupCacheStats,
  staleZoneMean,
} from '../../engine/spatial/parallel/rollup-cache.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { paginate, pagingError } from '../../engine/zone-observability.ts';
import {
  getGridStatus,
  latestStateSnapshotId,
  readGridSnapshotsForSnapshot,
  readLatestGridSnapshots,
  restoreGridSnapshotsForSnapshot,
  stateSnapshotExists,
} from '../../persistence/grid-snapshots.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

// @lat: [[tool-plumbing#Tool plumbing#Grid observability tool]]
export interface GridToolContext extends ToolInvocationContext {
  readonly db?: Database;
  readonly runId?: string;
}

function readCursorLimit(input: Record<string, unknown>): {
  cursor: number;
  limit: number;
} {
  const cursor =
    typeof input['cursor'] === 'number'
      ? input['cursor']
      : typeof input['offset'] === 'number'
        ? (input['offset'] as number)
        : 0;
  const limit =
    typeof input['limit'] === 'number' ? (input['limit'] as number) : 25;
  return { cursor, limit };
}

/** Live dirty-chunk delta summary per field, from the cheap field-level codec. */
function liveFieldDeltas(gridContext: GridToolContext | undefined): readonly {
  readonly fieldId: string;
  readonly layer: string;
  readonly dirtyChunks: number;
  readonly deltaChecksum: string;
  readonly cellsPerChunk: number;
}[] {
  const world = gridContext?.gridWorld;
  if (world === undefined) return [];
  const rows: {
    fieldId: string;
    layer: string;
    dirtyChunks: number;
    deltaChecksum: string;
    cellsPerChunk: number;
  }[] = [];
  for (const entry of world.store.values()) {
    const delta = encodeFieldDelta(
      entry.seed,
      entry.field.grid.fieldId,
      'moistureMm',
      world,
    );
    rows.push({
      fieldId: entry.field.grid.fieldId,
      layer: delta.layer,
      dirtyChunks: delta.gridChunks.length,
      deltaChecksum: delta.delta.checksum,
      cellsPerChunk: delta.cellsPerChunk,
    });
  }
  return rows.sort((left, right) =>
    left.fieldId < right.fieldId ? -1 : left.fieldId > right.fieldId ? 1 : 0,
  );
}

/** Bounded copy of the engine's day-close receipt (never per-cell arrays). */
function dayCloseSummary(entry: GridFieldEntry): unknown {
  const receipt = entry.lastDayClose;
  if (receipt === null) return null;
  const round = (value: number): number => Math.round(value * 1000) / 1000;
  return {
    cellsClosed: receipt.cellsClosed,
    channels: receipt.channels.map((channel) => ({
      id: channel.id,
      mean: round(channel.mean),
    })),
    channelsByZone: Object.fromEntries(
      Object.entries(receipt.channelsByZone ?? {}).map(([zoneId, channels]) => [
        zoneId,
        Object.fromEntries(
          Object.entries(channels).map(([id, mean]) => [id, round(mean)]),
        ),
      ]),
    ),
    thermalFallbackCells: receipt.thermalFallbackCells,
    gddWeight: round(receipt.gddWeight),
    zeroGdd: receipt.zeroGdd,
    etMm: round(receipt.etMm),
    precipMm: round(receipt.precipMm),
    sampledCells: receipt.sampledCells
      .slice(0, GRID_DAY_CLOSE_SAMPLES)
      .map((cell) => ({
        cellIndex: cell.cellIndex,
        qDay: round(cell.qDay),
        thermalFallback: cell.thermalFallback,
        channels: Object.fromEntries(
          Object.entries(cell.channels).map(([id, value]) => [
            id,
            round(value),
          ]),
        ),
      })),
  };
}

/** Bounded strip geometry published by `get_grid_status` regardless of raster allocation. */
function stripGeometryFor(
  geometry: { readonly rows: number; readonly cols: number },
  fieldAcres: number,
  zones: readonly { readonly id: string; readonly acres: number }[],
): {
  readonly zones: Readonly<
    Record<
      string,
      readonly {
        readonly startRow: number;
        readonly startCol: number;
        readonly rows: number;
        readonly cols: number;
        readonly coveredCells: number;
      }[]
    >
  >;
  readonly headlandRows: number;
  readonly headlandAcres: number;
} {
  const strips = zoneStripsForField({ grid: geometry }, fieldAcres, zones);
  const zoneStrips = Object.fromEntries(
    zones.map((zone) => [
      zone.id,
      (strips[zone.id] ?? []).map((strip) => ({
        startRow: strip.startRow,
        startCol: strip.startCol,
        rows: strip.rows,
        cols: strip.cols,
        coveredCells: strip.rows * strip.cols,
      })),
    ]),
  );
  const coveredRows = Object.values(zoneStrips)
    .flat()
    .reduce((sum, strip) => sum + strip.rows, 0);
  return {
    zones: zoneStrips,
    headlandRows: geometry.rows - coveredRows,
    headlandAcres: headlandAcres(fieldAcres, zones),
  };
}

const roundGridStat = (value: number): number =>
  Math.round(value * 1000) / 1000;

function meanOf(data: Float32Array): number {
  if (data.length === 0) return 0;
  let sum = 0;
  for (let index = 0; index < data.length; index += 1) sum += data[index] ?? 0;
  return sum / data.length;
}

/**
 * Declared layer inventory: one row per `LAYER_NAMES` entry with its unit and
 * `advanced`/`seed-only` status from the engine's single source of truth
 * (`LAYER_UNITS`, `DEFAULT_ADVANCED_LAYERS`), so the agent surface and the
 * dashboard `spatialView` label the same layers the same way. Raster stats
 * (mean/min/max over the field) are null until the first tick allocates.
 */
function layerInventoryRows(field: FieldGrid | undefined): readonly {
  readonly name: LayerName;
  readonly unit: string;
  readonly status: 'advanced' | 'seed-only';
  readonly allocated: boolean;
  readonly mean: number | null;
  readonly min: number | null;
  readonly max: number | null;
}[] {
  return LAYER_NAMES.map((name) => {
    const status = DEFAULT_ADVANCED_LAYERS.includes(name)
      ? ('advanced' as const)
      : ('seed-only' as const);
    const data = field?.layers[name];
    if (field === undefined || !(data instanceof Float32Array)) {
      return {
        name,
        unit: LAYER_UNITS[name],
        status,
        allocated: false,
        mean: null,
        min: null,
        max: null,
      };
    }
    const extent = layerExtent(data);
    return {
      name,
      unit: LAYER_UNITS[name],
      status,
      allocated: true,
      mean: roundGridStat(fieldMean(field, name)),
      min: roundGridStat(extent.min),
      max: roundGridStat(extent.max),
    };
  });
}

/**
 * Declared quality-channel inventory: id, target `q*` layer and the close
 * weight from `DEFAULT_SENSITIVITIES`, plus the running-day accumulator mean
 * (zero after a Night reset) so an agent can see the channels accumulate.
 */
function qualityChannelRows(field: FieldGrid | undefined): readonly {
  readonly id: QualityChannel;
  readonly layer: LayerName;
  readonly weight: number;
  readonly runningDayMean: number | null;
}[] {
  return QUALITY_CHANNELS.map((id) => ({
    id,
    layer: QUALITY_LAYER[id],
    weight: DEFAULT_SENSITIVITIES[id] ?? 0,
    runningDayMean:
      field === undefined ? null : roundGridStat(meanOf(field.runningDayQ[id])),
  }));
}

/**
 * Bounded cell sample over every raster layer through the engine's `readCell`,
 * so a seed-only layer can be read at a cell without dumping the whole grid.
 */
function cellSamplesFor(field: FieldGrid): readonly unknown[] {
  const cells = field.grid.cells;
  if (cells <= 0) return [];
  const indices = [...new Set([0, Math.floor(cells / 2), cells - 1])];
  return indices.map((cellIndex) => ({
    cellIndex,
    layers: Object.fromEntries(
      Object.entries(readCell(field, cellIndex)).map(([name, value]) => [
        name,
        Math.round(value * 1_000_000) / 1_000_000,
      ]),
    ),
  }));
}

/**
 * Night-close gate for one field: `no-live-crop` when no stand is planted,
 * `no-night-closed-yet` before the first Night tick, `clean-chunks` when the
 * crop is live but the Night close had no dirty cells to close.
 */
function gridCloseSkippedReason(
  field: FarmState['fields'][number],
  entry: GridFieldEntry,
): string | null {
  if (!gridFieldCropped(field)) return 'no-live-crop';
  if (entry.lastNightClosed === null) return 'no-night-closed-yet';
  if ((entry.lastDayClose?.cellsClosed ?? 0) === 0) return 'clean-chunks';
  return null;
}

/** Bounded min/mean/max of one persisted snapshot layer (base rasters). */
function snapshotLayerStats(
  layers: Readonly<Record<string, readonly number[]>>,
  layer: string,
): {
  readonly mean: number;
  readonly min: number;
  readonly max: number;
} | null {
  const values = layers[layer];
  if (values === undefined || values.length === 0) return null;
  let sum = 0;
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    sum += value;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return {
    mean: roundGridStat(sum / values.length),
    min: roundGridStat(min),
    max: roundGridStat(max),
  };
}

function liveGridSummary(
  field: FarmState['fields'][number],
  context: ToolInvocationContext | undefined,
  liveChecksums: {
    readonly world: string | null;
    readonly field: string | null;
  },
  state: FarmState,
): unknown {
  if (
    context?.gridWorld === undefined ||
    context.seed === undefined ||
    context.rollupCache === undefined
  ) {
    return null;
  }
  const world = context.gridWorld;
  const cache = context.rollupCache as NonNullable<typeof context.rollupCache>;
  const entry = gridEntryFor(context.seed, field.id, world);
  if (entry === undefined) {
    // No raster is allocated until the first tick; publish the read-only LOD
    // preview so orientation still shows the projected cellM and memory.
    if (field.gridRef === undefined) return null;
    const maxGridMB = field.gridMaxMB ?? DEFAULT_MAX_GRID_MB;
    const preview = decideLOD({
      base1mCells: gridGeometryFor(field.widthM, field.lengthM, 1).cells,
      layers: GRID_ESTIMATE_LAYERS,
      requestedCellM: field.gridRef.cellM,
      maxGridMB,
      widthM: field.widthM,
      heightM: field.lengthM,
    });
    const previewGeometry = gridGeometryFor(
      field.widthM,
      field.lengthM,
      preview.cellM,
    );
    const previewZones = (field.zones ?? []).map((zone) => ({
      id: zone.id,
      acres: zone.acres,
    }));
    const previewCacheStats = rollupCacheStats(cache);
    return {
      allocated: false,
      seed: context.seed,
      worldScope: cache.scope,
      cellM: null,
      checksum: null,
      liveChecksum: liveChecksums.world,
      fieldLiveChecksum: null,
      moistureMm: null,
      zoneMoistureMm: {},
      zoneRasters: {},
      fieldMoistureMm: null,
      staleZoneMoistureMm: {},
      lastNightClosed: null,
      weatherByZone: null,
      dayClose: null,
      qualityByZone: {},
      // The declared inventory is published before the first tick: names,
      // units and advanced/seed-only status, with raster stats left null
      // until the grid is allocated.
      layers: layerInventoryRows(undefined),
      qualityChannels: qualityChannelRows(undefined),
      cellSamples: [],
      cropped: gridFieldCropped(field),
      closeSkippedReason: 'unallocated',
      gridQualitySettled: false,
      lod: {
        ladder: [1, 5, 10],
        preview: true,
        degraded: preview.degraded,
        warning: preview.warning,
        phase: null,
        estMB: preview.estMB,
        cells: preview.estCells,
        estimateLayers: GRID_ESTIMATE_LAYERS,
        namedLayers: LAYER_NAMES.length + QUALITY_CHANNELS.length,
        allocatedArrays: null,
        chunks: previewGeometry.chunks,
        dirtyBefore: null,
        dirtyClosed: null,
        fieldQDay: null,
        qDayByZone: {},
        nutrientQByZone: {},
        qDayMinByZone: null,
        qDayMaxByZone: null,
        tickChecksum: null,
      },
      // The world/cache identity is published before the first tick so a
      // session can prove which world it owns while orienting.
      cache: {
        scope: cache.scope,
        ...previewCacheStats,
      },
      // Strip geometry is derived from the persisted grid ref + zone acres,
      // so an agent sees per-zone row ranges before the first tick allocates
      // the raster.
      strips: stripGeometryFor(
        {
          rows: field.gridRef.heightCells,
          cols: field.gridRef.widthCells,
        },
        field.acres,
        previewZones,
      ),
    };
  }
  const zones = (field.zones ?? []).map((zone) => ({
    id: zone.id,
    acres: zone.acres,
  }));
  const strips = zoneStripsForField(entry.field, field.acres, zones);
  const stripGeometry = stripGeometryFor(entry.field.grid, field.acres, zones);
  const zoneMoistureMm = Object.fromEntries(
    zones.map((zone) => [
      zone.id,
      cachedZoneMean(
        cache,
        entry.field,
        'moistureMm',
        zone.id,
        strips[zone.id] ?? [],
      ),
    ]),
  );
  const zoneRasters = Object.fromEntries(
    zones.map((zone) => [
      zone.id,
      {
        nitrogenKgHa: cachedZoneMean(
          cache,
          entry.field,
          'nitrogenKgHa',
          zone.id,
          strips[zone.id] ?? [],
        ),
        phosphorusKgHa: cachedZoneMean(
          cache,
          entry.field,
          'phosphorusKgHa',
          zone.id,
          strips[zone.id] ?? [],
        ),
        potassiumKgHa: cachedZoneMean(
          cache,
          entry.field,
          'potassiumKgHa',
          zone.id,
          strips[zone.id] ?? [],
        ),
        sprayDeposit: cachedZoneMean(
          cache,
          entry.field,
          'sprayDeposit',
          zone.id,
          strips[zone.id] ?? [],
        ),
        damage01: cachedZoneMean(
          cache,
          entry.field,
          'damage01',
          zone.id,
          strips[zone.id] ?? [],
        ),
      },
    ]),
  );
  const stats = lastGridTickStats(world).find(
    (stat) => stat.fieldId === field.id,
  );
  const settled = state.gridQuality?.fields[field.id];
  const cacheStats = rollupCacheStats(cache);
  const rollupZones = zones.map((zone) => ({
    zoneId: zone.id,
    acres: zone.acres,
    strips: strips[zone.id] ?? [],
  }));
  const fieldMoistureMm = cachedFieldRollup(
    cache,
    entry.field,
    'moistureMm',
    rollupZones,
  );
  const staleZoneMoistureMm = Object.fromEntries(
    zones.map((zone) => {
      const stale = staleZoneMean(
        cache,
        entry.field,
        'moistureMm',
        zone.id,
        strips[zone.id] ?? [],
      );
      return [zone.id, stale ?? null];
    }),
  );
  // Cached q_day zone means at the current dirty-version: the quality reader
  // goes through the same version-scoped memo as the moisture means, so a
  // dirty Night close (which bumps the version before the close) forces a
  // recompute instead of returning a pre-close mean.
  const cachedQDayByZone = Object.fromEntries(
    zones.map((zone) => [
      zone.id,
      cachedZoneQDayMean(cache, entry.field, zone.id, strips[zone.id] ?? []),
    ]),
  );
  const cachedFieldQDay =
    zones.length === 0
      ? null
      : fieldRollup(
          zones.map((zone) => cachedQDayByZone[zone.id] ?? 1),
          zones.map((zone) => zone.acres),
        );
  // The cached readout must equal the settled close: a mismatch would mean a
  // stale memo survived a dirty tick.
  const qDayCacheCoherent =
    settled === undefined
      ? null
      : zones.every((zone) => {
          const cached = cachedQDayByZone[zone.id];
          const settledZone = settled.qDayByZone[zone.id];
          return (
            typeof cached === 'number' &&
            settledZone !== undefined &&
            Math.round(cached * 1e6) / 1e6 === settledZone
          );
        });
  return {
    allocated: true,
    seed: context.seed,
    worldScope: cache.scope,
    cellM: entry.cellM,
    checksum: entry.checksum,
    liveChecksum: liveChecksums.world,
    fieldLiveChecksum: liveChecksums.field,
    moistureMm: gridMoistureMean(context.seed, field.id, world),
    // Full declared inventory (18 SoA layers + 6 quality channels) with live
    // statistics so an agent can verify every layer is allocated, see which
    // ones the default tick advances, and attribute a checksum change.
    layers: layerInventoryRows(entry.field),
    qualityChannels: qualityChannelRows(entry.field),
    cellSamples: cellSamplesFor(entry.field),
    cropped: gridFieldCropped(field),
    closeSkippedReason: gridCloseSkippedReason(field, entry),
    gridQualitySettled: settled !== undefined,
    zoneMoistureMm,
    zoneRasters,
    fieldMoistureMm,
    staleZoneMoistureMm,
    cachedQDayByZone,
    cachedFieldQDay,
    qDayCacheCoherent,
    lastNightClosed: entry.lastNightClosed,
    // Bounded per-zone cell-weather summary from the last Night close, never
    // a per-cell raster dump.
    weatherByZone: settled?.weatherByZone ?? null,
    // Bounded day-close receipt: channel means, zero-GDD count and a few
    // sampled cells, so the fallback is verifiable from the tool surface.
    dayClose: dayCloseSummary(entry),
    // Per-zone channel means + spatial q_day range from the same close.
    qualityByZone: Object.fromEntries(
      Object.keys(settled?.qDayByZone ?? {}).map((zoneId) => [
        zoneId,
        {
          qDay: settled?.qDayByZone[zoneId] ?? null,
          qDayMin: settled?.qDayMinByZone?.[zoneId] ?? null,
          qDayMax: settled?.qDayMaxByZone?.[zoneId] ?? null,
          nutrientQ: settled?.nutrientQByZone?.[zoneId] ?? null,
          channels: entry.lastDayClose?.channelsByZone?.[zoneId] ?? null,
        },
      ]),
    ),
    lod: {
      ladder: [1, 5, 10],
      degraded: stats?.lodDegraded ?? entry.lodWarning !== null,
      warning: entry.lodWarning,
      phase: stats?.phase ?? null,
      estMB: gridMemoryMBForEstimate(
        entry.field.grid.rows * entry.field.grid.cols,
        entry.field,
      ),
      cells: stats?.cells ?? entry.field.grid.rows * entry.field.grid.cols,
      // Estimate vs. named-inventory reconciliation: 29 allocated cell arrays
      // (18 layers + 6 accumulators + 2 weights + qDay + 2 thermal fallback)
      // versus 24 named logical layers/channels.
      estimateLayers: GRID_ESTIMATE_LAYERS,
      namedLayers: LAYER_NAMES.length + QUALITY_CHANNELS.length,
      allocatedArrays: GRID_ESTIMATE_LAYERS,
      chunks: stats?.chunks ?? null,
      dirtyBefore: stats?.dirtyBefore ?? null,
      dirtyClosed: stats?.dirtyClosed ?? null,
      // Prefer the settled Night-close seam: the M/A/E tick stats reset to
      // `fieldQDay: 1` / `qDayByZone: {}` and must not shadow settled truth.
      fieldQDay: settled?.qDay ?? stats?.fieldQDay ?? null,
      qDayByZone: settled?.qDayByZone ?? stats?.qDayByZone ?? {},
      nutrientQByZone: settled?.nutrientQByZone ?? stats?.nutrientQByZone ?? {},
      qDayMinByZone: settled?.qDayMinByZone ?? null,
      qDayMaxByZone: settled?.qDayMaxByZone ?? null,
      tickChecksum: stats?.checksum ?? null,
    },
    cache: {
      scope: cache.scope,
      ...cacheStats,
    },
    strips: stripGeometry,
  };
}

/** Settled grid quality seam published on the grid tool (never the tick placeholder). */
function settledQualitySummary(state: FarmState, fieldId: string): unknown {
  const fieldQuality = state.gridQuality?.fields[fieldId];
  if (fieldQuality === undefined) return null;
  return {
    qDay: fieldQuality.qDay,
    qDayByZone: fieldQuality.qDayByZone,
    qDayMinByZone: fieldQuality.qDayMinByZone ?? null,
    qDayMaxByZone: fieldQuality.qDayMaxByZone ?? null,
    nutrientQByZone: fieldQuality.nutrientQByZone ?? null,
    weatherByZone: fieldQuality.weatherByZone ?? null,
    seasonQDay: fieldQuality.seasonQDay ?? null,
    seasonQDayByZone: fieldQuality.seasonQDayByZone ?? {},
    seasonDays: fieldQuality.seasonDays ?? 0,
    yearIndex: fieldQuality.yearIndex,
    day: fieldQuality.day,
    burn: fieldQuality.burn ?? null,
  };
}

export const gridToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 1.69,
    tool: {
      name: 'get_shard_parity',
      domain: 'observe',
      action: 'get_shard_parity',
      phase: '*',
      readOnly: true,
      description:
        'Read-only sharded-reduction parity per field: compares the single-threaded reference night-close reduction against the inline 4-shard reduction over the field interleaved layer raster. Publishes canonical 6dp checksums and the pass flag, plus exact-bit and digest diagnostics. Never mutates state.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const fields =
          fieldId.length > 0
            ? state.fields.filter((field) => field.id === fieldId)
            : state.fields;
        if (fields.length === 0) {
          return { state, code: 'UNKNOWN_ID', data: { fieldId } };
        }
        const gridContext = context as GridToolContext | undefined;
        const rows = fields.map((field) => {
          const entry =
            gridContext?.gridWorld === undefined ||
            gridContext.seed === undefined
              ? undefined
              : gridEntryFor(gridContext.seed, field.id, gridContext.gridWorld);
          return {
            fieldId: field.id,
            shardParity:
              entry === undefined
                ? null
                : gridShardParityForEntry(entry, field.id),
          };
        });
        return { state, code: 'OK', data: { parities: rows } };
      },
    },
  },
  {
    order: 1.7,
    tool: {
      name: 'get_grid_status',
      domain: 'observe',
      action: 'get_grid_status',
      phase: '*',
      readOnly: true,
      description:
        'Grid geometry, live LOD/checksum/cache telemetry and work-order coverage per field, with the settled Night-close quality seam (qDay, qDayByZone, seasonal mean and the bounded burn receipt: burnedCells, floorCells, worstFactor per zone), plus the persisted snapshot id, layer, delta checksum, per-layer mean/min/max and dirty-chunk ids when a run store is attached. Each field row also carries the persisted `recordHash` (canonical SHA-256 of the stored wire record), `snapshotChecksumV2` (digest over the full raster that the per-layer chunk deltas restore) and `lastNightClosedChunkIds` (the chunks the last Night close wrote, since the close clears the dirty set). liveGrid publishes the full declared inventory: 18 `layers` rows (name, unit, mean, min, max, status advanced|seed-only, allocated) and 6 `qualityChannels` rows (id, target layer, close weight, runningDayMean), a bounded `cellSamples` read of every layer at 3 cells, `fieldLiveChecksum` beside the world `liveChecksum`, and `cropped`/`closeSkippedReason`/`gridQualitySettled` so a fallow Night skip is distinguishable from a missing tick. liveGrid also publishes a bounded dayClose receipt (cellsClosed, six channel means, channelsByZone, thermalFallbackCells, gddWeight, zeroGdd, a few sampled cells) plus qualityByZone (per-zone qDay range, nutrientQ and channel means), so the zero-GDD thermal fallback is verifiable from the tool surface without any cell arrays. Publishes the coverageCaps block (WORK_ORDER_MASK_RUN_CAP 512 merged runs, WORK_ORDER_MASK_CELL_CAP 100000 cells) and each order coverageNote. Never dumps the full raster. Wall cost: the default 1 m F-001 raster is 161,800 cells and a full day of ticks costs seconds; configure_field_grid can request cellM 5/10 or a lower maxGridMB to trade fidelity for a cheaper day loop.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const err = pagingError(
          input['cursor'] ?? input['offset'],
          input['limit'],
        );
        if (err !== null) {
          return {
            state,
            code: err === 'BATCH_TOO_LARGE' ? 'BATCH_TOO_LARGE' : err,
            data: { reason: 'cursor/limit invalid or limit > 25' },
          };
        }
        const { cursor, limit } = readCursorLimit(input);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const fields =
          fieldId.length > 0
            ? state.fields.filter((field) => field.id === fieldId)
            : state.fields;
        if (fields.length === 0) {
          return { state, code: 'UNKNOWN_ID', data: { fieldId } };
        }
        const gridContext = context as GridToolContext | undefined;
        const deltaChecksums = new Map<string, string>();
        const snapshotLayerMeans = new Map<
          string,
          { readonly mean: number; readonly min: number; readonly max: number }
        >();
        const recordHashes = new Map<string, string>();
        const snapshotChecksumsV2 = new Map<string, string>();
        const lastNightClosedChunks = new Map<string, readonly number[]>();
        const snapshot =
          gridContext?.db === undefined || gridContext.runId === undefined
            ? null
            : getGridStatus(gridContext.db, gridContext.runId);
        if (snapshot !== null && gridContext !== undefined) {
          const records = readLatestGridSnapshots(
            gridContext.db as NonNullable<GridToolContext['db']>,
            gridContext.runId as string,
          );
          for (const { record, recordHash } of records) {
            if (recordHash !== undefined) {
              recordHashes.set(record.fieldId, recordHash);
            }
            if (record.checksumV2 !== undefined) {
              snapshotChecksumsV2.set(record.fieldId, record.checksumV2);
            }
            lastNightClosedChunks.set(
              record.fieldId,
              record.lastNightClosedChunks ?? [],
            );
            for (const delta of record.deltas ?? []) {
              deltaChecksums.set(
                `${record.fieldId}|${delta.layer}`,
                delta.delta.checksum,
              );
            }
            for (const layer of LAYER_NAMES) {
              const stats = snapshotLayerStats(record.layers, layer);
              if (stats !== null) {
                snapshotLayerMeans.set(`${record.fieldId}|${layer}`, stats);
              }
            }
          }
        }
        // One pass over the world: the whole-world checksum plus a per-field
        // digest, so a change is attributable when a run has several fields.
        const liveChecksums =
          gridContext?.gridWorld === undefined
            ? { world: null, fields: {} as Record<string, string> }
            : gridLiveChecksums(gridContext.gridWorld);
        const rows = fields.map((field) => {
          const gridRef = field.gridRef as
            | {
                readonly cellM: number;
                readonly widthCells: number;
                readonly heightCells: number;
                readonly chunkCells: number;
              }
            | undefined;
          const orders = state.workOrders.filter(
            (workOrder) => workOrder.fieldId === field.id,
          );
          const dirtyZones = [
            ...new Set(
              orders.flatMap((order) => {
                const zoneProgress = order.zoneProgress;
                return zoneProgress === undefined
                  ? []
                  : Object.entries(zoneProgress)
                      .filter(
                        ([, progressPct]) =>
                          progressPct > 0 && progressPct < 100,
                      )
                      .map(([zoneId]) => zoneId);
              }),
            ),
          ];
          const parityEntry =
            gridContext?.gridWorld === undefined ||
            gridContext.seed === undefined
              ? undefined
              : gridEntryFor(gridContext.seed, field.id, gridContext.gridWorld);
          return {
            fieldId: field.id,
            grid: gridRef ?? null,
            liveGrid: liveGridSummary(
              field,
              context,
              {
                world: liveChecksums.world,
                field: liveChecksums.fields[field.id] ?? null,
              },
              state,
            ),
            // Sharded-reduction parity over the live interleaved layer raster:
            // canonical 6dp checksum identity decides `pass`, exact bits and
            // digests are published diagnostics.
            shardParity:
              parityEntry === undefined
                ? null
                : gridShardParityForEntry(parityEntry, field.id),
            quality: settledQualitySummary(state, field.id),
            activeOrders: orders
              .filter(
                (workOrder) =>
                  workOrder.status !== 'complete' &&
                  workOrder.status !== 'cancelled',
              )
              .map((workOrder) => ({
                id: workOrder.id,
                operation: workOrder.operation,
                status: workOrder.status,
                progressPct: workOrder.progressPct,
                ...(() => {
                  const coverageNote = workOrderCoverageNote(workOrder);
                  return coverageNote === undefined ? {} : { coverageNote };
                })(),
              })),
            dirtyZones,
            snapshotLayers:
              snapshot?.fields
                .filter((entry) => entry.fieldId === field.id)
                .map((entry) => {
                  const stats =
                    snapshotLayerMeans.get(`${field.id}|${entry.layer}`) ??
                    null;
                  return {
                    snapshotId: snapshot.snapshotId,
                    layer: entry.layer,
                    mean: stats?.mean ?? null,
                    min: stats?.min ?? null,
                    max: stats?.max ?? null,
                    deltaChecksum:
                      deltaChecksums.get(`${field.id}|${entry.layer}`) ?? null,
                    dirtyChunkIds: [...entry.dirtyChunkIds],
                  };
                }) ?? [],
            // Persisted-record identity + the chunks the last Night close wrote:
            // the Night snapshot's dirty set is empty because the close clears it.
            recordHash: recordHashes.get(field.id) ?? null,
            snapshotChecksumV2: snapshotChecksumsV2.get(field.id) ?? null,
            lastNightClosedChunkIds: [
              ...(lastNightClosedChunks.get(field.id) ?? []),
            ],
          };
        });
        const page = paginate(rows, cursor, limit);
        return {
          state,
          code: 'OK',
          data: {
            grids: page.rows,
            total: page.total,
            nextCursor: page.nextCursor,
            snapshotId: snapshot?.snapshotId ?? null,
            coverageCaps: {
              runCap: WORK_ORDER_MASK_RUN_CAP,
              cellCap: WORK_ORDER_MASK_CELL_CAP,
              resolutionsM: [1, 5, 10],
            },
          },
        };
      },
    },
  },
  {
    order: 1.71,
    tool: {
      name: 'verify_grid_replay',
      domain: 'observe',
      action: 'verify_grid_replay',
      phase: '*',
      readOnly: true,
      description:
        'Read-only persisted grid replay verification: restores the grid records stored for the newest state snapshot (or an explicit snapshotId), re-verifies each field record hash and checksumV2, recomputes the whole-world checksum, compares it with the live session grid world, and reports live dirty-chunk delta summaries. Requires an attached run store. The tick-0 opening frame has no persisted grid and replay re-derives it from the seed. Never mutates state.',
      inputSchema: schemaWithExtraArgs('verify_grid_replay', 'observe', {
        snapshotId: {
          type: 'integer',
          minimum: 1,
          description:
            'State snapshot id to verify; defaults to the newest committed snapshot.',
        },
        snapshot_id: {
          type: 'integer',
          minimum: 1,
          description: 'Snake-case alias of snapshotId.',
        },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const gridContext = context as GridToolContext | undefined;
        const liveChecksum =
          gridContext?.gridWorld === undefined
            ? null
            : gridLiveChecksum(gridContext.gridWorld);
        const liveDeltas = liveFieldDeltas(gridContext);
        if (gridContext?.db === undefined || gridContext.runId === undefined) {
          return {
            state,
            code: 'OK',
            data: {
              persisted: false,
              verified: false,
              snapshotId: null,
              liveChecksum,
              liveDeltas,
              reason: 'no persisted run store is attached to this session',
              enablingTool: 'get_grid_status',
            },
          };
        }
        const db = gridContext.db;
        const runId = gridContext.runId;
        const rawSnapshotId = input['snapshotId'] ?? input['snapshot_id'];
        if (
          rawSnapshotId !== undefined &&
          (typeof rawSnapshotId !== 'number' ||
            !Number.isSafeInteger(rawSnapshotId) ||
            rawSnapshotId < 1)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'snapshotId',
              reason: 'snapshotId must be a positive integer',
            },
          };
        }
        const snapshotId =
          rawSnapshotId === undefined
            ? latestStateSnapshotId(db, runId)
            : rawSnapshotId;
        if (snapshotId === null) {
          return {
            state,
            code: 'OK',
            data: {
              persisted: true,
              verified: false,
              snapshotId: null,
              liveChecksum,
              liveDeltas,
              reason: 'run has no committed state snapshot yet',
              enablingTool: 'get_grid_status',
            },
          };
        }
        if (!stateSnapshotExists(db, runId, snapshotId)) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: { snapshotId },
          };
        }
        const records = readGridSnapshotsForSnapshot(db, runId, snapshotId);
        const restored = restoreGridSnapshotsForSnapshot(db, runId, snapshotId);
        const persistedGrid = records.length > 0;
        const matches =
          persistedGrid && liveChecksum !== null
            ? liveChecksum === restored.checksum
            : null;
        return {
          state,
          code: 'OK',
          data: {
            persisted: true,
            verified: matches === true,
            snapshotId,
            persistedGrid,
            restoredFields: restored.restored,
            persistedChecksum: persistedGrid ? restored.checksum : null,
            liveChecksum,
            matches,
            verifiedChecksums: restored.verifiedChecksums,
            deltaStats: restored.deltaStats,
            liveDeltas,
            ...(persistedGrid
              ? {}
              : {
                  reason:
                    'snapshot has no persisted grid rows; the opening frame allocates its grid during the first tick and replay re-derives it from the seed',
                  replayReDerivesFromSeed: true,
                }),
            enablingTool: 'get_grid_status',
          },
        };
      },
    },
  },
  {
    order: 1.72,
    tool: {
      name: 'get_grid_delta',
      domain: 'observe',
      action: 'get_grid_delta',
      phase: '*',
      readOnly: true,
      description:
        'Read-only dirty-chunk delta for one live field grid: the sorted dirty grid-chunk ids, their cell lengths, the deterministic payload checksum and checksumV2 and the base archive checksum. Uses the same grid-chunk-delta-v1 codec the replay path restores. Never mutates state or allocates a grid.',
      inputSchema: schemaWithExtraArgs('get_grid_delta', 'observe', {
        fieldId: {
          type: 'string',
          description: 'Field id to inspect; omit for every live grid.',
        },
        field_id: {
          type: 'string',
          description: 'Snake-case alias of fieldId.',
        },
        layer: {
          type: 'string',
          enum: [...LAYER_NAMES],
          description: 'Raster layer to encode (default moistureMm).',
        },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const gridContext = context as GridToolContext | undefined;
        const world = gridContext?.gridWorld;
        if (world === undefined) {
          return {
            state,
            code: 'OK',
            data: {
              fields: [],
              reason: 'no live grid world is attached to this session',
              enablingTool: 'get_grid_status',
            },
          };
        }
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const rawLayer = input['layer'];
        const layer: LayerName =
          rawLayer === undefined ? 'moistureMm' : (rawLayer as LayerName);
        if (!LAYER_NAMES.includes(layer)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'layer',
              reason: `layer must be one of ${LAYER_NAMES.join(', ')}`,
            },
          };
        }
        const entries = [...world.store.values()]
          .filter(
            (entry) =>
              (fieldId.length === 0 || entry.field.grid.fieldId === fieldId) &&
              entry.field.layers[layer] !== undefined,
          )
          .sort((left, right) =>
            left.field.grid.fieldId < right.field.grid.fieldId
              ? -1
              : left.field.grid.fieldId > right.field.grid.fieldId
                ? 1
                : 0,
          );
        if (fieldId.length > 0 && entries.length === 0) {
          return { state, code: 'UNKNOWN_ID', data: { fieldId } };
        }
        const rows = entries.map((entry) => {
          const delta = encodeFieldDelta(
            entry.seed,
            entry.field.grid.fieldId,
            layer,
            world,
          );
          return {
            fieldId: entry.field.grid.fieldId,
            layer,
            cellM: delta.cellM ?? entry.field.grid.cellM,
            cells: delta.cells,
            cellsPerChunk: delta.cellsPerChunk,
            gridChunks: [...delta.gridChunks],
            chunkLens: [...delta.chunkLens],
            dirtyChunkCount: delta.gridChunks.length,
            baseChecksum: entry.checksum,
            deltaChecksum: delta.delta.checksum,
            deltaChecksumV2: delta.delta.checksumV2 ?? null,
          };
        });
        return {
          state,
          code: 'OK',
          data: { fields: rows, total: rows.length, layer },
        };
      },
    },
  },
  {
    order: 1.73,
    tool: {
      name: 'configure_field_grid',
      domain: 'fields',
      action: 'configure_field_grid',
      phase: '*',
      description:
        'Sets the per-field LOD ceiling (maxGridMB) and/or requested raster cell size (cellM: 1, 5 or 10 m) for a field, attaching the standard zone layout when the field has none. Returns the resulting LOD decision preview: the finest cellM that fits the cap (1 -> 5 -> 10), the projected memory in MB and the non-null downgrade warning. The grid re-allocates on the next phase tick and a GRID_LOD_DOWNGRADE notice lands in the morning observation when coarsened. Wall cost: cellM 1 on the 40-acre F-001 is 161,800 cells and costs seconds per simulated day, so an agent budget can request cellM 5 or 10 (or a lower maxGridMB) to cut tick time at a disclosed fidelity downgrade.',
      inputSchema: schemaWithExtraArgs('configure_field_grid', 'fields', {
        fieldId: {
          type: 'string',
          description: 'Field id to configure.',
        },
        field_id: {
          type: 'string',
          description: 'Snake-case alias of fieldId.',
        },
        cellM: {
          type: 'integer',
          enum: [1, 5, 10],
          description: 'Requested raster cell size in metres (1, 5 or 10).',
        },
        maxGridMB: {
          type: 'number',
          minimum: 0.001,
          maximum: 4096,
          description:
            'Per-field memory ceiling in MB for the LOD guard (default 256).',
        },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        if (fieldId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'fieldId', reason: 'fieldId is required' },
          };
        }
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (field === undefined) {
          return { state, code: 'UNKNOWN_ID', data: { fieldId } };
        }
        const rawCellM = input['cellM'];
        if (
          rawCellM !== undefined &&
          rawCellM !== 1 &&
          rawCellM !== 5 &&
          rawCellM !== 10
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'cellM', reason: 'cellM must be 1, 5 or 10' },
          };
        }
        const requestedCellM =
          rawCellM === undefined
            ? (field.gridRef?.cellM ?? 1)
            : (rawCellM as 1 | 5 | 10);
        const rawMaxGridMB = input['maxGridMB'];
        if (
          rawMaxGridMB !== undefined &&
          (typeof rawMaxGridMB !== 'number' ||
            !Number.isFinite(rawMaxGridMB) ||
            rawMaxGridMB <= 0 ||
            rawMaxGridMB > 4096)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'maxGridMB',
              reason: 'maxGridMB must be a positive number up to 4096',
            },
          };
        }
        const withZones =
          field.zones === undefined || field.gridRef === undefined
            ? attachRealismZonesForAcquiredField(field, requestedCellM)
            : field;
        const gridMaxMB =
          rawMaxGridMB === undefined
            ? (withZones.gridMaxMB ?? DEFAULT_MAX_GRID_MB)
            : (rawMaxGridMB as number);
        const updated: FarmState['fields'][number] = {
          ...withZones,
          gridRef: buildFieldGridRef({
            fieldId: withZones.id,
            widthM: withZones.widthM,
            lengthM: withZones.lengthM,
            cellM: requestedCellM,
          }),
          ...(rawMaxGridMB === undefined
            ? {}
            : { gridMaxMB: rawMaxGridMB as number }),
        };
        const decision = decideLOD({
          base1mCells: gridGeometryFor(updated.widthM, updated.lengthM, 1)
            .cells,
          layers: GRID_ESTIMATE_LAYERS,
          requestedCellM,
          maxGridMB: gridMaxMB,
          widthM: updated.widthM,
          heightM: updated.lengthM,
        });
        return {
          state: {
            ...state,
            fields: state.fields.map((candidate) =>
              candidate.id === fieldId ? updated : candidate,
            ),
          },
          code: 'OK',
          data: {
            fieldId,
            requestedCellM,
            maxGridMB: gridMaxMB,
            decision,
            appliedOnNextTick: true,
            enablingTool: 'get_grid_status',
          },
        };
      },
    },
  },
];
