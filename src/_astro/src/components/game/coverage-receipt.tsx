import type { TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

type WorkOrderView = TurnContext['workOrders'][number];

/** One zone's worked share for an active zoned pass. */
export interface CoverageZoneRow {
  readonly zoneId: string;
  readonly progressPct: number;
}

/** One order's coverage line as the receipt reads it. */
export interface CoverageReceiptRow {
  readonly orderId: string;
  readonly fieldId: string;
  readonly operation: string;
  readonly status: string;
  readonly progressPct: number;
  readonly plannedAcres: number;
  readonly doneAcres?: number;
  readonly zones: readonly CoverageZoneRow[];
  /** Encoded coverage runs the engine persisted for the mask. */
  readonly coverageRuns?: number;
  /** Result of the engine's own coverage invariant check. */
  readonly invariants?: 'pass' | 'fail';
  readonly invariantsError?: string;
}

/**
 * Orders that publish zone progress or worked acres. `zoneProgress` is the
 * engine's per-zone completion map; a standard run without zone slices has no
 * rows and the receipt says so.
 */
export function coverageReceiptRows(
  orders: readonly WorkOrderView[],
): CoverageReceiptRow[] {
  return orders
    .flatMap((order): CoverageReceiptRow[] => {
      const zones = Object.entries(order.zoneProgress ?? {})
        .filter(
          (entry): entry is [string, number] =>
            typeof entry[1] === 'number' && Number.isFinite(entry[1]),
        )
        .map(([zoneId, progressPct]) => ({ zoneId, progressPct }))
        .sort((left, right) => left.zoneId.localeCompare(right.zoneId));
      if (zones.length === 0 && order.doneAcres === undefined) return [];
      return [
        {
          orderId: order.id,
          fieldId: order.fieldId,
          operation: order.operation,
          status: order.status,
          progressPct: order.progressPct,
          plannedAcres: order.acres,
          ...(order.doneAcres === undefined
            ? {}
            : { doneAcres: order.doneAcres }),
          zones,
          ...(order.coverageRuns === undefined
            ? {}
            : { coverageRuns: order.coverageRuns }),
          ...(order.coverageInvariants === undefined
            ? {}
            : { invariants: order.coverageInvariants }),
          ...(order.coverageInvariantsError === undefined
            ? {}
            : { invariantsError: order.coverageInvariantsError }),
        },
      ];
    })
    .sort((left, right) => left.orderId.localeCompare(right.orderId));
}

/**
 * One order's map state in plain words. Only published values decide it: the
 * persisted run count when the engine reported one, otherwise the map is not
 * in this view. A cap fallback is reported separately from the engine notice,
 * never guessed from the run shape.
 */
export function coverageMapState(
  row: CoverageReceiptRow,
): string {
  if (row.invariants === 'fail') {
    return 'Map withheld - the engine invariant check failed.';
  }
  if (row.coverageRuns === undefined) {
    return 'Map: unavailable - no mask runs are published for this order.';
  }
  return `Map: ${row.coverageRuns} coverage run(s) published.`;
}

/**
 * Coverage paint receipt: worked versus planned acres per running pass and the
 * per-zone worked share the engine records. Cell-level masks stay in
 * `get_grid_status`; a value the projection does not carry says so.
 */
export function CoverageReceipt({ context }: { context: TurnContext }) {
  const rows = coverageReceiptRows(context.workOrders ?? []);
  const caps = context.spatial?.coverageCaps;
  const fallbackNotices = (context.notices ?? []).filter(
    (notice) => notice.code === 'WORK_ORDER_MASK_FALLBACK',
  );
  const failed = rows.filter((row) => row.invariants === 'fail');
  if (rows.length === 0) {
    return (
      <div>
        <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Coverage
        </h3>
        <p className="text-xs text-muted-foreground">
          No zoned pass is running. The engine publishes zone progress only for
          zoned work orders; open get_grid_status for the field strips.
        </p>
      </div>
    );
  }
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-medium">Coverage receipt</h3>
          <p className="text-xs text-muted-foreground">
            Worked versus planned acres from the engine's zone progress
          </p>
        </div>
        {failed.length === 0 ? null : (
          <div className="rounded border border-destructive/60 bg-destructive/10 px-2 py-1 text-[11px]">
            <p className="font-medium">
              The map couldn't be drawn safely for{' '}
              {failed.map((row) => row.orderId).join(', ')}. Progress is
              unchanged - report this.
            </p>
            {failed.map((row) => (
              <p key={row.orderId} className="text-muted-foreground">
                {row.orderId}: {row.invariantsError ?? 'invariant check failed'}
              </p>
            ))}
          </div>
        )}
        <ul className="space-y-1.5">
          {rows.map((row) => (
            <li
              key={row.orderId}
              className="space-y-1 rounded border px-2 py-1 text-xs"
            >
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="font-mono text-[10px] text-muted-foreground">
                  {row.orderId}
                </span>
                <span className="font-medium">{row.operation}</span>
                <span className="text-muted-foreground">{row.fieldId}</span>
                <Badge variant="outline">{row.status}</Badge>
                <span className="ml-auto tabular-nums text-[10px] text-muted-foreground">
                  {row.doneAcres === undefined
                    ? `${Math.round(row.progressPct)}% of ${row.plannedAcres} ac`
                    : `${row.doneAcres} of ${row.plannedAcres} ac`}
                </span>
              </div>
              {row.zones.length === 0 ? (
                <p className="text-[10px] text-muted-foreground">
                  Zone progress not published for this order.
                </p>
              ) : (
                <div className="space-y-0.5">
                  {row.zones.map((zone) => (
                    <div
                      key={zone.zoneId}
                      className="flex items-center gap-2 text-[10px]"
                    >
                      <span className="w-16 truncate font-mono">
                        {zone.zoneId}
                      </span>
                      <progress
                        aria-label={`${zone.zoneId} ${Math.round(zone.progressPct)}% worked`}
                        className="h-1.5 flex-1 overflow-hidden rounded accent-foreground"
                        value={Math.max(0, Math.min(100, zone.progressPct))}
                        max={100}
                      />
                      <span className="w-10 text-right tabular-nums text-muted-foreground">
                        {Math.round(zone.progressPct)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2 text-[10px]">
                <span className="w-16 shrink-0 text-muted-foreground">
                  Progress
                </span>
                <progress
                  aria-label={`${row.orderId} ${Math.round(row.progressPct)}% worked, exact engine value`}
                  className="h-1.5 flex-1 overflow-hidden rounded accent-foreground"
                  value={Math.max(0, Math.min(100, row.progressPct))}
                  max={100}
                />
                <span className="w-24 text-right tabular-nums text-muted-foreground">
                  {Math.round(row.progressPct)}% worked · exact
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground">
                {coverageMapState(row)}
              </p>
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-muted-foreground">
          {caps === undefined
            ? 'Coverage caps: not reported by this observation.'
            : `Coverage caps: ${caps.runCap.toLocaleString('en-US')} runs · ${caps.cellCap.toLocaleString('en-US')} cells · ${caps.maxCols} columns. Cell size (resolution) is not a fallback cause - only the run or cell cap is.`}
        </p>
        {fallbackNotices.length === 0 ? (
          <p className="text-[11px] text-muted-foreground">
            No mask fallback was reported this session. The full mask itself is
            only in get_grid_status.
          </p>
        ) : (
          <div className="rounded border border-warning/60 bg-warning/10 px-2 py-1 text-[11px]">
            <p className="font-medium">
              Map simplified - the engine fell back from the cell mask. The
              percentage stays the exact engine value.
            </p>
            <ul className="space-y-0.5 text-muted-foreground">
              {fallbackNotices.map((notice) => (
                <li key={notice.id}>{notice.message}</li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-[11px] text-muted-foreground">
          A zone's worked mask is rasterized cell by cell; get_grid_status
          publishes the zone strips and headland rows. A buffer hatch, drift
          forecast-versus-actual and pest-movement card are not published by the
          work-order projection. A simplified picture is not a wrong number:
          the map is a view, the percentage is the engine's worked share.
        </p>
      </CardContent>
    </Card>
  );
}
