import type { TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { asRecord } from '@/game/format.ts';
import { CoverageReceipt } from './coverage-receipt';
import type { DeskProps } from './desk-types';

// @lat: [[operator-dashboard#Web client#Components#Work orders desk]]
type WorkOrderView = TurnContext['workOrders'][number];
type CapacityView = NonNullable<TurnContext['capacity']>;

/** One paused or overdue order from the engine's carry-over projection. */
export interface PausedOrderRow {
  readonly id: string;
  readonly status: string;
  readonly pausedDays: number;
  readonly overdueDays: number;
  readonly overdueBumps: number;
  readonly bumpCap?: number;
  readonly autoCancelDays?: number;
  readonly machineHoldRemainingDays?: number;
  readonly windowOpen?: boolean;
}

/** Reads the carry-over desk without guessing any missing field. */
export function pausedOrderRows(carryover: unknown): PausedOrderRow[] {
  const record = asRecord(carryover);
  const rows: PausedOrderRow[] = [];
  for (const raw of Array.isArray(record['orders']) ? record['orders'] : []) {
    const entry = asRecord(raw);
    if (typeof entry['id'] !== 'string') continue;
    rows.push({
      id: entry['id'],
      status:
        typeof entry['status'] === 'string' ? entry['status'] : 'unknown',
      pausedDays:
        typeof entry['pausedDays'] === 'number' ? entry['pausedDays'] : 0,
      overdueDays:
        typeof entry['overdueDays'] === 'number' ? entry['overdueDays'] : 0,
      overdueBumps:
        typeof entry['overdueBumps'] === 'number' ? entry['overdueBumps'] : 0,
      ...(typeof entry['bumpCap'] === 'number'
        ? { bumpCap: entry['bumpCap'] }
        : {}),
      ...(typeof entry['autoCancelDays'] === 'number'
        ? { autoCancelDays: entry['autoCancelDays'] }
        : {}),
      ...(typeof entry['machineHoldRemainingDays'] === 'number'
        ? { machineHoldRemainingDays: entry['machineHoldRemainingDays'] }
        : {}),
      ...(typeof entry['windowOpen'] === 'boolean'
        ? { windowOpen: entry['windowOpen'] }
        : {}),
    });
  }
  return rows.sort((left, right) => left.id.localeCompare(right.id));
}

/** Orders grouped by the engine's own status word, groups in name order. */
export function workOrderStatusGroups(
  orders: readonly WorkOrderView[],
): { readonly status: string; readonly orders: readonly WorkOrderView[] }[] {
  const groups = new Map<string, WorkOrderView[]>();
  for (const order of orders) {
    groups.set(order.status, [...(groups.get(order.status) ?? []), order]);
  }
  return [...groups.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([status, entries]) => ({ status, orders: entries }));
}

/**
 * The queued orders in the order the player should read them: the engine's
 * priority value first, then an earlier due day, then id. This mirrors the
 * published fields only; the scheduler's internal comparator is not exposed.
 */
export function queueRows(
  orders: readonly WorkOrderView[],
): readonly WorkOrderView[] {
  return orders
    .filter((order) => order.status === 'queued')
    .slice()
    .sort(
      (left, right) =>
        right.priority - left.priority ||
        (left.dueDay ?? Number.MAX_SAFE_INTEGER) -
          (right.dueDay ?? Number.MAX_SAFE_INTEGER) ||
        left.id.localeCompare(right.id),
    );
}

function ProgressBar({ value }: { value: number }) {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <span className="inline-flex items-center gap-1">
      <progress
        aria-label="Work order progress"
        aria-valuetext={`${Math.round(safe)}%`}
        className="h-1.5 w-16 overflow-hidden rounded accent-foreground"
        value={safe}
        max={100}
      />
      <span className="tabular-nums text-[10px] text-muted-foreground">
        {Math.round(safe)}%
      </span>
    </span>
  );
}

function orderLine(order: WorkOrderView) {
  return (
    <li
      key={order.id}
      className="flex flex-wrap items-baseline gap-1.5 rounded border px-2 py-1 text-xs"
    >
      <span className="font-mono text-[10px] text-muted-foreground">
        {order.id}
      </span>
      <span className="font-medium">{order.operation}</span>
      <span className="text-muted-foreground">{order.fieldId}</span>
      {order.enterpriseId === undefined ? null : (
        <Badge variant="outline">{order.enterpriseId}</Badge>
      )}
      <ProgressBar value={order.progressPct} />
      <span className="ml-auto flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground">
        <Badge variant="outline">priority {order.priority}</Badge>
        {order.status !== 'queued' ? null : (
          <span className="tabular-nums">
            queued since tick {order.createdTick}
          </span>
        )}
        {order.dueDay === null ? (
          <span>undated</span>
        ) : (
          <span className="tabular-nums">due day {order.dueDay}</span>
        )}
        {order.pausedReason === null ? null : (
          <span className="text-warning">{order.pausedReason}</span>
        )}
        {order.operatorQualified === false ? (
          <span className="text-destructive">operator not qualified</span>
        ) : null}
        {order.daylightLegal === false ? <span>no daylight</span> : null}
        {order.machineServiceDue === true ? (
          <span className="text-warning">machine service due</span>
        ) : null}
      </span>
    </li>
  );
}

function CapacityBoard({
  capacity,
  onOpenTool,
  hasCapacityTool,
}: {
  capacity: CapacityView | undefined;
  onOpenTool?: (tool: string) => void;
  hasCapacityTool: boolean;
}) {
  if (capacity === undefined) {
    return (
      <p className="text-xs text-muted-foreground">
        Capacity not published by the observation.
      </p>
    );
  }
  const pips = (count: number, total: number, tone: string) => (
    <span className="inline-flex flex-wrap gap-0.5" aria-hidden="true">
      {Array.from({ length: Math.max(total, count) }, (_, index) => (
        <span
          key={index}
          className={`inline-block h-1.5 w-1.5 rounded-sm ${
            index < count ? tone : 'bg-muted'
          }`}
        />
      ))}
    </span>
  );
  return (
    <div className="space-y-1 text-xs">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex items-center gap-1">
          {pips(capacity.crewSlots, capacity.crewSlots, 'bg-chart-2')}
          <span className="tabular-nums">{capacity.crewSlots} crew slots</span>
        </span>
        <span className="flex items-center gap-1">
          {pips(capacity.machineSlots, capacity.machineSlots, 'bg-chart-4')}
          <span className="tabular-nums">
            {capacity.machineSlots} machine slots
          </span>
        </span>
        <span className="tabular-nums text-muted-foreground">
          {capacity.serviceableTrucks} serviceable truck
          {capacity.serviceableTrucks === 1 ? '' : 's'}
        </span>
      </div>
      <div className="flex flex-wrap gap-3 tabular-nums">
        <span>active {capacity.active}</span>
        <span>queued {capacity.queued}</span>
        <span>paused {capacity.paused}</span>
      </div>
      <p className="text-[11px] text-muted-foreground">
        Crew-hour bar and overhead reserve are not published in the
        observation; schedulable trucks is not reported either.
      </p>
      {hasCapacityTool && onOpenTool !== undefined ? (
        <Button
          size="sm"
          variant="outline"
          title="get_action_capacity"
          onClick={() => onOpenTool('get_action_capacity')}
        >
          Open capacity details
        </Button>
      ) : null}
    </div>
  );
}

/**
 * Work Orders desk: status board, queue with priority chips, paused/overdue
 * rail with a TTL bar and the capacity board. Every verb comes from the
 * action catalog, so only legal actions are offered.
 */
export function WorkOrdersDesk({
  context,
  actions,
  onOpenAction,
}: Pick<DeskProps, 'context' | 'actions' | 'onOpenAction'>) {
  const orders = context.workOrders ?? [];
  const paused = pausedOrderRows(context.desks?.carryover);
  const groups = workOrderStatusGroups(orders);
  const queue = queueRows(orders);
  const fairnessByEnterprise = new Map<
    string,
    { count: number; maxWait: number }
  >();
  for (const order of queue) {
    if (order.fairness === undefined) continue;
    const key = order.enterpriseId ?? order.fieldId;
    const entry = fairnessByEnterprise.get(key) ?? { count: 0, maxWait: 0 };
    fairnessByEnterprise.set(key, {
      count: entry.count + 1,
      maxWait: Math.max(entry.maxWait, order.fairness.waitTicks),
    });
  }
  const starvationWaitTicks = queue.find(
    (order) => order.fairness !== undefined,
  )?.fairness?.starvationWaitTicks;
  const hasCapacityTool = actions.some(
    (action) => action.toolName === 'get_action_capacity',
  );
  const workOrderActions = actions
    .filter((action) =>
      /work_order|scheduler/.test(
        `${action.toolName} ${action.domain ?? ''}`,
      ),
    )
    .filter((action) => action.available)
    .slice(0, 6);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Work orders
          <Badge variant="outline">{orders.length} open</Badge>
          {paused.length === 0 ? null : (
            <Badge variant="secondary">{paused.length} paused/overdue</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {orders.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No open work orders. Started orders appear here with their status.
          </p>
        ) : (
          <div className="space-y-2">
            {groups.map((group) => (
              <details key={group.status} open>
                <summary className="cursor-pointer text-xs font-medium">
                  {group.status} ({group.orders.length})
                </summary>
                <ul className="mt-1 space-y-1">
                  {group.orders.map(orderLine)}
                </ul>
              </details>
            ))}
          </div>
        )}

        {queue.length === 0 ? null : (
          <div>
            <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Queue
            </h3>
            <ul className="space-y-1">
              {queue.map((order, index) => (
                <li
                  key={order.id}
                  className="flex flex-wrap items-baseline gap-1.5 rounded border px-2 py-1 text-xs"
                >
                  <span className="font-mono tabular-nums text-muted-foreground">
                    #{index + 1}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {order.id}
                  </span>
                  <span className="font-medium">{order.operation}</span>
                  {order.enterpriseId === undefined ? null : (
                    <Badge variant="outline">{order.enterpriseId}</Badge>
                  )}
                  <Badge variant="outline">priority {order.priority}</Badge>
                  <span className="text-[10px] text-muted-foreground">
                    {order.dueDay === null
                      ? 'undated'
                      : `due day ${order.dueDay}`}
                  </span>
                  {order.fairness === undefined ? null : (
                    <>
                      <span className="tabular-nums text-[10px] text-muted-foreground">
                        waited {order.fairness.waitTicks} ticks
                      </span>
                      {order.fairness.longestWaiting ? (
                        <Badge variant="secondary">longest waiting</Badge>
                      ) : null}
                    </>
                  )}
                  <details className="text-[10px] text-muted-foreground">
                    <summary className="cursor-pointer">
                      Why this order?
                    </summary>
                    <p className="mt-0.5">
                      Ranked by the engine's priority value ({order.priority}),
                      then due day
                      {order.dueDay === null ? '' : ` (${order.dueDay})`}, then
                      id. The scheduler's internal comparator is not published
                      in the observation, so this list mirrors those fields
                      only.
                    </p>
                    {order.fairness === undefined ? null : (
                      <p className="mt-0.5">
                        Fairness: an order waiting at least{' '}
                        {order.fairness.starvationWaitTicks} ticks dispatches
                        ahead of priority so no enterprise starves. The
                        scheduler's preemption reason is only the queue note,
                        not a separate field.
                      </p>
                    )}
                  </details>
                </li>
              ))}
            </ul>
          </div>
        )}

        {fairnessByEnterprise.size === 0 ? null : (
          <div>
            <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Fairness by enterprise
            </h3>
            <p className="text-[10px] text-muted-foreground">
              Queued orders and the longest wait per enterprise. An order that
              reaches {starvationWaitTicks ?? 'the published threshold'} ticks
              dispatches ahead of priority so no enterprise starves.
            </p>
            <ul className="mt-1 flex flex-wrap gap-1 text-[10px]">
              {[...fairnessByEnterprise.entries()]
                .sort(
                  ([leftKey, left], [rightKey, right]) =>
                    right.maxWait - left.maxWait ||
                    leftKey.localeCompare(rightKey),
                )
                .map(([key, entry]) => (
                  <li key={key} className="rounded border px-1.5 py-0.5">
                    {key}: {entry.count} queued · longest {entry.maxWait}t
                  </li>
                ))}
            </ul>
          </div>
        )}

        {paused.length === 0 ? null : (
          <div>
            <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Paused / overdue
            </h3>
            <ul className="space-y-1">
              {paused.map((row) => {
                const remaining =
                  row.autoCancelDays === undefined
                    ? undefined
                    : Math.max(0, row.autoCancelDays - row.pausedDays);
                return (
                  <li
                    key={row.id}
                    className="space-y-0.5 rounded border px-2 py-1 text-xs"
                  >
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {row.id}
                      </span>
                      <Badge variant="outline">{row.status}</Badge>
                      {row.overdueDays > 0 ? (
                        <Badge variant="destructive">
                          overdue {row.overdueDays}d
                        </Badge>
                      ) : null}
                      {row.overdueBumps === 0 ? null : (
                        <span className="text-[10px] text-muted-foreground">
                          bumps {row.overdueBumps}
                          {row.bumpCap === undefined ? '' : `/${row.bumpCap}`}
                        </span>
                      )}
                      {row.windowOpen === undefined ? null : (
                        <span
                          className={`text-[10px] ${
                            row.windowOpen
                              ? 'text-success'
                              : 'text-muted-foreground'
                          }`}
                        >
                          resume window {row.windowOpen ? 'open' : 'closed'}
                        </span>
                      )}
                    </div>
                    {remaining === undefined ? (
                      <p className="text-[10px] text-muted-foreground">
                        Auto-cancel window not published.
                      </p>
                    ) : (
                      <div className="flex items-center gap-2">
                        <progress
                          aria-label={`Paused ${row.pausedDays} of ${row.autoCancelDays} days before auto-cancel`}
                          className="h-1.5 flex-1 overflow-hidden rounded accent-warning"
                          value={row.pausedDays}
                          max={Math.max(1, row.autoCancelDays ?? 1)}
                        />
                        <span className="tabular-nums text-[10px] text-muted-foreground">
                          auto-cancels in {remaining}d
                        </span>
                      </div>
                    )}
                    {row.machineHoldRemainingDays === undefined ||
                    row.machineHoldRemainingDays <= 0 ? null : (
                      <p className="text-[10px] text-muted-foreground">
                        machine held for {row.machineHoldRemainingDays}d more
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <CoverageReceipt context={context} />

        <div>
          <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Capacity
          </h3>
          <CapacityBoard
            capacity={context.capacity}
            onOpenTool={
              onOpenAction === undefined
                ? undefined
                : (tool) => {
                    const action = actions.find(
                      (entry) => entry.toolName === tool && entry.available,
                    );
                    if (action !== undefined) onOpenAction(action.id);
                  }
            }
            hasCapacityTool={hasCapacityTool}
          />
        </div>

        {workOrderActions.length === 0 ? null : (
          <div className="flex flex-wrap gap-1.5">
            {workOrderActions.map((action) => (
              <Button
                key={action.id}
                size="sm"
                variant="outline"
                title={action.reason ?? action.description}
                onClick={() => onOpenAction(action.id)}
              >
                {action.label}
              </Button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
