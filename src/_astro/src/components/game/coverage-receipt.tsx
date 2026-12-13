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
        },
      ];
    })
    .sort((left, right) => left.orderId.localeCompare(right.orderId));
}

/**
 * Coverage paint receipt: worked versus planned acres per running pass and the
 * per-zone worked share the engine records. Cell-level masks stay in
 * `get_grid_status`; a value the projection does not carry says so.
 */
export function CoverageReceipt({ context }: { context: TurnContext }) {
  const rows = coverageReceiptRows(context.workOrders ?? []);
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
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-muted-foreground">
          A zone's worked mask is rasterized cell by cell; get_grid_status
          publishes the zone strips and headland rows. A buffer hatch, drift
          forecast-versus-actual and pest-movement card are not published by the
          work-order projection.
        </p>
      </CardContent>
    </Card>
  );
}
