import type { TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { asRecord } from '@/game/format.ts';
import { money } from '@/lib/format';
import type { DeskProps } from './desk-types';

/** Where one "Needs you" row came from, so the queue never blurs feeds. */
export type NeedsYouSource = 'work order' | 'deadline' | 'alert' | 'notice';

export interface NeedsYouRow {
  readonly id: string;
  readonly source: NeedsYouSource;
  readonly label: string;
  readonly detail: string;
  readonly due?: string;
  /** Lower sorts first: overdue work, then near deadlines, then the rest. */
  readonly urgency: number;
  readonly tool?: string;
  readonly entity?: { readonly kind: string; readonly id: string };
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function number(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

/**
 * One actionable row per thing the engine says needs attention, ordered by
 * due urgency rather than tool name. Only published fields are read; a row
 * without an enabling tool stays visible and says so.
 */
export function needsYouRows(context: TurnContext): NeedsYouRow[] {
  const rows: NeedsYouRow[] = [];
  const orders = new Map(
    (context.workOrders ?? []).map((order) => [order.id, order]),
  );
  const carryover = asRecord(context.desks?.carryover);
  for (const raw of Array.isArray(carryover['orders'])
    ? carryover['orders']
    : []) {
    const entry = asRecord(raw);
    const id = text(entry['id']);
    if (id === undefined) continue;
    const order = orders.get(id);
    const pausedDays = number(entry['pausedDays']) ?? 0;
    const overdueDays = number(entry['overdueDays']) ?? 0;
    const bumps = number(entry['overdueBumps']) ?? 0;
    const bumpCap = number(entry['bumpCap']);
    const autoCancelDays = number(entry['autoCancelDays']);
    const holdDays = number(entry['machineHoldRemainingDays']);
    const reasons: string[] = [];
    if (overdueDays > 0) reasons.push(`overdue ${overdueDays}d`);
    if (pausedDays > 0) reasons.push(`paused ${pausedDays}d`);
    if (autoCancelDays !== undefined)
      reasons.push(`auto-cancels in ${Math.max(0, autoCancelDays - pausedDays)}d`);
    if (bumps > 0)
      reasons.push(
        `priority bumps ${bumps}${bumpCap === undefined ? '' : `/${bumpCap}`}`,
      );
    if (holdDays !== undefined && holdDays > 0)
      reasons.push(`machine held ${holdDays}d more`);
    if (entry['windowOpen'] === false) reasons.push('resume window closed');
    rows.push({
      id: `work-order:${id}`,
      source: 'work order',
      label: `${order?.operation ?? String(entry['status'] ?? 'work order')} ${id}`,
      detail: reasons.join(' · ') || 'waiting on the scheduler',
      ...(order?.dueDay === null || order?.dueDay === undefined
        ? {}
        : { due: `due day ${order.dueDay}` }),
      urgency: overdueDays > 0 ? -overdueDays : 100 + pausedDays,
      tool: 'activate_work_order',
      ...(order?.fieldId === undefined
        ? {}
        : { entity: { kind: 'field', id: order.fieldId } }),
    });
  }
  context.deadlines.forEach((raw, index) => {
    const entry = asRecord(raw);
    const days = number(entry['daysUntil']);
    const kind = text(entry['kind']) ?? 'deadline';
    const id = text(entry['id']) ?? `${kind}-${index}`;
    const amount = number(entry['amountCents']);
    const tiers = Array.isArray(entry['lateTiers'])
      ? entry['lateTiers'].length
      : 0;
    const parts = [
      days === undefined
        ? 'due day not published'
        : days < 0
          ? `${-days}d late`
          : `in ${days}d`,
      ...(amount === undefined ? [] : [money(amount)]),
      ...(tiers === 0
        ? []
        : [`${tiers} late-planting tier${tiers === 1 ? '' : 's'}`]),
    ];
    rows.push({
      id: `deadline:${id}`,
      source: 'deadline',
      label: kind,
      detail: parts.join(' · '),
      urgency: days ?? 500,
      ...(text(entry['enablingTool']) === undefined
        ? {}
        : { tool: text(entry['enablingTool']) }),
    });
  });
  context.alerts.forEach((raw, index) => {
    const entry = asRecord(raw);
    const message = text(entry['message']) ?? 'Alert';
    const id = text(entry['id']) ?? `alert-${index}`;
    const kind = text(entry['kind']);
    rows.push({
      id: `alert:${id}`,
      source: 'alert',
      label: message,
      detail: text(entry['severity']) ?? 'severity not published',
      urgency: 200 + index,
      ...(text(entry['enablingTool']) === undefined
        ? {}
        : { tool: text(entry['enablingTool']) }),
      ...(kind === undefined ? {} : { entity: { kind, id } }),
    });
  });
  (context.notices ?? []).forEach((notice, index) => {
    if (notice.enablingTool === undefined) return;
    rows.push({
      id: `notice:${notice.id}`,
      source: 'notice',
      label: notice.message,
      detail: `day ${notice.day} · ${notice.phase}`,
      urgency: 300 + index,
      tool: notice.enablingTool,
    });
  });
  return rows.sort(
    (left, right) => left.urgency - right.urgency || left.id.localeCompare(right.id),
  );
}

export interface FreshnessState {
  readonly stale: boolean;
  readonly label: string;
}

/** Phase stamp for the served context; stale when the session moved past it. */
export function freshnessState(context: TurnContext): FreshnessState {
  const builtAt = context.builtAt;
  if (builtAt === undefined) {
    return { stale: false, label: 'Build time not published' };
  }
  const stale =
    builtAt.day !== context.session.day ||
    builtAt.phase !== context.session.phase;
  const built = `Built at ${builtAt.phase}, day ${builtAt.day}`;
  return {
    stale,
    label: stale
      ? `${built} - the farm has moved since; refresh for live values`
      : `${built} · live`,
  };
}

export interface CashRow {
  readonly label: string;
  readonly state: 'settled' | 'estimate' | 'unavailable';
  readonly value?: string;
  readonly detail?: string;
}

/**
 * Cash strip: settled cash and debt, the engine's 14-day projection labelled
 * as an estimate, and an explicit "not published" row for committed cash.
 */
export function cashStripRows(context: TurnContext): CashRow[] {
  const cashFlow = context.cashFlow;
  return [
    {
      label: 'Cash on hand',
      state: 'settled',
      value: money(context.finance.cashCents),
    },
    {
      label: 'Debt',
      state: 'settled',
      value: money(context.finance.debtCents),
    },
    ...(cashFlow === undefined
      ? [
          {
            label: 'Cash flow',
            state: 'unavailable' as const,
            detail: 'Not published by the observation.',
          },
        ]
      : [
          {
            label: `Payables · ${cashFlow.horizonDays}d`,
            state: 'estimate' as const,
            value: money(cashFlow.payableCents),
            detail: cashFlow.critical
              ? 'Exceeds cash on hand in the window.'
              : 'Engine projection, not settled cash.',
          },
          ...(cashFlow.overdueCents <= 0
            ? []
            : [
                {
                  label: 'Overdue now',
                  state: 'estimate' as const,
                  value: money(cashFlow.overdueCents),
                },
              ]),
          {
            label: 'Runway',
            state: 'estimate' as const,
            value:
              cashFlow.runwayDays === null
                ? 'not reached'
                : `${cashFlow.runwayDays}d`,
            detail:
              cashFlow.runwayDays === null
                ? 'Cash covers every payable in the window.'
                : 'Days until cash runs out against the window.',
          },
        ]),
    {
      label: 'Committed',
      state: 'unavailable',
      detail: 'Not published - the observation carries no committed cash.',
    },
  ];
}

function cashClass(state: CashRow['state']): string {
  return state === 'estimate'
    ? 'border-b border-dotted'
    : state === 'unavailable'
      ? 'text-muted-foreground'
      : '';
}

/**
 * Farm Desk: freshness stamp, domain strip, "Needs you" queue and cash strip.
 * It reads the observation only and offers a verb when the engine names one.
 */
export function FarmDesk({
  context,
  actions,
  onOpenTool,
  onOpenRecord,
}: Pick<DeskProps, 'context' | 'actions'> & {
  onOpenTool?: (tool: string) => void;
  onOpenRecord?: (kind: string, id: string) => void;
}) {
  const freshness = freshnessState(context);
  const rows = needsYouRows(context).slice(0, 8);
  const cashRows = cashStripRows(context);
  const availableTools = new Set(
    actions.filter((action) => action.available).map((action) => action.toolName),
  );
  const domains = context.domains ?? [];
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>Farm desk</CardTitle>
          <p className="text-xs text-muted-foreground">
            Day {context.session.day} · {context.session.phase} ·{' '}
            {context.roundBudget.left} actions left
          </p>
        </div>
        <span
          className={`rounded border px-2 py-0.5 text-[11px] ${
            freshness.stale
              ? 'border-warning/60 bg-warning/10 text-warning'
              : 'text-muted-foreground'
          }`}
        >
          {freshness.label}
        </span>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div>
          <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Active domains
          </h3>
          {domains.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Domains not published.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1">
              {domains.map((domain) => (
                <Badge key={domain} variant="secondary">
                  {domain}
                </Badge>
              ))}
              <span className="text-[10px] text-muted-foreground">
                only active domains are published; inactive ones are not
                reported
              </span>
            </div>
          )}
        </div>

        <div>
          <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Needs you ({rows.length})
          </h3>
          {rows.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Nothing needs you right now. The farm may still have changed -
              check the journal notices.
            </p>
          ) : (
            <ul className="space-y-1">
              {rows.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-baseline gap-1.5 rounded border px-2 py-1 text-xs"
                >
                  <Badge variant="outline">{row.source}</Badge>
                  <span className="min-w-0 flex-1">{row.label}</span>
                  {row.due === undefined ? null : (
                    <span className="text-[10px] text-muted-foreground">
                      {row.due}
                    </span>
                  )}
                  <span className="text-[10px] text-muted-foreground">
                    {row.detail}
                  </span>
                  {row.entity === undefined || onOpenRecord === undefined ? null : (
                    <button
                      type="button"
                      onClick={() =>
                        row.entity === undefined
                          ? undefined
                          : onOpenRecord(row.entity.kind, row.entity.id)
                      }
                      className="rounded-full border px-1.5 py-0.5 text-[10px] hover:bg-muted"
                    >
                      {row.entity.kind}: {row.entity.id}
                    </button>
                  )}
                  {row.tool === undefined ||
                  onOpenTool === undefined ||
                  !availableTools.has(row.tool) ? null : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 px-2 text-[11px]"
                      onClick={() => {
                        if (row.tool !== undefined) onOpenTool(row.tool);
                      }}
                    >
                      Open {row.tool}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Cash
          </h3>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
            {cashRows.map((row) => (
              <div key={row.label} className="contents">
                <dt className="text-muted-foreground">
                  {row.label}
                  {row.state === 'estimate' ? ' (estimate)' : ''}
                </dt>
                <dd className={`text-right tabular-nums ${cashClass(row.state)}`}>
                  {row.value ?? row.detail ?? 'not published'}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {(context.pendingInputs ?? []).length === 0 ? null : (
          <div>
            <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Inputs on the way
            </h3>
            <ul className="space-y-0.5 text-xs">
              {(context.pendingInputs ?? []).map((input) => (
                <li
                  key={`${input.productId}-${input.dueYearIndex}-${input.dueDay}`}
                  className="flex flex-wrap justify-between gap-2"
                >
                  <span className="font-mono">{input.productId}</span>
                  <span className="tabular-nums">{input.quantity}</span>
                  <span className="text-muted-foreground">
                    due day {input.dueDay}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
