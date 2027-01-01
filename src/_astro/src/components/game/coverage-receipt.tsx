import { match } from 'ts-pattern';
import type { TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

// @lat: [[web-client#Web client#Components#Coverage receipt]]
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
  /** Bounded map note: detail state, cap reason and cap value. */
  readonly coverageNote?: WorkOrderView['coverageNote'];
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
          ...(order.coverageNote === undefined
            ? {}
            : { coverageNote: order.coverageNote }),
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

function capLabel(value: number | undefined): string {
  return value === undefined ? 'the cap' : value.toLocaleString('en-US');
}

/**
 * One order's map state in plain words. Only published values decide it: the
 * engine's bounded note first, then the persisted run count. A cap fallback is
 * never guessed from the run shape.
 */
export function coverageMapState(row: CoverageReceiptRow): string {
  if (row.invariants === 'fail') {
    return 'Map withheld - the engine invariant check failed.';
  }
  const note = row.coverageNote;
  return match(note)
    .with({ mapState: 'full' }, () => 'Map: full detail.')
    .with({ mapState: 'simplified' }, (value) =>
      value.reason === 'cell-cap'
        ? `Map simplified - over ${capLabel(value.capValue)} cells. The percentage stays exact.`
        : `Map simplified - over ${capLabel(value.capValue)} coverage runs. The percentage stays exact.`,
    )
    .with({ mapState: 'unavailable' }, (value) =>
      match(value.reason)
        .with(
          'cell-cap',
          () =>
            `Map unavailable - over ${capLabel(value.capValue)} cells. The percentage stays exact.`,
        )
        .with(
          'unsupported-resolution',
          () =>
            'Map unavailable - this order uses a cell size the mask does not support.',
        )
        .otherwise(
          () =>
            'Map unavailable - the engine did not publish a mask for this order.',
        ),
    )
    .with(
      { mapState: 'unknown' },
      () =>
        'Map: not available for this order - no detail state was published.',
    )
    .otherwise(() =>
      row.coverageRuns === undefined
        ? 'Map: unavailable - no mask runs are published for this order.'
        : `Map: ${row.coverageRuns} coverage run(s) published.`,
    );
}

function CoverageReasonChip({
  note,
}: {
  note: CoverageReceiptRow['coverageNote'];
}) {
  return match(note)
    .with(undefined, () => (
      <Badge variant="outline">detail not published</Badge>
    ))
    .with({ mapState: 'full' }, () => (
      <Badge variant="outline">full detail</Badge>
    ))
    .with({ reason: 'run-cap' }, (value) => (
      <Badge variant="secondary">
        run cap · {capLabel(value.capValue)} runs
      </Badge>
    ))
    .with({ reason: 'cell-cap' }, (value) => (
      <Badge variant="destructive">
        cell cap · {capLabel(value.capValue)} cells
      </Badge>
    ))
    .with({ reason: 'unsupported-resolution' }, () => (
      <Badge variant="destructive">cell size unsupported</Badge>
    ))
    .with({ mapState: 'unknown' }, () => (
      <Badge variant="outline">detail not available</Badge>
    ))
    .otherwise(() => <Badge variant="destructive">map unavailable</Badge>);
}

function CoverageUnavailable({
  note,
}: {
  note: CoverageReceiptRow['coverageNote'];
}) {
  const degradedCellCap =
    note?.mapState === 'simplified' && note.reason === 'cell-cap';
  if (note?.mapState !== 'unavailable' && !degradedCellCap) return null;
  return (
    <div className="rounded border border-dashed border-muted-foreground/50 bg-muted/20 px-2 py-1 text-[10px] text-muted-foreground">
      <p className="font-medium text-foreground">
        The detailed map can't be drawn for this order.
      </p>
      <p>
        {note.reason === 'cell-cap'
          ? `It covers more than ${capLabel(note.capValue)} cells, over the cell cap.`
          : note.reason === 'unsupported-resolution'
            ? 'Its cell size is not a supported mask resolution.'
            : 'The engine did not publish a mask detail for it.'}{' '}
        The percentage above is the exact engine value and the order keeps
        working.
      </p>
    </div>
  );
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
          zoned work orders; open the grid status view for the field strips.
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
              <div className="flex flex-wrap items-center gap-1.5">
                <CoverageReasonChip note={row.coverageNote} />
                <span className="text-[10px] text-muted-foreground">
                  {coverageMapState(row)}
                </span>
              </div>
              <CoverageUnavailable note={row.coverageNote} />
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-muted-foreground">
          {caps === undefined
            ? 'Coverage caps: not reported by this observation.'
            : `Coverage caps: ${caps.runCap.toLocaleString('en-US')} runs · ${caps.cellCap.toLocaleString('en-US')} cells. Cell size (resolution) is not a fallback cause - only the run or cell cap is.`}
        </p>
        {fallbackNotices.length === 0 ? (
          <p className="text-[11px] text-muted-foreground">
            No mask fallback was reported this session. The full mask itself is
            only in the grid status view.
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
          A zone's worked mask is rasterized cell by cell; the grid status view
          publishes the zone strips and headland rows. A buffer hatch, drift
          forecast-versus-actual and pest-movement card are not published by the
          work-order projection. A simplified picture is not a wrong number: the
          map is a view, the percentage is the engine's worked share.
        </p>
      </CardContent>
    </Card>
  );
}
