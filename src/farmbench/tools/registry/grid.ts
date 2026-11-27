/** Public grid observability tool: live geometry plus persisted snapshot truth. */
import type { Database } from 'bun:sqlite';
import {
  gridEntryFor,
  gridMoistureMean,
  zoneStripsForField,
} from '../../engine/spatial/grid-tick.ts';
import { cachedZoneMean } from '../../engine/spatial/parallel/rollup-cache.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { paginate, pagingError } from '../../engine/zone-observability.ts';
import { getGridStatus } from '../../persistence/grid-snapshots.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';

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
): unknown {
  if (
    context?.gridWorld === undefined ||
    context.seed === undefined ||
    context.rollupCache === undefined
  ) {
    return null;
  }
  const entry = gridEntryFor(context.seed, field.id, context.gridWorld);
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
        context.rollupCache as NonNullable<typeof context.rollupCache>,
        entry.field,
        'moistureMm',
        zone.id,
        strips[zone.id] ?? [],
      ),
    ]),
  );
  return {
    cellM: entry.cellM,
    checksum: entry.checksum,
    moistureMm: gridMoistureMean(context.seed, field.id, context.gridWorld),
    zoneMoistureMm,
  };
}

// @lat: [[tool-plumbing#Grid observability tool#get_grid_status entry]]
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
        'Grid geometry + work-order coverage per field, paginated, with the persisted snapshot id, layer and dirty-chunk ids when a run store is attached. Never dumps the full raster; cells page at 25 with dirty-zone highlights.',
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
        const snapshot =
          gridContext?.db === undefined || gridContext.runId === undefined
            ? null
            : getGridStatus(gridContext.db, gridContext.runId);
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
            liveGrid: liveGridSummary(field, context),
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
