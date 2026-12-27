import type { TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { asRecord } from '@/game/format.ts';
import { toolLabel } from '@/game/tool-labels';
import { money } from '@/lib/format';
import { CoverageReceipt } from './coverage-receipt';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Work orders desk]]
type WorkOrderView = TurnContext['workOrders'][number];
type CapacityView = NonNullable<TurnContext['capacity']>;

/** One paused or overdue order from the engine's carry-over projection. */
export interface PausedOrderRow {
  readonly id: string;
  readonly status: string;
  readonly pausedDays?: number;
  readonly overdueDays?: number;
  readonly overdueBumps?: number;
  readonly bumpCap?: number;
  readonly autoCancelDays?: number;
  readonly machineHoldRemainingDays?: number;
  readonly windowOpen?: boolean;
  readonly operation?: string;
  readonly machineId?: string | null;
  readonly pausedReason?: string | null;
  readonly pausedDay?: number | null;
  readonly nextEnablingTool?: string;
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
      status: typeof entry['status'] === 'string' ? entry['status'] : 'unknown',
      ...(typeof entry['pausedDays'] === 'number'
        ? { pausedDays: entry['pausedDays'] }
        : {}),
      ...(typeof entry['overdueDays'] === 'number'
        ? { overdueDays: entry['overdueDays'] }
        : {}),
      ...(typeof entry['overdueBumps'] === 'number'
        ? { overdueBumps: entry['overdueBumps'] }
        : {}),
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
      ...(typeof entry['operation'] === 'string'
        ? { operation: entry['operation'] }
        : {}),
      ...(typeof entry['machineId'] === 'string' || entry['machineId'] === null
        ? { machineId: entry['machineId'] as string | null }
        : {}),
      ...(typeof entry['pausedReason'] === 'string' ||
      entry['pausedReason'] === null
        ? { pausedReason: entry['pausedReason'] as string | null }
        : {}),
      ...(typeof entry['pausedDay'] === 'number' || entry['pausedDay'] === null
        ? { pausedDay: entry['pausedDay'] as number | null }
        : {}),
      ...(typeof entry['nextEnablingTool'] === 'string'
        ? { nextEnablingTool: entry['nextEnablingTool'] }
        : {}),
    });
  }
  return rows.sort((left, right) => left.id.localeCompare(right.id));
}

/** Player-facing heading for an engine work-order status word. */
export function workOrderStatusLabel(status: string): string {
  const known: Readonly<Record<string, string>> = {
    active: 'Running',
    queued: 'Queued',
    paused: 'Paused',
    paused_weather: 'Paused - weather',
    paused_machine: 'Paused - machine',
    paused_operator: 'Paused - crew',
    overdue: 'Overdue',
    done: 'Done',
    cancelled: 'Cancelled',
    blocked: 'Blocked',
  };
  const label = known[status];
  if (label !== undefined) return label;
  const words = status.replace(/_/g, ' ').trim();
  return words.length === 0
    ? status
    : words.charAt(0).toUpperCase() + words.slice(1);
}

/** Player-facing wording for an engine paused-reason code. */
export function pausedReasonLabel(reason: string): string {
  const known: Readonly<Record<string, string>> = {
    weather: 'Paused - weather window closed',
    machine: 'Paused - machine unavailable',
    operator: 'Paused - operator unavailable',
    crew: 'Paused - crew unavailable',
    parts: 'Paused - waiting on parts',
    fuel: 'Paused - out of fuel',
    funds: 'Paused - not enough cash',
    capacity: 'Paused - no capacity',
    maintenance: 'Paused - machine needs service',
    service: 'Paused - machine needs service',
  };
  const label = known[reason];
  if (label !== undefined) return label;
  const words = reason.replace(/_/g, ' ').trim();
  return words.length === 0 ? reason : `Paused - ${words}`;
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
      <span className="font-medium">{order.operation}</span>
      <span className="font-mono text-[10px] text-muted-foreground">
        {order.id}
      </span>
      <span className="text-muted-foreground">{order.fieldId}</span>
      {order.seedUnits === undefined ? null : (
        <span className="tabular-nums text-muted-foreground">
          seed {order.seedUnits} {order.seedUnit ?? ''}
          {order.cropId === undefined ? '' : ` ${order.cropId}`}
          {order.seedExpenseCents === undefined
            ? ''
            : ` · ${money(order.seedExpenseCents)}`}
        </span>
      )}
      {order.enterpriseId === undefined ? null : (
        <Badge variant="outline">{order.enterpriseId}</Badge>
      )}
      <ProgressBar value={order.progressPct} />
      <span className="ml-auto flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground">
        <Badge variant="outline">
          priority {order.priority}
          {order.basePriority === undefined ||
          order.overdueBumps === undefined ||
          order.overdueBumps === 0
            ? ''
            : ` (${order.basePriority} + ${order.overdueBumps} bump${
                order.overdueBumps === 1 ? '' : 's'
              })`}
        </Badge>
        {order.bumpsRemaining === 0 ? (
          <Badge variant="secondary">bump cap reached</Badge>
        ) : order.nextBumpPriority === undefined ||
          order.nextBumpPriority === null ? null : (
          <span className="tabular-nums">
            next bump {order.nextBumpPriority}
            {order.bumpCap === undefined ? '' : ` (max +${order.bumpCap})`}
          </span>
        )}
        {order.status !== 'queued' ? null : (
          <span className="tabular-nums">
            queued since day {order.createdDay ?? order.createdTick}
          </span>
        )}
        {order.dueDay === null ? (
          <span>undated</span>
        ) : (
          <span className="tabular-nums">due day {order.dueDay}</span>
        )}
        {order.pausedReason === null ? null : (
          <span className="text-warning">
            {pausedReasonLabel(order.pausedReason)}
          </span>
        )}
        {order.operatorQualified === false ? (
          <span className="text-destructive">operator not qualified</span>
        ) : null}
        {order.daylightLegal === false ? <span>no daylight</span> : null}
        {order.machineServiceDue === true ? (
          <span className="text-warning">machine service due</span>
        ) : null}
        {order.stale === true ? (
          <span className="text-warning">dispatch stale</span>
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
        {capacity.totalMachines === undefined ? null : (
          <span className="tabular-nums text-muted-foreground">
            fleet {capacity.totalMachines} ·{' '}
            {capacity.outOfServiceMachines ?? 0} out of service ·{' '}
            {capacity.lowConditionMachines ?? 0} below 50% condition
          </span>
        )}
        <span className="tabular-nums text-muted-foreground">
          {capacity.serviceableTrucks} serviceable truck
          {capacity.serviceableTrucks === 1 ? '' : 's'}
          {capacity.truckSlotsBound === undefined
            ? ''
            : ` · ${capacity.truckSlotsBound} bound`}
          {capacity.truckSlotsFree === undefined
            ? ''
            : ` / ${capacity.truckSlotsFree} free`}
        </span>
      </div>
      <div className="flex flex-wrap gap-3 tabular-nums">
        <span>active {capacity.active}</span>
        <span>queued {capacity.queued}</span>
        <span>paused {capacity.paused}</span>
      </div>
      {capacity.phase === undefined ? null : (
        <p className="text-[11px] text-muted-foreground">
          {capacity.phase} phase · window {capacity.windowHours ?? 0}h · field{' '}
          {capacity.fieldHours ?? 0}h · crew {capacity.crewHours ?? 0}h ·
          machine {capacity.machineHours ?? 0}h · truck{' '}
          {capacity.truckHours ?? 0}h
        </p>
      )}
      {capacity.phases === undefined || capacity.phases.length === 0 ? null : (
        <div className="overflow-auto">
          <table className="w-full text-[10px] tabular-nums">
            <caption className="pb-1 text-left uppercase tracking-wide text-muted-foreground">
              Per-phase capacity
            </caption>
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th scope="col" className="py-0.5 font-medium">
                  Phase
                </th>
                <th scope="col" className="py-0.5 text-right font-medium">
                  Field
                </th>
                <th scope="col" className="py-0.5 text-right font-medium">
                  Crew
                </th>
                <th scope="col" className="py-0.5 text-right font-medium">
                  Machine
                </th>
                <th scope="col" className="py-0.5 text-right font-medium">
                  Truck
                </th>
              </tr>
            </thead>
            <tbody>
              {capacity.phases.map((row) => (
                <tr key={row.phase} className="border-b border-border/50">
                  <th scope="row" className="py-0.5 text-left font-normal">
                    {row.phase}
                  </th>
                  <td className="py-0.5 text-right">{row.fieldHours}h</td>
                  <td className="py-0.5 text-right">{row.crewHours}h</td>
                  <td className="py-0.5 text-right">{row.machineHours}h</td>
                  <td className="py-0.5 text-right">{row.truckHours}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {capacity.overheadReserveHours === undefined ? (
        <p className="text-[11px] text-muted-foreground">
          Crew-hour bar and overhead reserve are not published in the
          observation; schedulable trucks is not reported either.
        </p>
      ) : (
        <p className="text-[11px] text-muted-foreground">
          overhead reserve {capacity.overheadReserveHours} crew-hours
          {capacity.overheadReserveHoursPerDay === undefined
            ? ''
            : ` (${capacity.overheadReserveHoursPerDay} h/day)`}
        </p>
      )}
      {hasCapacityTool && onOpenTool !== undefined ? (
        <Button
          size="sm"
          variant="outline"
          title={toolLabel('get_action_capacity')}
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
      /work_order|scheduler/.test(`${action.toolName} ${action.domain ?? ''}`),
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
                  {workOrderStatusLabel(group.status)} ({group.orders.length})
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
                  <span className="font-medium">{order.operation}</span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {order.id}
                  </span>
                  {order.enterpriseId === undefined ? null : (
                    <Badge variant="outline">{order.enterpriseId}</Badge>
                  )}
                  <Badge variant="outline">priority {order.priority}</Badge>
                  {order.basePriority === undefined ||
                  order.overdueBumps === undefined ||
                  order.overdueBumps === 0 ? null : (
                    <span className="text-[10px] text-muted-foreground tabular-nums">
                      {order.basePriority} + {order.overdueBumps} bump
                      {order.overdueBumps === 1 ? '' : 's'}
                      {order.bumpCap === undefined
                        ? ''
                        : ` (max +${order.bumpCap})`}
                      {order.bumpsRemaining === 0
                        ? ' cap reached'
                        : order.nextBumpPriority === undefined ||
                            order.nextBumpPriority === null
                          ? ''
                          : `, next ${order.nextBumpPriority}`}
                    </span>
                  )}
                  <span className="text-[10px] text-muted-foreground">
                    {order.dueDay === null
                      ? 'undated'
                      : `due day ${order.dueDay}`}
                  </span>
                  {order.fairness === undefined ? null : (
                    <>
                      <span className="tabular-nums text-[10px] text-muted-foreground">
                        waited{' '}
                        {order.fairness.waitDays ?? order.fairness.waitTicks}{' '}
                        {order.fairness.waitDays === undefined
                          ? 'ticks'
                          : 'days'}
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
                  row.autoCancelDays === undefined ||
                  row.pausedDays === undefined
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
                      {row.operation === undefined ? null : (
                        <span className="font-medium">{row.operation}</span>
                      )}
                      {row.pausedReason === undefined ||
                      row.pausedReason === null ? null : (
                        <span className="text-warning">
                          {pausedReasonLabel(row.pausedReason)}
                        </span>
                      )}
                      {remaining === 1 ? (
                        <Badge variant="destructive">
                          last day before auto-cancel
                        </Badge>
                      ) : null}
                      {(row.overdueDays ?? 0) > 0 ? (
                        <Badge variant="destructive">
                          overdue {row.overdueDays}d
                        </Badge>
                      ) : null}
                      {row.overdueBumps === undefined ||
                      row.overdueBumps === 0 ? null : (
                        <span className="text-[10px] text-muted-foreground">
                          bumps {row.overdueBumps}
                          {row.bumpCap === undefined ? '' : `/${row.bumpCap}`}
                          {row.bumpCap !== undefined &&
                          row.overdueBumps >= row.bumpCap
                            ? ' (cap reached)'
                            : ''}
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
                        {row.autoCancelDays === undefined
                          ? 'Auto-cancel window not published.'
                          : row.pausedDays === undefined
                            ? `Auto-cancels after ${row.autoCancelDays} paused days; paused days not published.`
                            : 'Auto-cancel window not published.'}
                        {row.pausedDay === undefined || row.pausedDay === null
                          ? ''
                          : ` Paused since day ${row.pausedDay}.`}
                      </p>
                    ) : (
                      <div className="flex items-center gap-2">
                        <progress
                          aria-label={`Paused ${row.pausedDays ?? 0} of ${row.autoCancelDays} days before auto-cancel`}
                          className="h-1.5 flex-1 overflow-hidden rounded accent-warning"
                          value={row.pausedDays ?? 0}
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
