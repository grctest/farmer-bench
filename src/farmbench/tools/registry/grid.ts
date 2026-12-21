/** Public grid observability tool: live geometry plus persisted snapshot truth. */
import type { Database } from 'bun:sqlite';
import {
  gridEntryFor,
  gridLiveChecksum,
  gridMemoryMBForEstimate,
  gridMoistureMean,
  lastGridTickStats,
  zoneStripsForField,
} from '../../engine/spatial/grid-tick.ts';
import {
  cachedZoneMean,
  rollupCacheStats,
} from '../../engine/spatial/parallel/rollup-cache.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { paginate, pagingError } from '../../engine/zone-observability.ts';
import {
  getGridStatus,
  readLatestGridSnapshots,
} from '../../persistence/grid-snapshots.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';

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

function liveGridSummary(
  field: FarmState['fields'][number],
  context: ToolInvocationContext | undefined,
  liveChecksum: string | null,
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
  if (entry === undefined) return null;
  const zones = (field.zones ?? []).map((zone) => ({
    id: zone.id,
    acres: zone.acres,
  }));
  const strips = zoneStripsForField(entry.field, field.acres, zones);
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
  const stats = lastGridTickStats().find((stat) => stat.fieldId === field.id);
  const cacheStats = rollupCacheStats(cache);
  return {
    cellM: entry.cellM,
    checksum: entry.checksum,
    liveChecksum,
    moistureMm: gridMoistureMean(context.seed, field.id, world),
    zoneMoistureMm,
    lastNightClosed: entry.lastNightClosed,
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
      chunks: stats?.chunks ?? null,
      dirtyBefore: stats?.dirtyBefore ?? null,
      dirtyClosed: stats?.dirtyClosed ?? null,
      fieldQDay: stats?.fieldQDay ?? null,
      qDayByZone: stats?.qDayByZone ?? {},
      tickChecksum: stats?.checksum ?? null,
    },
    cache: {
      scope: cache.scope,
      version: cacheStats.version,
      bumps: cacheStats.bumps,
    },
    strips: {
      zones: zoneStrips,
      headlandRows: entry.field.grid.rows - coveredRows,
    },
  };
}

export const gridToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 1.7,
    tool: {
      name: 'get_grid_status',
      domain: 'observe',
      action: 'get_grid_status',
      phase: '*',
      readOnly: true,
      description:
        'Grid geometry, live LOD/checksum/cache telemetry and work-order coverage per field, paginated, with the persisted snapshot id, layer, delta checksum and dirty-chunk ids when a run store is attached. Never dumps the full raster; cells page at 25 with dirty-zone highlights.',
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
        const snapshot =
          gridContext?.db === undefined || gridContext.runId === undefined
            ? null
            : getGridStatus(gridContext.db, gridContext.runId);
        if (snapshot !== null && gridContext !== undefined) {
          const records = readLatestGridSnapshots(
            gridContext.db as NonNullable<GridToolContext['db']>,
            gridContext.runId as string,
          );
          for (const { record } of records) {
            for (const delta of record.deltas ?? []) {
              deltaChecksums.set(
                `${record.fieldId}|${delta.layer}`,
                delta.delta.checksum,
              );
            }
          }
        }
        // One whole-world checksum for the call: it does not depend on the
        // field row, so recomputing it per row was O(fields x grid bytes).
        const liveChecksum =
          gridContext?.gridWorld === undefined
            ? null
            : gridLiveChecksum(gridContext.gridWorld);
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
          return {
            fieldId: field.id,
            grid: gridRef ?? null,
            liveGrid: liveGridSummary(field, context, liveChecksum),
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
              })),
            dirtyZones,
            snapshotLayers:
              snapshot?.fields
                .filter((entry) => entry.fieldId === field.id)
                .map((entry) => ({
                  snapshotId: snapshot.snapshotId,
                  layer: entry.layer,
                  deltaChecksum:
                    deltaChecksums.get(`${field.id}|${entry.layer}`) ?? null,
                  dirtyChunkIds: [...entry.dirtyChunkIds],
                })) ?? [],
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
          },
        };
      },
    },
  },
];
