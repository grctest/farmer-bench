import { useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { asRecord } from '@/game/format.ts';
import { herdCareRows } from '@/game/herd-plan';
import {
  humanDomain,
  humanToolName,
  toolDisplayName,
} from '@/game/tool-labels.ts';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Farm desk]]
/** Where one "Needs you" row came from, so the queue never blurs feeds. */
export type NeedsYouSource =
  | 'work order'
  | 'deadline'
  | 'alert'
  | 'herd care'
  | 'notice';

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
 * The plain tool a published enabling tool refers to. Engine verbs arrive as
 * `manage_greenhouse action=enable`, while the action catalog is keyed by
 * `manage_greenhouse`; the argument is not part of the tool's identity.
 */
export function plainToolName(tool: string): string {
  const [head] = tool.trim().split(/\s+/);
  return head?.split('=')[0] ?? tool;
}

/** A player label for a linked entity: its record label, never a bare id. */
function entityLabel(context: TurnContext, kind: string, id: string): string {
  if (kind === 'herd') {
    const herd = (context.herds ?? []).find((entry) => entry.id === id);
    if (herd !== undefined) return `${titleCase(herd.speciesId)} herd`;
  }
  const record = (context.records ?? [])
    .map(asRecord)
    .find((entry) => entry['kind'] === kind && entry['id'] === id);
  const label = record === undefined ? undefined : text(record['label']);
  return label ?? titleCase(kind.replaceAll('_', ' '));
}

/** Severity ranks alerts above ordinary deadlines; an index is the fallback. */
const ALERT_SEVERITY_URGENCY: Readonly<Record<string, number>> = {
  critical: -20,
  high: 10,
  medium: 25,
  warning: 25,
  low: 40,
  info: 60,
};

function alertUrgency(severity: string | undefined, index: number): number {
  if (severity === undefined) return 200 + index;
  return ALERT_SEVERITY_URGENCY[severity] ?? 200 + index;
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
  context.alerts.forEach((raw, index) => {
    const entry = asRecord(raw);
    const message = text(entry['message']) ?? 'Alert';
    const id = text(entry['id']) ?? `alert-${index}`;
    const kind = text(entry['kind']);
    const tool = text(entry['enablingTool']);
    const severity = text(entry['severity']);
    rows.push({
      id: `alert:${id}`,
      source: 'alert',
      label: message,
      detail: severity ?? 'severity not reported',
      urgency: alertUrgency(severity, index),
      ...(tool === undefined ? {} : { tool: plainToolName(tool) }),
      ...(kind === undefined ? {} : { entity: { kind, id } }),
    });
  });
  for (const care of herdCareRows(context.desks?.readiness)) {
    const herd = (context.herds ?? []).find(
      (entry) => entry.id === care.herdId,
    );
    const herdLabel =
      herd === undefined
        ? 'Herd'
        : `${titleCase(herd.speciesId)} herd · ${herd.head} head`;
    const shared = {
      source: 'herd care' as const,
      ...(care.dueDay === undefined ? {} : { due: `due day ${care.dueDay}` }),
      ...(care.enablingTool === undefined
        ? {}
        : { tool: plainToolName(care.enablingTool) }),
      entity: { kind: 'herd', id: care.herdId },
    };
    const clocks = [
      ...care.due.map((chore) => ({
        key: `chore:${chore}`,
        label: `care · ${chore}`,
        detail: care.neglected ? 'overdue' : 'due today',
        urgency: care.neglected ? -30 : 0,
      })),
      ...(care.disease === undefined
        ? []
        : [
            {
              key: 'disease',
              label: `illness · ${care.disease.pathogen}`,
              detail: `severity ${care.disease.severity}${care.disease.quarantined ? ' · quarantined' : ''}`,
              urgency: -40,
            },
          ]),
      ...(care.withdrawalTicks > 0
        ? [
            {
              key: 'withdrawal',
              label: 'treatment withdrawal',
              detail: `${care.withdrawalTicks} tick${care.withdrawalTicks === 1 ? '' : 's'} left`,
              urgency: 20,
            },
          ]
        : []),
      ...(care.beddingAgeDays === undefined
        ? []
        : [
            {
              key: 'bedding',
              label: 'bedding',
              detail: `${care.beddingAgeDays}d old`,
              urgency: 60,
            },
          ]),
      ...(care.housingHeadroom === undefined
        ? []
        : [
            {
              key: 'housing',
              label: 'housing headroom',
              detail: `${care.housingHeadroom} head`,
              urgency: 80,
            },
          ]),
    ];
    if (clocks.length === 0) {
      clocks.push({
        key: 'summary',
        label: 'herd care',
        detail:
          care.blockedCapabilities.length === 0
            ? 'no chore named'
            : `blocked: ${care.blockedCapabilities.join(', ')}`,
        urgency: 100,
      });
    }
    const lastDoneDetail =
      care.lastDone === undefined || care.lastDone === null
        ? ''
        : ` · last done ${care.lastDone.reason} (day ${care.lastDone.day})`;
    for (const clock of clocks) {
      rows.push({
        ...shared,
        id: `herd-care:${care.herdId}:${clock.key}`,
        label: `${herdLabel} · ${clock.label}`,
        detail: `${clock.detail}${lastDoneDetail}`,
        urgency: clock.urgency,
      });
    }
  }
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
  const domainByTool = new Map(
    tools.map((tool) => [plainToolName(tool.name), tool.domain]),
  );
  const groups = new Map<string, OpportunityGroup['cards'][number][]>();
  for (const card of cards) {
    const domain =
      domainByTool.get(plainToolName(card.enablingTool ?? card.tool)) ??
      domainByTool.get(plainToolName(card.tool)) ??
      'other';
    const bucket = groups.get(domain);
    if (bucket === undefined) {
      groups.set(domain, [card]);
    } else {
      bucket.push(card);
    }
  }
  return [...groups]
    .map(([domain, grouped]) => ({ domain, cards: grouped }))
    .sort(
      (left, right) =>
        (left.cards[0]?.rank ?? Number.MAX_SAFE_INTEGER) -
        (right.cards[0]?.rank ?? Number.MAX_SAFE_INTEGER),
    );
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
  const [domainFilter, setDomainFilter] = useState<string | undefined>();
  const [sort, setSort] = useState<'rank' | 'domain'>('rank');
  const [showAll, setShowAll] = useState(false);
  if (board.cards.length === 0 && board.candidates === undefined) return null;
  const availableTools = new Set(
    actions
      .filter((action) => action.available)
      .map((action) => action.toolName),
  );
  const groups = (
    sort === 'rank'
      ? board.groups
      : [...board.groups].sort((left, right) =>
          left.domain.localeCompare(right.domain),
        )
  )
    .filter(
      (group) => domainFilter === undefined || group.domain === domainFilter,
    )
    .map((group) => ({
      ...group,
      cards: showAll ? group.cards : group.cards.slice(0, 8),
    }));
  const coverage = context.desks?.domainCoverage?.rows ?? [];
  const quietDomains = coverage.filter(
    (row) =>
      row.active && !board.groups.some((group) => group.domain === row.domain),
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
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-muted-foreground">Tool area</span>
          <Button
            size="sm"
            variant={domainFilter === undefined ? 'secondary' : 'outline'}
            className="min-h-11 px-2 text-xs"
            aria-pressed={domainFilter === undefined}
            onClick={() => setDomainFilter(undefined)}
          >
            All
          </Button>
          {board.groups.map((group) => (
            <Button
              key={group.domain}
              size="sm"
              variant={domainFilter === group.domain ? 'secondary' : 'outline'}
              className="min-h-11 px-2 text-xs"
              aria-pressed={domainFilter === group.domain}
              onClick={() => setDomainFilter(group.domain)}
            >
              {humanDomain(group.domain)} ({group.cards.length})
            </Button>
          ))}
          <label className="ml-1 flex min-h-11 items-center gap-1">
            <span className="text-muted-foreground">Order</span>
            <select
              className="fb-focus min-h-11 rounded border bg-background px-1.5 text-xs"
              value={sort}
              onChange={(event) =>
                setSort(event.target.value === 'domain' ? 'domain' : 'rank')
              }
            >
              <option value="rank">Engine rank</option>
              <option value="domain">Tool area name</option>
            </select>
          </label>
          <label className="flex min-h-11 items-center gap-1">
            <input
              type="checkbox"
              checked={showAll}
              onChange={(event) => setShowAll(event.target.checked)}
            />
            Show every card in the slice
          </label>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Grouped by the pursuing tool&apos;s registry area, which is a
          different vocabulary from the enterprise domains in the Domains strip
          below.
        </p>
        {board.cards.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {(board.candidates ?? 0) > 0
              ? `The engine counts ${board.candidates} available lever(s), but this slice is empty. Open the full candidate report instead of assuming none exist.`
              : 'No lever is available right now. A domain that activates later in the season brings new offers.'}
          </p>
        ) : groups.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No card matches that domain filter.
          </p>
        ) : (
          <div className="space-y-2">
            {groups.map((group) => (
              <section
                key={group.domain}
                aria-label={humanDomain(group.domain)}
                className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-reduce:animate-none"
              >
                <h4 className="mb-1 flex items-baseline gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  {humanDomain(group.domain)}
                  <Badge variant="secondary" className="tabular-nums">
                    {group.cards.length}
                  </Badge>
                </h4>
                <ul className="space-y-1">
                  {group.cards.map((card) => {
                    const tool = plainToolName(card.enablingTool ?? card.tool);
                    return (
                      <li
                        key={card.id}
                        className="space-y-0.5 rounded border px-2 py-1 text-xs"
                        title={card.tool}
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
                            Trigger: {card.requires}. Pursuing tool:{' '}
                            {toolDisplayName(actions, tool)}. Value, effort,
                            distance and expiry are not reported by the
                            observation, so no estimate is invented here.
                          </p>
                        </details>
                        {onOpenTool !== undefined &&
                        availableTools.has(tool) ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="min-h-11 px-3 text-xs"
                            title={tool}
                            aria-label={`Pursue ${card.label} with ${toolDisplayName(actions, tool)}`}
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
        {quietDomains.length === 0 ? null : (
          <ul className="space-y-0.5 text-[11px] text-muted-foreground">
            {quietDomains.map((row) => (
              <li key={row.domain}>
                {humanDomain(row.domain)} is active but has no lever in this
                slice today
                {row.opportunities === 0
                  ? ` (${row.tools} tool${row.tools === 1 ? '' : 's'} tagged)`
                  : ` (${row.opportunities} in the engine's report)`}
                . {row.note}
              </li>
            ))}
          </ul>
        )}
        {board.cards.length === 0 ? null : (
          <p className="text-[11px] text-muted-foreground">
            {board.mismatch
              ? 'The board shows more cards than the engine counts as available - report this. '
              : ''}
            Showing {board.cards.length} of{' '}
            {board.candidates === undefined ? 'not reported' : board.candidates}{' '}
            available lever(s) in {board.groups.length} domain group(s)
            {board.catalog === undefined
              ? ''
              : ` from ${board.catalog} catalogued`}
            {' · '}
            <span title="open get_profit_levers">
              open the full candidate report for the rest.
            </span>
          </p>
        )}
        <p className="text-[11px] text-muted-foreground">
          Expiry and per-card values are not published - a lever carries its
          tool, domain and prerequisite only.
        </p>
      </CardContent>
    </Card>
  );
}

export interface ContractorBookingRow {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly enablingTool?: string;
  readonly cancelTool: string;
  readonly recordedOnly: boolean;
}

/**
 * One row per scheduled contractor booking, reading the published
 * `recordedOnly`, `nextEnablingTool` and cancellation-penalty fields so a
 * reservation never reads like completed work.
 */
export function contractorBookingRows(
  context: TurnContext,
): ContractorBookingRow[] {
  const bookings = context.desks?.contractor?.bookings ?? [];
  return bookings.map((booking) => {
    const service = booking.service ?? booking.kind;
    const parts: string[] = [];
    if (booking.fieldId !== undefined && booking.fieldId !== null) {
      parts.push(`field ${booking.fieldId}`);
    }
    if (booking.weekIndex !== undefined)
      parts.push(`week ${booking.weekIndex}`);
    if (booking.crewDays !== undefined) {
      parts.push(
        `${booking.crewDays} crew-day${booking.crewDays === 1 ? '' : 's'}`,
      );
    }
    if (booking.amountCents !== null && booking.amountCents !== undefined) {
      parts.push(money(booking.amountCents));
    }
    if (booking.recordedOnly === true) {
      parts.push('recorded only - moves no grain');
    } else if (booking.status !== undefined) {
      parts.push(`status ${booking.status}`);
    }
    if (booking.enablingApplied === true) parts.push('field effect applied');
    if (booking.enablingTool !== undefined && booking.enablingTool !== null) {
      parts.push(`needs ${plainToolName(booking.enablingTool)}`);
    }
    if (
      booking.nextEnablingTool !== undefined &&
      booking.nextEnablingTool !== null
    ) {
      parts.push(`next ${plainToolName(booking.nextEnablingTool)}`);
    }
    if (
      booking.cancellationPenaltyCents !== undefined &&
      booking.cancellationPenaltyCents > 0
    ) {
      parts.push(`cancel fee ${money(booking.cancellationPenaltyCents)}`);
    }
    return {
      id: booking.id,
      label: `${titleCase(service.replaceAll('_', ' '))} booking`,
      detail: parts.join(' · '),
      ...(booking.enablingApplied === true ||
      booking.enablingTool === undefined ||
      booking.enablingTool === null
        ? {}
        : { enablingTool: booking.enablingTool }),
      cancelTool: 'cancel_contractor_booking',
      recordedOnly: booking.recordedOnly === true,
    };
  });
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
  const actionByTool = new Map(
    actions.map((action) => [action.toolName, action] as const),
  );
  const domains = context.domains ?? [];
  const coverage = context.desks?.domainCoverage?.rows ?? [];
  const careRows = herdCareRows(context.desks?.readiness);
  const bookings = contractorBookingRows(context);
  const manure = context.desks?.manure;
  const structures = context.desks?.infrastructure?.structures ?? [];
  const assets = context.desks?.infrastructure?.assets ?? [];
  const estate = [
    ...structures.map((structure) => ({
      id: structure.id,
      label: structure.coldStore === true ? 'Cold store' : 'Structure',
      condition: structure.condition,
      valueCents: structure.resaleValueCents,
      note: [
        structure.stormDamagePct > 0
          ? `storm damage ${structure.stormDamagePct}%`
          : undefined,
        structure.floodProtected ? 'flood protected' : 'not flood protected',
        structure.cause === null ? undefined : structure.cause,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
      tool: structure.enablingTool,
    })),
    ...assets.map((asset) => ({
      id: asset.id,
      label: titleCase(asset.kind.replaceAll('_', ' ')),
      condition: asset.conditionPct,
      valueCents: undefined,
      note: [
        asset.failed ? 'failed' : undefined,
        `service due day ${asset.dueDay}`,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
      tool: undefined,
    })),
  ].sort(
    (left, right) =>
      left.condition - right.condition ||
      (right.valueCents ?? 0) - (left.valueCents ?? 0),
  );
  const [seeAllDomains, setSeeAllDomains] = useState(false);

  const renderRow = (row: NeedsYouRow) => {
    const tool = row.tool === undefined ? undefined : plainToolName(row.tool);
    const action = tool === undefined ? undefined : actionByTool.get(tool);
    const available = tool !== undefined && availableTools.has(tool);
    return (
      <li
        key={row.id}
        className="flex flex-wrap items-baseline gap-1.5 rounded border px-2 py-1 text-xs"
      >
        <Badge variant="outline">{row.source}</Badge>
        <span className="min-w-0 flex-1">{row.label}</span>
        {row.due === undefined ? null : (
          <span className="text-[11px] text-muted-foreground">{row.due}</span>
        )}
        <span className="text-[11px] text-muted-foreground">{row.detail}</span>
        {row.entity === undefined || onOpenRecord === undefined ? null : (
          <button
            type="button"
            onClick={() =>
              row.entity === undefined
                ? undefined
                : onOpenRecord(row.entity.kind, row.entity.id)
            }
            title={`${row.entity.kind}: ${row.entity.id}`}
            className="fb-focus min-h-11 rounded-full border px-2 text-[11px] hover:bg-muted"
          >
            {entityLabel(context, row.entity.kind, row.entity.id)}
          </button>
        )}
        {tool === undefined || onOpenTool === undefined ? null : available ? (
          <Button
            size="sm"
            variant="outline"
            className="min-h-11 px-2 text-xs"
            onClick={() => onOpenTool(tool)}
          >
            {toolDisplayName(actions, tool)}
          </Button>
        ) : (
          <>
            <Button
              size="sm"
              variant="outline"
              className="min-h-11 px-2 text-xs"
              disabled
              title={
                action?.reason ?? 'This verb is not in the current action list.'
              }
            >
              {toolDisplayName(actions, tool)} · blocked
            </Button>
            <span className="w-full text-[11px] text-muted-foreground">
              {action?.reason ??
                'The engine did not offer this verb in the current phase.'}
            </span>
          </>
        )}
      </li>
    );
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>Farm desk</CardTitle>
          <p className="text-xs text-muted-foreground">
            Day {context.session.day} · {context.session.phase} ·{' '}
            {money(context.finance.cashCents)} cash
          </p>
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
        {freshness.stale ? (
          <p
            role="status"
            className="rounded border border-warning/60 bg-warning/10 px-2 py-1 text-xs text-warning"
          >
            This view is a cached snapshot: the farm moved after it was built.
            Values below are from day {context.builtAt?.day ?? '?'} and may be
            out of date - refresh before deciding.
          </p>
        ) : null}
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
            <ul className="space-y-1">{rows.map(renderRow)}</ul>
          )}
          {moreRows.length === 0 ? null : (
            <details className="mt-1">
              <summary className="cursor-pointer text-xs text-muted-foreground">
                {moreRows.length} more waiting
              </summary>
              <ul className="mt-1 space-y-1">{moreRows.map(renderRow)}</ul>
            </details>
          )}
        </div>

        {careRows.length === 0 ? null : (
          <div>
            <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Herd care readiness
            </h3>
            <ul className="space-y-1 text-xs">
              {careRows.map((care) => {
                const herd = (context.herds ?? []).find(
                  (entry) => entry.id === care.herdId,
                );
                return (
                  <li
                    key={care.herdId}
                    className="flex flex-wrap items-baseline gap-1.5 rounded border px-2 py-1"
                  >
                    <span className="font-medium">
                      {herd === undefined
                        ? 'Herd'
                        : `${titleCase(herd.speciesId)} herd · ${herd.head} head`}
                    </span>
                    {care.due.length === 0 ? null : (
                      <Badge
                        variant={care.neglected ? 'destructive' : 'secondary'}
                      >
                        {care.neglected ? 'overdue' : 'due today'}:{' '}
                        {care.due.join(', ')}
                      </Badge>
                    )}
                    {care.disease === undefined ? null : (
                      <Badge variant="destructive">
                        {care.disease.pathogen} · severity{' '}
                        {care.disease.severity}
                        {care.disease.quarantined ? ' · quarantined' : ''}
                      </Badge>
                    )}
                    {care.dueDay === undefined ? null : (
                      <span className="text-[11px] text-muted-foreground">
                        due day {care.dueDay}
                      </span>
                    )}
                    {care.withdrawalTicks > 0 ? (
                      <span className="text-[11px] text-muted-foreground">
                        withdrawal {care.withdrawalTicks} tick
                        {care.withdrawalTicks === 1 ? '' : 's'}
                      </span>
                    ) : null}
                    {care.beddingAgeDays === undefined ? null : (
                      <span className="text-[11px] text-muted-foreground">
                        bedding {care.beddingAgeDays}d old
                      </span>
                    )}
                    {care.housingHeadroom === undefined ? null : (
                      <span className="text-[11px] text-muted-foreground">
                        housing headroom {care.housingHeadroom}
                      </span>
                    )}
                    {care.blockedCapabilities.length === 0 ? null : (
                      <span className="w-full text-[11px] text-muted-foreground">
                        blocked: {care.blockedCapabilities.join(', ')}
                        {care.alternatives.length === 0
                          ? ''
                          : ` · instead: ${care.alternatives.join(', ')}`}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {bookings.length === 0 ? null : (
          <div>
            <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Contractor bookings ({bookings.length})
            </h3>
            <ul className="space-y-1 text-xs">
              {bookings.map((booking) => {
                const enablingTool =
                  booking.enablingTool === undefined
                    ? undefined
                    : plainToolName(booking.enablingTool);
                const enabled =
                  enablingTool !== undefined &&
                  availableTools.has(enablingTool);
                const cancelEnabled = availableTools.has(booking.cancelTool);
                return (
                  <li
                    key={booking.id}
                    className="flex flex-wrap items-baseline gap-1.5 rounded border px-2 py-1"
                  >
                    <span className="font-medium">{booking.label}</span>
                    {booking.recordedOnly ? (
                      <Badge variant="secondary">recorded only</Badge>
                    ) : null}
                    <span className="w-full text-[11px] text-muted-foreground">
                      {booking.detail}
                    </span>
                    {enablingTool === undefined ||
                    onOpenTool === undefined ? null : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="min-h-11 px-2 text-xs"
                        disabled={!enabled}
                        onClick={() => onOpenTool(enablingTool)}
                      >
                        {toolDisplayName(actions, enablingTool)}
                      </Button>
                    )}
                    {onOpenTool === undefined || !cancelEnabled ? null : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="min-h-11 px-2 text-xs"
                        onClick={() => onOpenTool(booking.cancelTool)}
                      >
                        Cancel booking
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {manure === undefined ||
        (manure.haulsThisYear === undefined &&
          manure.facilityCount === undefined) ? null : (
          <div>
            <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Manure capacity
            </h3>
            <ul className="space-y-0.5 text-xs">
              {manure.haulsThisYear === undefined ? null : (
                <li>
                  Hauls this year:{' '}
                  <span className="tabular-nums">
                    {manure.haulsThisYear}
                    {manure.haulLimitPerYear === undefined
                      ? ''
                      : ` of ${manure.haulLimitPerYear}`}
                  </span>
                </li>
              )}
              {manure.facilityCount === undefined ? null : (
                <li>
                  Storage facilities:{' '}
                  <span className="tabular-nums">
                    {manure.facilityCount}
                    {manure.facilityCap === undefined
                      ? ''
                      : ` of ${manure.facilityCap}`}
                  </span>
                </li>
              )}
            </ul>
          </div>
        )}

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
                  {row.value === undefined
                    ? (row.detail ?? 'not published')
                    : row.value}
                  {row.value === undefined ||
                  row.detail === undefined ? null : (
                    <span className="block text-[10px] font-normal text-muted-foreground">
                      {row.detail}
                    </span>
                  )}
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
            Domains
            {coverage.length > 0
              ? ` (${coverage.filter((row) => row.active).length} active of ${coverage.length})`
              : ` (${domains.length} active)`}
          </summary>
          {coverage.length > 0 ? (
            <div className="mt-1 space-y-1">
              <div
                className={`flex flex-wrap gap-1 ${seeAllDomains ? '' : 'max-h-28 overflow-hidden'}`}
              >
                {coverage.map((row) => (
                  <Badge
                    key={row.domain}
                    variant={row.active ? 'secondary' : 'outline'}
                    className="min-h-11 items-center"
                    title={`${row.domain} · ${row.state}`}
                  >
                    {humanDomain(row.domain)} ·{' '}
                    {row.active
                      ? row.state === 'missing'
                        ? 'needs setup'
                        : 'active'
                      : 'inactive'}
                  </Badge>
                ))}
              </div>
              {coverage.length <= 8 ? null : (
                <Button
                  size="sm"
                  variant="outline"
                  className="min-h-11 px-2 text-xs"
                  onClick={() => setSeeAllDomains((shown) => !shown)}
                >
                  {seeAllDomains
                    ? 'Show fewer domains'
                    : `See all ${coverage.length} domains`}
                </Button>
              )}
              <p className="text-[11px] text-muted-foreground">
                Inactive domains are listed as inactive, not omitted. Needs
                setup means the enterprise is active but its expected state was
                not found; the observation carries no unlock hint for an
                inactive domain.
              </p>
            </div>
          ) : domains.length === 0 ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Domains not published.
            </p>
          ) : (
            <div className="mt-1 flex flex-wrap gap-1">
              {domains.map((domain) => (
                <Badge
                  key={domain}
                  variant="secondary"
                  className="min-h-11 items-center"
                  title={domain}
                >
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

        {estate.length === 0 ? null : (
          <details>
            <summary className="cursor-pointer text-xs text-muted-foreground">
              Estate ({estate.length}) · most damaged first
            </summary>
            <ul className="mt-1 space-y-0.5 text-xs">
              {estate.map((entry) => (
                <li
                  key={`${entry.label}-${entry.id}`}
                  className="flex flex-wrap items-baseline gap-1.5"
                >
                  <span className="min-w-0 flex-1">
                    {entry.label}{' '}
                    <span className="text-muted-foreground">
                      · {entry.condition}% condition
                    </span>
                  </span>
                  {entry.valueCents === undefined ? null : (
                    <span className="tabular-nums">
                      {money(entry.valueCents)} resale
                    </span>
                  )}
                  <span className="w-full text-[11px] text-muted-foreground">
                    {entry.note}
                    {entry.tool === undefined
                      ? ''
                      : ` · ${toolDisplayName(actions, plainToolName(entry.tool))}`}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}

        {(context.pendingInputs ?? []).length === 0 ? null : (
          <div>
            <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Inputs on the way
            </h3>
            <ul className="space-y-0.5 text-xs">
              {(context.pendingInputs ?? []).map((input) => {
                const product = (context.products ?? [])
                  .map(asRecord)
                  .find(
                    (entry) =>
                      (entry['productId'] ?? entry['id']) === input.productId,
                  );
                const name =
                  product === undefined ? undefined : text(product['name']);
                const unit =
                  product === undefined ? undefined : text(product['unit']);
                return (
                  <li
                    key={`${input.productId}-${input.dueYearIndex}-${input.dueDay}`}
                    className="flex flex-wrap justify-between gap-2"
                  >
                    <span title={input.productId}>
                      {name ?? titleCase(input.productId.replaceAll('_', ' '))}
                    </span>
                    <span className="tabular-nums">
                      {input.quantity}
                      {unit === undefined ? (
                        <span className="text-muted-foreground">
                          {' '}
                          · unit not published
                        </span>
                      ) : (
                        ` ${unit}`
                      )}
                    </span>
                    <span className="text-muted-foreground">
                      due day {input.dueDay} · year {input.dueYearIndex}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
