import type { TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { automationStatusSlice } from '@/game/automation-plan';
import { describeFarmDelta, type FarmDelta } from '@/game/feedback';
import { asRecord } from '@/game/format';
import { phaseGlyph, phaseGradient } from '@/game/phase-style';
import type { GameSuggestion } from '@/game/suggestions';
import { toolLabel } from '@/game/tool-labels';
import { farmhandLine } from '@/game/voice';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Day recap dialog]]
export type NightCloseState = 'done' | 'waiting' | 'blocked' | 'not published';

export interface NightCloseRow {
  readonly label: string;
  readonly state: NightCloseState;
  readonly detail: string;
  readonly tool?: string;
}

/**
 * The engine's Night Close order as four rows. Only values the observation
 * publishes fill a row; a step with no projection says so instead of guessing.
 */
export function nightCloseRows(
  context: TurnContext | undefined,
): NightCloseRow[] {
  if (context === undefined) return [];
  const backlog = context.reviewBacklog;
  const night = context.nightClose;
  const labour = context.desks?.labour;
  const crew = (context.workers ?? []).length;
  return [
    {
      label: 'Delegation review',
      state: backlog === undefined ? 'done' : 'blocked',
      detail:
        backlog === undefined
          ? 'No critical delegated task is awaiting review.'
          : `${backlog.criticalUnreviewed} critical delegated task(s) unreviewed - payroll waits on them.`,
      tool: backlog === undefined ? undefined : 'get_task_queue',
    },
    {
      label: 'Worker performance',
      state: 'not published',
      detail:
        crew === 0
          ? 'No hired crew; per-worker Night results are not projected.'
          : `${crew} crew on the books; per-worker Night results are not projected - open get_worker_performance.`,
      tool: 'get_worker_performance',
    },
    {
      label: 'Finance close',
      state: night === undefined ? 'waiting' : 'done',
      detail:
        night === undefined
          ? 'No settled day result is published yet.'
          : `Day ${night.day}: ${money(night.netCents)} net · revenue ${money(night.revenueCents)} · expenses ${money(night.expensesCents)} · ${night.postingCount} posting(s).`,
    },
    {
      label: 'Payroll',
      state: 'not published',
      detail:
        labour !== undefined && labour.assessedPenaltyCents > 0
          ? `Labour penalties ${money(labour.assessedPenaltyCents)} are posted; a payroll preview is not published.`
          : 'A payroll preview is not published - open pay_payroll to quote the settlement.',
      tool: 'pay_payroll',
    },
  ];
}

const STATE_WORD: Record<NightCloseState, string> = {
  done: 'done',
  waiting: 'waiting',
  blocked: 'blocked',
  'not published': 'not published',
};

function NightGuards({ context }: { context: TurnContext }) {
  const guards = context.guards;
  if (guards === undefined) return null;
  const locks = guards.locks ?? [];
  return (
    <section className="mt-3 space-y-1">
      <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        Night guard state
      </h3>
      {locks.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No repeated-failure guard locks are recorded.
        </p>
      ) : (
        <ul className="space-y-0.5 text-xs text-muted-foreground">
          {locks.map((lock) => (
            <li key={lock.tool}>
              {toolLabel(lock.tool)} · {lock.failures} identical failure
              {lock.failures === 1 ? '' : 's'} ·{' '}
              {lock.locked
                ? `locked until ${lock.clearingPhase}`
                : 'not locked'}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const STATE_CLASS: Record<NightCloseState, string> = {
  done: 'text-success',
  waiting: 'text-muted-foreground',
  blocked: 'text-warning',
  'not published': 'text-muted-foreground',
};

/**
 * Asset rack's last-night line: one row per automation execution with the
 * asset it belongs to, whether it applied and the engine's reason. A skipped
 * rule is shown as a muted negative, never a silent success.
 */
function AutomationLastNight({ context }: { context: TurnContext }) {
  const automation = automationStatusSlice(
    asRecord(context.desks?.infrastructure)['automation'],
  );
  const executions = automation.lastNightExecutions ?? [];
  if (executions.length === 0) return null;
  const labels = new Map(
    automation.assets.map((asset) => [asset.assetId, asset.label]),
  );
  return (
    <div className="space-y-1 rounded border p-2 text-xs">
      <p className="font-medium">
        Last night automation
        {automation.lastNightDay === undefined
          ? ''
          : ` · day ${automation.lastNightDay}`}
      </p>
      <ul className="space-y-0.5">
        {executions.map((execution) => {
          const assetId = execution.ruleId.replace(/^asset:/, '');
          return (
            <li key={execution.ruleId} className="flex flex-wrap gap-1.5">
              <span className="font-mono text-[10px]">{assetId}</span>
              <span className="text-muted-foreground">
                {labels.get(assetId) ?? execution.kind}
              </span>
              <span
                className={
                  execution.applied ? 'text-success' : 'text-muted-foreground'
                }
              >
                {execution.applied ? 'ran' : 'did not run'}
              </span>
              {execution.reason === undefined ? null : (
                <span className="text-muted-foreground">
                  - {execution.reason}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-[11px] text-muted-foreground">
        Wear is charged once per night only when an asset did work; no condition
        history is projected.
      </p>
    </div>
  );
}

function NightCloseSection({ context }: { context: TurnContext }) {
  const rows = nightCloseRows(context);
  if (rows.length === 0) return null;
  const night = context.nightClose;
  const blocked = rows.filter((row) => row.state === 'blocked');
  return (
    <section className="mt-4 space-y-1">
      <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        Night close · fixed order
      </h3>
      {night === undefined ? (
        <p className="text-xs text-muted-foreground">
          The Night close record is not published yet for the last day - that is
          not the same as a quiet night.
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          {(night.notices ?? []).length === 0
            ? 'Quiet night: no warnings waited for you.'
            : `${(night.notices ?? []).length} warning${(night.notices ?? []).length === 1 ? '' : 's'} waited for you overnight.`}
        </p>
      )}
      {blocked.length === 0 ? null : (
        <p className="rounded border border-warning/60 bg-warning/10 px-2 py-1 text-xs">
          Nothing was settled for {blocked.map((row) => row.label).join(', ')}:{' '}
          {blocked[0]?.detail}
        </p>
      )}
      <ol className="space-y-1 text-sm">
        {rows.map((row) => (
          <li key={row.label} className="flex flex-wrap items-baseline gap-2">
            <span className="font-medium">{row.label}</span>
            <span
              className={`rounded border px-1 text-[10px] uppercase tracking-wide ${STATE_CLASS[row.state]}`}
            >
              {STATE_WORD[row.state]}
            </span>
            <span className="text-xs text-muted-foreground">{row.detail}</span>
            {row.tool === undefined ? null : (
              <code
                className="rounded bg-muted px-1 text-[10px]"
                title={row.tool}
              >
                {toolLabel(row.tool)}
              </code>
            )}
          </li>
        ))}
      </ol>
      <p className="text-[11px] text-muted-foreground">
        The close runs labour, then performance, then finance; it cannot be
        reordered from the UI.
      </p>
      <AutomationLastNight context={context} />
      {night === undefined ? null : (
        <div className="space-y-1 rounded border p-2 text-xs">
          <p className="font-medium">Settled on day {night.day}</p>
          {night.settlementRows === undefined ||
          night.settlementRows.length === 0 ? null : (
            <div>
              <p className="font-medium">Settlement ticket · by category</p>
              <ul className="space-y-0.5">
                {night.settlementRows.map((row) => (
                  <li
                    key={row.postingId}
                    className="flex flex-wrap items-baseline gap-1.5"
                  >
                    <Badge variant="outline">{row.category}</Badge>
                    <span>{row.memo}</span>
                    <span className="tabular-nums">{money(row.paidCents)}</span>
                    <span className="ml-auto text-muted-foreground">
                      order {row.postingId}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {night.orderChanges === undefined ||
          night.orderChanges.length === 0 ? null : (
            <div>
              <p className="font-medium">Order changes · last Night</p>
              <ul className="space-y-0.5">
                {night.orderChanges.map((change) => (
                  <li
                    key={`${change.kind}:${change.orderId}`}
                    className="flex flex-wrap items-baseline gap-1.5"
                  >
                    <Badge
                      variant={
                        change.kind === 'auto-cancelled'
                          ? 'destructive'
                          : 'outline'
                      }
                    >
                      {change.kind}
                    </Badge>
                    <span title={change.orderId}>{change.orderId}</span>
                    {change.detail === undefined ? null : (
                      <span className="text-muted-foreground">
                        {change.detail}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {night.completedWorkOrders.length === 0 ? null : (
            <p>
              Completed:{' '}
              {night.completedWorkOrders
                .map((order) => {
                  const extras = [
                    order.cropId === undefined
                      ? undefined
                      : `${order.seedUnits ?? '?'} ${order.seedUnit ?? ''} ${order.cropId}`.trim(),
                    order.seedExpenseCents === undefined
                      ? undefined
                      : `cost ${money(order.seedExpenseCents)}`,
                    order.terminalDay === undefined
                      ? undefined
                      : `settled day ${order.terminalDay}${
                          order.terminalPhase === undefined
                            ? ''
                            : ` ${order.terminalPhase}`
                        }`,
                    order.receiptId === undefined
                      ? undefined
                      : `receipt ${order.receiptId}`,
                  ].filter((entry): entry is string => entry !== undefined);
                  return `${order.operation} ${order.id} (${order.acres} ac${
                    order.areaRateAcH === undefined
                      ? ''
                      : `, ${order.areaRateAcH} ac/h`
                  }${
                    order.lastProgressHours === undefined
                      ? ''
                      : `, ${order.lastProgressHours} h last tick`
                  }${extras.length === 0 ? '' : ` · ${extras.join(' · ')}`})`;
                })
                .join(', ')}
            </p>
          )}
          {night.failedWorkOrders === undefined ||
          night.failedWorkOrders.length === 0 ? null : (
            <p className="text-destructive">
              Failed:{' '}
              {night.failedWorkOrders
                .map(
                  (order) =>
                    `${order.operation} ${order.id}${order.reason === null ? '' : ` - ${order.reason}`}`,
                )
                .join(', ')}
            </p>
          )}
          {night.pausedWorkOrders === undefined ||
          night.pausedWorkOrders.length === 0 ? null : (
            <p>
              Paused:{' '}
              {night.pausedWorkOrders
                .map(
                  (order) =>
                    `${order.operation} ${order.id} (${order.status}${order.reason === null ? '' : `: ${order.reason}`})`,
                )
                .join(', ')}
            </p>
          )}
          {night.cancelledWorkOrders === undefined ||
          night.cancelledWorkOrders.length === 0 ? null : (
            <p>
              Cancelled:{' '}
              {night.cancelledWorkOrders
                .map(
                  (order) =>
                    `${order.operation} ${order.id}${order.reason === null ? '' : ` - ${order.reason}`}`,
                )
                .join(', ')}
            </p>
          )}
          {night.dueYesterday === undefined ||
          night.dueYesterday.length === 0 ? null : (
            <p>
              Came due:{' '}
              {night.dueYesterday
                .map(
                  (item) =>
                    `${item.kind} ${item.id}${item.amountCents === null ? '' : ` ${money(item.amountCents)}`}`,
                )
                .join(', ')}
            </p>
          )}
          {night.harvestsYesterday === undefined ||
          night.harvestsYesterday.length === 0 ? null : (
            <p>
              Harvested:{' '}
              {night.harvestsYesterday
                .map(
                  (line) =>
                    `${line.cropId} ${line.bushels} bu over ${line.acres} ac${
                      line.exposureLossBushels === undefined
                        ? ''
                        : ` (exposure loss ${line.exposureLossBushels} bu)`
                    }`,
                )
                .join(', ')}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function NightCrewMachines({ context }: { context: TurnContext }) {
  const workers = context.workers ?? [];
  const machines = context.machines ?? [];
  if (workers.length === 0 && machines.length === 0) return null;
  const onDuty = workers.filter(
    (worker) => (worker.hoursUsedToday ?? 0) > 0,
  ).length;
  const resting = workers.length - onDuty;
  const parked = machines.filter((machine) => machine.laidUp === true).length;
  return (
    <section className="mt-3 space-y-1">
      <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        Night crew &amp; machines
      </h3>
      <ul className="space-y-0.5 text-xs text-muted-foreground">
        <li>On duty today: {onDuty}</li>
        <li>Resting: {resting}</li>
        <li>Parked (laid-up) machines: {parked}</li>
      </ul>
    </section>
  );
}

export function DayRecapDialog({
  open,
  day,
  nextDay,
  delta,
  suggestions,
  context,
  onClose,
}: {
  open: boolean;
  day: number;
  nextDay: number;
  delta: FarmDelta;
  suggestions: readonly GameSuggestion[];
  context?: TurnContext;
  onClose: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLDivElement>(open);
  if (!open) return null;
  const lines = describeFarmDelta(delta);
  const settledCashCents = context?.nightClose?.netCents;
  const cashReconciles =
    settledCashCents === undefined
      ? undefined
      : delta.cashDeltaCents === settledCashCents;
  const phase = context?.session.phase ?? 'morning';
  const voice = farmhandLine({
    day: nextDay,
    phase,
    ...(context?.calendar?.season === undefined
      ? {}
      : { season: context.calendar.season }),
    cashDeltaCents: delta.cashDeltaCents,
    newMessages: delta.newMessages,
  });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Day ${day} recap`}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return;
          event.stopPropagation();
          onClose();
        }}
        className="fb-rise max-h-[90vh] w-full max-w-lg overflow-auto rounded-xl border bg-background p-5 shadow-xl"
      >
        <div
          className={`fb-stamp relative mb-3 overflow-hidden rounded-lg bg-gradient-to-r px-3 py-2 ${phaseGradient(phase)}`}
        >
          <span
            aria-hidden="true"
            className="fb-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-background/50 to-transparent"
          />
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Day {day} complete
          </p>
          <h2 className="text-xl font-semibold">
            {phaseGlyph(phase)} Day {nextDay} begins
          </h2>
        </div>
        <blockquote className="mb-2 border-l-2 border-primary/40 pl-2 text-sm italic text-muted-foreground">
          “{voice}”
          <footer className="mt-0.5 text-[10px] uppercase tracking-wide not-italic">
            The farmhand
          </footer>
        </blockquote>
        {lines.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No major changes overnight.
          </p>
        ) : (
          <ul className="mt-2 space-y-0.5 text-sm">
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
        {settledCashCents === undefined || cashReconciles === undefined ? null : (
          <p
            className={`mt-2 text-[11px] ${
              cashReconciles ? 'text-muted-foreground' : 'text-warning'
            }`}
          >
            Reconciled: cash delta {money(delta.cashDeltaCents)} vs settled day
            net {money(settledCashCents)} -{' '}
            {cashReconciles ? 'matches' : 'differs'}.
          </p>
        )}
        {context === undefined ? null : <NightCloseSection context={context} />}
        {context === undefined ? null : <NightCrewMachines context={context} />}
        {context === undefined ? null : <NightGuards context={context} />}
        <h3 className="mt-4 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          What to do next
        </h3>
        <ul className="mt-1 space-y-1 text-sm">
          {suggestions.map((suggestion) => (
            <li key={suggestion.id}>
              <span className="font-medium">{suggestion.label}</span>{' '}
              <span className="text-muted-foreground">{suggestion.reason}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center justify-end gap-3">
          {context?.session.sessionId === undefined ? null : (
            <a
              className="text-xs underline"
              href={`/game?session=${encodeURIComponent(context.session.sessionId)}`}
            >
              New day - full view
            </a>
          )}
          <Button size="sm" onClick={onClose}>
            Start day {nextDay}
          </Button>
        </div>
      </div>
    </div>
  );
}
