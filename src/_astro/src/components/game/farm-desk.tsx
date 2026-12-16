import type { TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { asRecord } from '@/game/format.ts';
import {
  humanDomain,
  humanToolName,
  toolDisplayName,
} from '@/game/tool-labels.ts';
import { money } from '@/lib/format';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Farm desk]]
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
      reasons.push(
        `auto-cancels in ${Math.max(0, autoCancelDays - pausedDays)}d`,
      );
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
      label: humanToolName(kind),
      detail: parts.join(' · '),
      urgency: days ?? 500,
      ...(text(entry['enablingTool']) === undefined
        ? {}
        : { tool: text(entry['enablingTool']) }),
    });
  });
  const alertRowsByTool = new Map<
    string,
    { readonly index: number; count: number; readonly baseDetail: string }
  >();
  context.alerts.forEach((raw, index) => {
    const entry = asRecord(raw);
    const message = text(entry['message']) ?? 'Alert';
    const id = text(entry['id']) ?? `alert-${index}`;
    const kind = text(entry['kind']);
    const tool = text(entry['enablingTool']);
    if (tool !== undefined) {
      const existing = alertRowsByTool.get(tool);
      if (existing !== undefined) {
        const row = rows[existing.index];
        if (row !== undefined) {
          existing.count += 1;
          rows[existing.index] = {
            ...row,
            detail: `${existing.baseDetail} · +${existing.count - 1} more`,
          };
        }
        return;
      }
    }
    const detail = text(entry['severity']) ?? 'severity not published';
    if (tool !== undefined) {
      alertRowsByTool.set(tool, {
        index: rows.length,
        count: 1,
        baseDetail: detail,
      });
    }
    rows.push({
      id: `alert:${id}`,
      source: 'alert',
      label: message,
      detail,
      urgency: 200 + index,
      ...(tool === undefined ? {} : { tool }),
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
    (left, right) =>
      left.urgency - right.urgency || left.id.localeCompare(right.id),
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

/** One domain group on the Opportunity Board, in engine rank order. */
export interface OpportunityGroup {
  readonly domain: string;
  readonly cards: NonNullable<TurnContext['opportunities']>;
}

export interface OpportunityBoardState {
  readonly cards: NonNullable<TurnContext['opportunities']>;
  readonly groups: readonly OpportunityGroup[];
  readonly candidates?: number;
  readonly catalog?: number;
  /** True when the slice claims more cards than the engine counts available. */
  readonly mismatch: boolean;
}

/**
 * Groups the opportunity slice by the domain of the tool that pursues each
 * card. Domain is the tool registry's own label, read from the published tool
 * list; a card whose tool is not in the list falls into `other`. Groups keep
 * the engine's rank order - the first card of a group fixes its position.
 */
export function opportunityGroups(
  cards: NonNullable<TurnContext['opportunities']>,
  tools: readonly { readonly name: string; readonly domain: string }[],
): OpportunityGroup[] {
  const domainByTool = new Map(tools.map((tool) => [tool.name, tool.domain]));
  const groups = new Map<string, OpportunityGroup['cards'][number][]>();
  for (const card of cards) {
    const domain = domainByTool.get(card.tool) ?? 'other';
    const bucket = groups.get(domain);
    if (bucket === undefined) {
      groups.set(domain, [card]);
    } else {
      bucket.push(card);
    }
  }
  return [...groups].map(([domain, grouped]) => ({
    domain,
    cards: grouped,
  }));
}

/**
 * The opportunity slice plus the engine totals it was cut from. The count is
 * the engine's own available-lever count; nothing is re-ranked here.
 */
export function opportunityBoardState(
  context: TurnContext,
): OpportunityBoardState {
  const cards = context.opportunities ?? [];
  const candidates = context.opportunityCandidates;
  const catalog = context.opportunityCatalog;
  return {
    cards,
    groups: opportunityGroups(cards, context.tools ?? []),
    ...(candidates === undefined ? {} : { candidates }),
    ...(catalog === undefined ? {} : { catalog }),
    mismatch: candidates !== undefined && cards.length > candidates,
  };
}

/**
 * Opportunity Board: the engine's bounded, relevance-ordered lever slice with
 * a reconciled footer. A card names its prerequisite and the tool that
 * pursues it; value, effort, distance and expiry are not published, so they
 * are stated as missing rather than estimated.
 */
export function OpportunityBoard({
  context,
  actions,
  onOpenTool,
}: Pick<DeskProps, 'context' | 'actions'> & {
  onOpenTool?: (tool: string) => void;
}) {
  const board = opportunityBoardState(context);
  if (board.cards.length === 0 && board.candidates === undefined) return null;
  const availableTools = new Set(
    actions
      .filter((action) => action.available)
      .map((action) => action.toolName),
  );
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-medium">Opportunity board</h3>
          <p className="text-xs text-muted-foreground">
            Ranked by the engine's own relevance order
          </p>
        </div>
        {board.cards.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No lever is available right now. A domain that activates later in
            the season brings new offers; which domain is quiet is not
            published.
          </p>
        ) : (
          <div className="space-y-2">
            {board.groups.map((group) => (
              <section key={group.domain} aria-label={group.domain}>
                <h4 className="mb-1 flex items-baseline gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  {humanDomain(group.domain)}
                  <Badge variant="secondary" className="tabular-nums">
                    {group.cards.length}
                  </Badge>
                </h4>
                <ul className="space-y-1">
                  {group.cards.map((card) => {
                    const tool = card.enablingTool ?? card.tool;
                    return (
                      <li
                        key={card.id}
                        className="space-y-0.5 rounded border px-2 py-1 text-xs"
                      >
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <Badge variant="outline" className="tabular-nums">
                            #{card.rank}
                          </Badge>
                          <span className="font-medium">{card.label}</span>
                          {card.available ? null : (
                            <Badge variant="secondary">not available now</Badge>
                          )}
                        </div>
                        <p className="text-muted-foreground">{card.requires}</p>
                        <details className="text-[11px] text-muted-foreground">
                          <summary className="cursor-pointer">
                            Why this card?
                          </summary>
                          <p>
                            Trigger: {card.requires}. Engine tool: {tool}.
                            Value, effort, distance and expiry are not reported
                            by the observation, so no estimate is invented here.
                          </p>
                        </details>
                        {onOpenTool !== undefined &&
                        availableTools.has(tool) ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 px-2 text-xs"
                            title={tool}
                            onClick={() => onOpenTool(tool)}
                          >
                            Pursue · {toolDisplayName(actions, tool)}
                          </Button>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
        <p className="text-[11px] text-muted-foreground">
          {board.mismatch
            ? 'The board shows more cards than the engine counts as available - report this. '
            : ''}
          Showing {board.cards.length} of{' '}
          {board.candidates === undefined ? 'not reported' : board.candidates}{' '}
          available lever(s) in {board.groups.length} domain group(s)
          {board.catalog === undefined
            ? ''
            : ` from ${board.catalog} catalogued`}{' '}
          · open get_profit_levers for the full candidate report.
        </p>
        <p className="text-[11px] text-muted-foreground">
          Expiry and per-card values are not published - a lever carries its
          tool, domain and prerequisite only.
        </p>
      </CardContent>
    </Card>
  );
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
  const allRows = needsYouRows(context);
  const rows = allRows.slice(0, 6);
  const moreRows = allRows.slice(6);
  const cashRows = cashStripRows(context);
  const availableTools = new Set(
    actions
      .filter((action) => action.available)
      .map((action) => action.toolName),
  );
  const domains = context.domains ?? [];
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>Farm desk</CardTitle>
          <p className="text-xs text-muted-foreground">
            What needs you, what is moving, what it costs.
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
            Needs you ({allRows.length})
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
                    <span className="text-[11px] text-muted-foreground">
                      {row.due}
                    </span>
                  )}
                  <span className="text-[11px] text-muted-foreground">
                    {row.detail}
                  </span>
                  {row.entity === undefined ||
                  onOpenRecord === undefined ? null : (
                    <button
                      type="button"
                      onClick={() =>
                        row.entity === undefined
                          ? undefined
                          : onOpenRecord(row.entity.kind, row.entity.id)
                      }
                      className="fb-focus rounded-full border px-1.5 py-0.5 text-[11px] hover:bg-muted"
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
                      className="h-6 px-2 text-xs"
                      title={row.tool}
                      onClick={() => {
                        if (row.tool !== undefined) onOpenTool(row.tool);
                      }}
                    >
                      {toolDisplayName(actions, row.tool)}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {moreRows.length === 0 ? null : (
            <details className="mt-1">
              <summary className="cursor-pointer text-xs text-muted-foreground">
                {moreRows.length} more waiting
              </summary>
              <ul className="mt-1 space-y-1">
                {moreRows.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-baseline gap-1.5 rounded border px-2 py-1 text-xs"
                  >
                    <Badge variant="outline">{row.source}</Badge>
                    <span className="min-w-0 flex-1">{row.label}</span>
                    <span className="text-[11px] text-muted-foreground">
                      {row.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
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
                <dd
                  className={`text-right tabular-nums ${cashClass(row.state)}`}
                >
                  {row.value ?? row.detail ?? 'not published'}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <details>
          <summary className="cursor-pointer text-xs text-muted-foreground">
            Opportunities
            {context.opportunityCandidates === undefined
              ? ''
              : ` (${context.opportunities?.length ?? 0} of ${context.opportunityCandidates})`}
          </summary>
          <div className="mt-1.5">
            <OpportunityBoard
              context={context}
              actions={actions}
              {...(onOpenTool === undefined ? {} : { onOpenTool })}
            />
          </div>
        </details>

        <details>
          <summary className="cursor-pointer text-xs text-muted-foreground">
            Active domains ({domains.length})
          </summary>
          {domains.length === 0 ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Domains not published.
            </p>
          ) : (
            <div className="mt-1 flex flex-wrap gap-1">
              {domains.map((domain) => (
                <Badge key={domain} variant="secondary" title={domain}>
                  {humanDomain(domain)}
                </Badge>
              ))}
              <span className="text-[11px] text-muted-foreground">
                only active domains are published; inactive ones are not
                reported
              </span>
            </div>
          )}
        </details>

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
