import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
} from 'react-window';
import type { TurnContext } from '@/api/types.ts';
import { MetricGauge, NotPublished } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { salesDesk } from '@/game/desk-views';
import { asRecord } from '@/game/format.ts';
import { type DestinationSlotRow, destinationBoard } from '@/game/haul-plan';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Destination board]]
const MUTED = 'text-muted-foreground';

type DestinationRowProps = { rows: readonly DestinationSlotRow[] };

function destinationRowKey(index: number, data: DestinationRowProps): string {
  return data.rows[index]?.slotId ?? String(index);
}

function slotLabel(slotId: string): string {
  return slotId
    .split(/[_-]+/)
    .filter((part) => part.length > 0)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function DestinationRow({
  index,
  rows,
  style,
  ariaAttributes,
}: RowComponentProps<DestinationRowProps>) {
  const row = rows[index];
  if (row === undefined) return null;
  return (
    <li
      {...ariaAttributes}
      style={style}
      title={`Receiving slot ${row.slotId}`}
      className="flex flex-wrap items-baseline gap-2"
    >
      <span className="font-medium">Day {row.day}</span>
      <span className={MUTED}>receiving</span>
      <span className="tabular-nums">
        {row.availableUnits.toLocaleString()} of{' '}
        {row.capacityUnits.toLocaleString()} bu free
      </span>
      {row.farmBookedUnits > 0 ? (
        <span className={MUTED}>
          {row.farmBookedUnits.toLocaleString()} bu yours
        </span>
      ) : null}
      {row.owners === undefined ? null : (
        <span className={`text-[10px] ${MUTED}`}>
          pooled{' '}
          {row.owners
            .map(
              (owner) =>
                `${owner.ownerId} ${owner.bookedUnits.toLocaleString()} bu`,
            )
            .join(' · ')}
        </span>
      )}
      <Badge variant={statusVariant(row.status)} className="ml-auto">
        {row.statusLabel}
      </Badge>
      <span className={`text-[10px] ${MUTED}`} title={row.slotId}>
        {slotLabel(row.slotId)}
      </span>
    </li>
  );
}

/**
 * The elevator's own catalog name from the crop outlet rows, when the crops
 * slice is present. The id is never shown in place of a name.
 */
function elevatorName(context: TurnContext): string | undefined {
  for (const raw of context.crops ?? []) {
    const outlets = asRecord(raw)['marketOutlets'];
    if (!Array.isArray(outlets)) continue;
    for (const outlet of outlets) {
      const row = asRecord(outlet);
      if (
        row['channelType'] === 'elevator' &&
        typeof row['name'] === 'string'
      ) {
        return row['name'];
      }
    }
  }
  return undefined;
}

function statusVariant(
  status: DestinationSlotRow['status'],
): 'secondary' | 'outline' | 'destructive' {
  if (status === 'full') return 'destructive';
  return status === 'nearly-full' ? 'outline' : 'secondary';
}

/**
 * One receiving board shared by the Settlement desk and the haul wizard's
 * first step. It renders only the elevator facts the turn context publishes;
 * the ranked net matrix is listed as not published with its reason.
 */
export function DestinationBoard({
  context,
  maxRows = 7,
  lotId,
  onRank,
}: {
  context: TurnContext;
  maxRows?: number;
  /** Lot to prefill when the player asks for the ranked buyer matrix. */
  lotId?: string;
  /** Opens the real `get_elevator_matrix` tool; absent when the desk has no action host. */
  onRank?: (lotId?: string) => void;
}) {
  const board = destinationBoard(salesDesk(context)?.elevator);
  const rows = board.rows.slice(0, maxRows);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: 24,
    key: rows.length,
  });
  const receiver = elevatorName(context) ?? 'Elevator';
  const saleable = salesDesk(context)?.saleableLots ?? [];
  const boardLot = saleable.find((entry) => entry.lotId === lotId) ?? saleable[0];
  const alternativeOutlets = (() => {
    if (boardLot === undefined) return [];
    const crop = context.crops
      .map(asRecord)
      .find((entry) => entry['cropId'] === boardLot.cropId);
    const raw = crop === undefined ? undefined : asRecord(crop)['marketOutlets'];
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((entry) => {
      const outlet = asRecord(entry);
      const name = outlet['name'];
      if (typeof name !== 'string' || name.length === 0) return [];
      const type =
        typeof outlet['channelType'] === 'string'
          ? outlet['channelType']
          : undefined;
      return [{ name, ...(type === undefined ? {} : { type }) }];
    });
  })();
  const gaugeTone =
    board.fillPct === undefined
      ? 'default'
      : board.fillPct >= 95
        ? 'danger'
        : board.fillPct >= 80
          ? 'warning'
          : 'success';
  return (
    <section
      aria-label="Settlement destinations"
      className="space-y-1.5 rounded border p-2 text-xs"
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <h3 className="font-medium">Destinations</h3>
        {board.queueDays === undefined ? null : (
          <Badge variant="outline">Queue {board.queueDays} days</Badge>
        )}
        {board.handlingCentsPerBu === undefined ? null : (
          <Badge variant="outline">
            Handling {money(board.handlingCentsPerBu)}/bu
          </Badge>
        )}
        {board.queueCostCentsPerHour === undefined ? null : (
          <span className={`ml-auto tabular-nums ${MUTED}`}>
            Idle {money(board.queueCostCentsPerHour)}/h
          </span>
        )}
      </div>
      {board.capacityUnits === undefined ? (
        <p className={MUTED}>
          No elevator receiving slots are published this turn.
        </p>
      ) : (
        <>
          <MetricGauge
            label="Elevator capacity booked"
            value={board.fillPct ?? 0}
            tone={gaugeTone}
          />
          <p className="tabular-nums">{board.capacityWords}</p>
        </>
      )}
      {rows.length === 0 ? (
        <div className="space-y-1 text-xs">
          <p className={MUTED}>
            No elevators are buying {boardLot?.cropId ?? 'this crop'} right
            now.
          </p>
          {alternativeOutlets.length === 0 ? null : (
            <p className={`text-[11px] ${MUTED}`}>
              Alternative outlets:{' '}
              {alternativeOutlets
                .map(
                  (outlet) =>
                    `${outlet.name}${outlet.type === undefined ? '' : ` (${outlet.type})`}`,
                )
                .join(' · ')}
              .
            </p>
          )}
        </div>
      ) : (
        <>
          <p className="font-medium">{receiver}</p>
          {board.totalRows > rows.length ? (
            <p className={`text-[11px] ${MUTED}`}>
              Showing {rows.length} of {board.totalRows} published receiving
              days.
            </p>
          ) : null}
          <List
            tagName="ul"
            aria-label="Receiving days"
            style={{ maxHeight: 240 }}
            rowCount={rows.length}
            rowHeight={rowHeight}
            rowComponent={DestinationRow}
            rowProps={{ rows }}
            rowKey={destinationRowKey}
            defaultHeight={240}
            overscanCount={3}
          />
        </>
      )}
      <div className="flex flex-wrap items-center gap-1">
        <Button
          size="sm"
          variant="outline"
          disabled={onRank === undefined}
          title={
            onRank === undefined
              ? 'No action host on this board to open the ranking tool.'
              : 'Ranks every buyer by net revenue after basis, premium, drying, freight and queue cost. Distances are reported inside the tool.'
          }
          onClick={() => onRank?.(lotId)}
        >
          Rank buyers
        </Button>
        <span className={`text-[10px] ${MUTED}`}>
          Buyer rankings are computed by the elevator ranking tool; this board
          shows only the published receiving slots.
        </span>
      </div>
      {board.notPublished.map((entry) => (
        <NotPublished
          key={entry.field}
          field={entry.field}
          reason={entry.reason}
        />
      ))}
    </section>
  );
}
