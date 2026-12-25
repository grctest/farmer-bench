import { type KeyboardEvent, type ReactNode, useRef, useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import {
  ToolReceipt,
  type ToolReceiptLine,
} from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format.ts';
import { deliveryBookings } from '@/game/integrity-plan.ts';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import {
  dischargePlan,
  priorityStack,
  recoveryRows,
  settlementRecap,
} from '@/game/settlement-plan.ts';
import { reconcileTicket } from '@/game/ticket-reconcile.ts';
import { humanDomain } from '@/game/tool-labels';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { DestinationBoard } from './destination-board';
import { HaulSettleWizard } from './haul-settle-wizard';
import { SettlementReceiptBoard } from './market-depth';

// @lat: [[web-client#Web client#Components#Settlement desk]]
const BUYER = /buyer|elevator/i;
const CONTRACT = /contract|position/i;
const TOOL = /settle|delivery|haul|elevator|ticket|contract|sale|price|queue/i;
const STANDING = /standing|reputation|rating|score/i;
const CLOSED = /settled|defaulted|closed|paid|cancelled|canceled/i;
const HEAD =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';
const META = `ml-auto tabular-nums ${MUTED}`;
const LIST = 'max-h-72 overflow-auto pr-1';
const CARD = 'rounded-lg border p-2 text-xs';
const EMPTY = `text-sm ${MUTED}`;
const ROW =
  'flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left ' +
  'text-xs hover:bg-muted aria-pressed:bg-muted';

const TABS = [
  { id: 'tickets', label: 'Tickets' },
  { id: 'priority', label: 'Priority' },
  { id: 'recovery', label: 'Recovery' },
  { id: 'discharge', label: 'Discharge' },
  { id: 'recap', label: 'Recap' },
] as const;

type SettlementTab = (typeof TABS)[number]['id'];

type Fact = string | number | boolean;
type Fields = Readonly<Record<string, Fact>> | undefined;
type Entry = readonly [string, RegExp, RegExp?];

const LINES: readonly Entry[] = [
  ['Quantity', /quantity|qty|bushel/i],
  ['Price', /price/i, /basis|discount|net/i],
  ['Basis', /basis/i],
  ['Grade', /grade/i],
  ['Moisture', /moisture/i],
  ['Dockage', /dockage/i],
  ['Fees', /fee/i],
  ['Discount', /discount|dock/i],
  ['Net', /net/i],
];

function show(key: string, value: Fact): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents/i.test(key)) return money(value);
  const rounded = Math.round(value * 100) / 100;
  return /pct|percent/i.test(key) ? `${rounded}%` : String(rounded);
}

const factsOf = (record: EntityRecordView | undefined): RecordMetric[] =>
  Object.entries(record?.fields ?? {}).map(([label, value]) => ({
    label,
    value,
  }));

const pick = (fields: Fields, re: RegExp) =>
  Object.entries(fields ?? {}).find(([key]) => re.test(key));

function count(fields: Fields, re: RegExp): number | undefined {
  const raw = pick(fields, re)?.[1];
  const value = Number(raw);
  return raw === undefined || !Number.isFinite(value) ? undefined : value;
}

const status = (record: EntityRecordView) =>
  String(pick(record.fields, /status|state/i)?.[1] ?? '');

function standing(record: EntityRecordView): number | undefined {
  let total: number | undefined;
  for (const [key, value] of Object.entries(record.fields ?? {})) {
    const n = Number(value);
    if (STANDING.test(key) && Number.isFinite(n)) total = (total ?? 0) + n;
  }
  return total;
}

function delivered(record: EntityRecordView): string {
  const done = count(record.fields, /delivered/i);
  const total = count(record.fields, /quantity|qty|bushel/i);
  const left =
    count(record.fields, /remaining|outstanding|open/i) ??
    (done === undefined || total === undefined
      ? undefined
      : Math.max(total - done, 0));
  if (done === undefined && left === undefined) return '';
  return `${done ?? '?'} delivered / ${left ?? '?'} remaining`;
}

function settlement(record: EntityRecordView) {
  const state = status(record);
  const entries = Object.entries(record.fields ?? {});
  const rawUnit = entries.find(([key]) => /^unit$/i.test(key))?.[1];
  const unit = typeof rawUnit === 'string' ? rawUnit : undefined;
  const lines: ToolReceiptLine[] = [];
  for (const [label, re, not] of LINES) {
    const hit = entries.find(
      ([name]) => re.test(name) && !(not?.test(name) ?? false),
    );
    if (hit === undefined) continue;
    const [key, value] = hit;
    const basis =
      /settle|actual|final|realized/i.test(key) ||
      (!/est|project|indicat/i.test(key) &&
        /settled|paid|closed|final/i.test(state))
        ? 'settled'
        : 'estimate';
    const kind =
      /discount/i.test(label) ? 'adjustment' : /net/i.test(label) ? 'net' : 'base';
    lines.push({
      label,
      value: show(key, value),
      kind,
      basis,
      ...(label === 'Quantity' && unit !== undefined ? { unit } : {}),
    });
  }
  return { lines, missing: LINES.length - lines.length };
}

function prefill(
  action: GameActionView,
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const snake = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const keys = [record.kind, snake].flatMap((n) => [`${n}_id`, `${n}Id`]);
  const key = action.propertyKeys.find((entry) =>
    [...keys, 'ticket_id', 'contract_id'].includes(entry),
  );
  return key === undefined ? {} : { [key]: record.id };
}

function Facts({
  title,
  rows,
}: {
  title?: string;
  rows: readonly RecordMetric[];
}) {
  if (rows.length === 0) return null;
  return (
    <div>
      {title === undefined ? null : <h4 className={HEAD}>{title}</h4>}
      <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
        {rows.map((row, index) => (
          <div key={`${row.label}-${index}`} className="contents">
            <dt className={MUTED}>{titleCase(row.label)}</dt>
            <dd className="text-right tabular-nums">
              {show(row.label, row.value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <h2 className="text-sm font-medium">{title}</h2>
        {children}
      </CardContent>
    </Card>
  );
}

export function SettlementDesk({ context, actions, onOpenAction }: DeskProps) {
  const [tab, setTab] = useState<SettlementTab>('tickets');
  const [selected, setSelected] = useState<string>();
  const [query, setQuery] = useState('');
  const [haulOpen, setHaulOpen] = useState(false);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const records = context.records;
  const needle = query.trim().toLowerCase();
  const match = (r: EntityRecordView) =>
    `${r.kind} ${r.id} ${r.label ?? ''}`.toLowerCase().includes(needle);
  const day = (r: EntityRecordView) => count(r.fields, /due|pickup|day/i);
  const byStanding = (l: EntityRecordView, r: EntityRecordView) =>
    (standing(r) ?? -Infinity) - (standing(l) ?? -Infinity);
  const deliveries = deliveryBookings(records).filter(
    (row) =>
      needle === '' ||
      `${row.id} ${row.status} ${row.nextAction ?? ''}`
        .toLowerCase()
        .includes(needle),
  );
  const buyers = records
    .filter((r) => BUYER.test(r.kind) && match(r))
    .sort(byStanding);
  const contracts = records.filter((r) => CONTRACT.test(r.kind) && match(r));
  const active = records.find((r) => `${r.kind}:${r.id}` === selected);
  const priority = priorityStack(records);
  const recovery = recoveryRows(records);
  const discharge = dischargePlan(records);
  const recap = settlementRecap(records, active);
  const rankAction = actions.find(
    (entry) => entry.toolName === 'get_elevator_matrix',
  );
  const navAction = actions.find(
    (entry) => entry.toolName === 'get_nav_breakdown',
  );
  const rankLotKey = rankAction?.propertyKeys.find((entry) =>
    /^(lot_id|lotId|inventory_lot_id)$/.test(entry),
  );
  // A selected ticket or contract carries its lot id as a published field, so
  // the ranking tool opens on the same lot instead of a blank form.
  const activeLotId = Object.entries(active?.fields ?? {}).find(
    ([key, value]) =>
      /^(lot_id|lotId|inventory_lot_id|lot)$/.test(key) &&
      typeof value === 'string',
  )?.[1] as string | undefined;
  const rank = (lotId?: string): void => {
    if (rankAction === undefined) return;
    onOpenAction(
      rankAction.id,
      lotId === undefined || rankLotKey === undefined
        ? {}
        : { [rankLotKey]: lotId },
    );
  };
  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = TABS.findIndex((entry) => entry.id === tab);
    let next: number | undefined;
    if (event.key === 'ArrowRight') {
      next = (index + 1) % TABS.length;
    } else if (event.key === 'ArrowLeft') {
      next = (index - 1 + TABS.length) % TABS.length;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = TABS.length - 1;
    }
    if (next === undefined) return;
    const target = TABS[next];
    if (target === undefined) return;
    event.preventDefault();
    setTab(target.id);
    tabRefs.current[next]?.focus();
  };
  const grain = context.inventory.reduce<number>(
    (sum, raw) => sum + (Number(asRecord(raw)['quantity']) || 0),
    0,
  );
  const open = (re: RegExp) =>
    records.filter((r) => re.test(r.kind) && !CLOSED.test(status(r))).length;
  const chips = [
    `Open tickets: ${open(/ticket/i)}`,
    `Unsettled contracts: ${open(CONTRACT)}`,
    `Buyers: ${buyers.length}`,
    `Grain in inventory: ${Math.round(grain * 100) / 100}`,
  ];
  const quick = actions
    .filter((action) => TOOL.test(`${action.toolName} ${action.description}`))
    .sort(
      (l, r) =>
        Number(r.available) - Number(l.available) ||
        l.label.localeCompare(r.label),
    )
    .slice(0, 14);
  const live = active === undefined ? [] : liveMetricsFor(active, context);
  const receipt = active === undefined ? undefined : settlement(active);
  const reconciliation =
    active === undefined ? undefined : reconcileTicket(active);
  const verdict =
    reconciliation === undefined ||
    reconciliation.matches === undefined ||
    reconciliation.netCents === undefined ||
    reconciliation.postedCents === undefined ||
    reconciliation.differenceCents === undefined
      ? undefined
      : {
          matches: reconciliation.matches,
          netCents: reconciliation.netCents,
          postedCents: reconciliation.postedCents,
          differenceCents: reconciliation.differenceCents,
        };
  const missing = receipt?.missing ?? 0;
  const note =
    missing > 0 ? 'Engine settles the rest.' : 'All known lines itemized.';
  const tone = missing > 0 ? MUTED : 'text-success';
  const meta = (record: EntityRecordView) => {
    const due = day(record);
    const parts = [due === undefined ? '' : `day ${due}`, status(record)];
    if (CONTRACT.test(record.kind)) parts.push(delivered(record));
    return parts.filter((part) => part !== '').join(' · ');
  };
  const list = (title: string, rows: readonly EntityRecordView[]) => (
    <Panel title={title}>
      {rows.length === 0 ? (
        <p className={EMPTY}>No {title.toLowerCase()} on file.</p>
      ) : (
        <ul aria-label={title} className={`space-y-0.5 ${LIST}`}>
          {rows.map((record) => (
            <li key={`${record.kind}:${record.id}`}>
              <button
                type="button"
                aria-pressed={selected === `${record.kind}:${record.id}`}
                aria-label={`Select ${record.kind} ${record.id}`}
                onClick={() => setSelected(`${record.kind}:${record.id}`)}
                className={ROW}
              >
                <span className="font-mono">{record.id}</span>
                <span className={MUTED}>{record.label ?? ''}</span>
                <span className={META}>{meta(record)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center gap-2">
        {chips.map((chip) => (
          <Badge key={chip} variant="outline">
            {chip}
          </Badge>
        ))}
      </header>
      <Input
        aria-label="Search settlement records"
        placeholder="Search tickets, contracts, buyers…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {haulOpen ? (
        <HaulSettleWizard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
          onClose={() => setHaulOpen(false)}
        />
      ) : (
        <div>
          <Button size="sm" onClick={() => setHaulOpen(true)}>
            Guided haul &amp; settle
          </Button>
        </div>
      )}

      <div
        role="tablist"
        aria-label="Settlement sections"
        className="flex flex-wrap gap-1"
      >
        {TABS.map((entry, index) => {
          const selectedTab = entry.id === tab;
          return (
            <button
              key={entry.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              id={`settlement-tab-${entry.id}`}
              type="button"
              role="tab"
              aria-selected={selectedTab}
              aria-controls={`settlement-panel-${entry.id}`}
              tabIndex={selectedTab ? 0 : -1}
              onClick={() => setTab(entry.id)}
              onKeyDown={onTabKeyDown}
              className={`fb-focus rounded border px-2 py-1 text-xs ${
                selectedTab ? 'bg-foreground text-background' : 'hover:bg-muted'
              }`}
            >
              {entry.label}
            </button>
          );
        })}
      </div>

      {tab === 'tickets' ? null : (
        <div className="rounded border p-2 text-xs">
          <p>
            These tabs split one settlement picture: Priority ranks the claims,
            Recovery values what can pay them, Discharge is the payment order
            and Recap nets the two. The balance sheet carries the same totals as
            obligations and resources.
          </p>
          {navAction === undefined ? null : (
            <Button
              size="sm"
              variant="outline"
              className="mt-1"
              onClick={() => onOpenAction(navAction.id, {})}
            >
              Open the balance sheet
            </Button>
          )}
        </div>
      )}

      <div
        id={`settlement-panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`settlement-tab-${tab}`}
        className="space-y-4"
      >
        {tab === 'tickets' ? (
          <>
            <DestinationBoard
              context={context}
              {...(activeLotId === undefined ? {} : { lotId: activeLotId })}
              {...(rankAction === undefined ? {} : { onRank: rank })}
            />
            <SettlementReceiptBoard
              board={context.desks?.sales?.settlementReceipts}
            />
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-4">
                <Panel title="Delivery queue">
                  {deliveries.length === 0 ? (
                    <p className={EMPTY}>No delivery bookings on file.</p>
                  ) : (
                    <div className="overflow-auto">
                      <table className="w-full text-xs tabular-nums">
                        <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                          Status, due day and remaining units as reported.
                        </caption>
                        <thead>
                          <tr className="border-b text-left text-muted-foreground">
                            <th scope="col" className="py-1 font-medium">
                              Booking
                            </th>
                            <th scope="col" className="py-1 font-medium">
                              Status
                            </th>
                            <th
                              scope="col"
                              className="py-1 text-right font-medium"
                            >
                              Due day
                            </th>
                            <th
                              scope="col"
                              className="py-1 text-right font-medium"
                            >
                              Remaining
                            </th>
                            <th scope="col" className="py-1 font-medium">
                              Next action
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {deliveries.map((row, index) => {
                            const record = records.find(
                              (candidate) => candidate.id === row.id,
                            );
                            return (
                              <tr
                                key={`${row.id}-${index}`}
                                className="border-b border-border/50"
                              >
                                <th
                                  scope="row"
                                  className="py-1 text-left font-normal"
                                >
                                  {record === undefined ? (
                                    <span className="font-mono">{row.id}</span>
                                  ) : (
                                    <button
                                      type="button"
                                      aria-pressed={
                                        selected ===
                                        `${record.kind}:${record.id}`
                                      }
                                      aria-label={`Select ${record.label ?? record.kind}`}
                                      title={row.id}
                                      onClick={() =>
                                        setSelected(
                                          `${record.kind}:${record.id}`,
                                        )
                                      }
                                      className="fb-focus rounded hover:bg-muted"
                                    >
                                      {record.label ?? row.id}
                                    </button>
                                  )}
                                </th>
                                <td className="py-1">
                                  <Badge variant="outline">
                                    {titleCase(row.status)}
                                  </Badge>
                                </td>
                                <td className="py-1 text-right">
                                  {row.dueDay ?? (
                                    <span className={MUTED}>not reported</span>
                                  )}
                                </td>
                                <td className="py-1 text-right">
                                  {row.remainingUnits ?? (
                                    <span className={MUTED}>not reported</span>
                                  )}
                                </td>
                                <td className="py-1">
                                  {row.nextAction ?? (
                                    <span className={MUTED}>not reported</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Panel>
                {list('Contracts & positions', contracts)}
              </div>
              <div className="space-y-4">
                <Panel title="Buyer board">
                  {buyers.length === 0 ? (
                    <p className={EMPTY}>No buyers or elevators reported.</p>
                  ) : (
                    <ul
                      aria-label="Buyer board"
                      className={`space-y-2 ${LIST}`}
                    >
                      {buyers.map((record, index) => (
                        <li
                          key={`${record.kind}:${record.id}`}
                          className={CARD}
                        >
                          <p className="flex flex-wrap items-baseline gap-1.5">
                            {standing(record) === undefined ? null : (
                              <Badge variant="secondary">#{index + 1}</Badge>
                            )}
                            <span className="font-mono">{record.id}</span>
                            <span className={MUTED}>{record.label ?? ''}</span>
                          </p>
                          <Facts rows={factsOf(record)} />
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
                <Panel title="Selected ticket / contract">
                  {active === undefined ? (
                    <p className={EMPTY}>
                      Select a ticket or contract to inspect its settlement.
                    </p>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{active.kind}</Badge>
                        <span className="font-mono text-sm">{active.id}</span>
                        <Button
                          size="sm"
                          variant="outline"
                          className="ml-auto"
                          aria-label={`Copy id ${active.id}`}
                          onClick={() =>
                            void navigator.clipboard?.writeText(active.id)
                          }
                        >
                          Copy id
                        </Button>
                      </div>
                      <Facts title="Fields" rows={factsOf(active)} />
                      <Facts title="Live status" rows={live} />
                      {receipt === undefined ? null : (
                        <ToolReceipt
                          title="Settlement"
                          subtitle={active.id}
                          calls={[
                            {
                              name: active.label ?? humanDomain(active.kind),
                              lines: receipt.lines,
                            },
                          ]}
                          footer={<span className={tone}>{note}</span>}
                        />
                      )}
                      {reconciliation === undefined ? null : (
                        <div className="rounded border p-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">
                              Ticket vs posted
                            </span>
                            {verdict === undefined ? null : (
                              <Badge
                                variant={
                                  verdict.matches ? 'secondary' : 'destructive'
                                }
                              >
                                {verdict.matches ? 'matches' : 'mismatch'}
                              </Badge>
                            )}
                          </div>
                          {verdict === undefined ? null : (
                            <dl className="mt-1 grid grid-cols-2 gap-x-3">
                              <dt className={MUTED}>Ticket net</dt>
                              <dd className="text-right tabular-nums">
                                {money(verdict.netCents)}
                              </dd>
                              <dt className={MUTED}>Posted</dt>
                              <dd className="text-right tabular-nums">
                                {money(verdict.postedCents)}
                              </dd>
                              <dt className={MUTED}>Difference</dt>
                              <dd
                                className={`text-right tabular-nums ${
                                  verdict.matches ? '' : 'text-destructive'
                                }`}
                              >
                                {money(verdict.differenceCents)}
                              </dd>
                            </dl>
                          )}
                          {reconciliation.grade === undefined ? null : (
                            <p className={MUTED}>
                              Grade: {reconciliation.grade}
                            </p>
                          )}
                          {reconciliation.dockageCents === undefined ? null : (
                            <p className={MUTED}>
                              Dockage quoted: {money(reconciliation.dockageCents)}
                            </p>
                          )}
                          {reconciliation.postedTo === undefined ? null : (
                            <p className={MUTED}>
                              Posted to: {reconciliation.postedTo}
                            </p>
                          )}
                          {verdict?.matches === false ? (
                            <p className="mt-1 text-destructive">
                              Request a review with the elevator before
                              accepting.
                            </p>
                          ) : null}
                        </div>
                      )}
                    </>
                  )}
                </Panel>
              </div>
            </div>
            <Panel title="Quick actions">
              <div className="flex flex-wrap gap-1.5">
                {quick.map((action) => {
                  const blockedByMismatch =
                    verdict?.matches === false &&
                    /settle/i.test(`${action.id} ${action.toolName}`);
                  return (
                    <Button
                      key={action.id}
                      size="sm"
                      variant="outline"
                      disabled={!action.available || blockedByMismatch}
                      title={
                        blockedByMismatch
                          ? 'The ticket net does not match the posted amount; request a review before settling.'
                          : (action.reason ?? action.description)
                      }
                      onClick={() =>
                        onOpenAction(action.id, prefill(action, active))
                      }
                    >
                      {action.label}
                    </Button>
                  );
                })}
                {quick.length === 0 ? (
                  <p className={EMPTY}>
                    No settlement actions are available now.
                  </p>
                ) : null}
              </div>
            </Panel>
          </>
        ) : tab === 'priority' ? (
          <Panel title="Liquidation priority">
            {priority.length === 0 ? (
              <p className={EMPTY}>
                Priority order is not reported until an insolvency event exists.
              </p>
            ) : (
              <ol aria-label="Liquidation priority" className="space-y-1">
                {priority.map((row) => (
                  <li key={row.rank} className={CARD}>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-mono">#{row.rank}</span>
                      <span className="font-medium">{row.label}</span>
                      <Badge variant="outline">{row.status}</Badge>
                      <span className="ml-auto tabular-nums">
                        {row.amountCents === undefined ? (
                          <span className={MUTED}>not reported</span>
                        ) : (
                          money(row.amountCents)
                        )}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        ) : tab === 'recovery' ? (
          <Panel title="Recovery sources">
            {recovery.length === 0 ? (
              <p className={EMPTY}>
                No recovery values are reported for collateral, receivables,
                inventory or cash.
              </p>
            ) : (
              <ul aria-label="Recovery sources" className="space-y-1">
                {recovery.map((row) => (
                  <li key={row.source} className={CARD}>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-medium">{row.source}</span>
                      <Badge variant="outline">{row.status}</Badge>
                      <span className="ml-auto tabular-nums">
                        {money(row.valueCents)}
                      </span>
                    </div>
                    <p className={MUTED}>{row.note}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        ) : tab === 'discharge' ? (
          <Panel title="Discharge plan">
            {discharge.length === 0 ? (
              <p className={EMPTY}>
                No discharge steps are reported until a settlement is posted.
              </p>
            ) : (
              <ol aria-label="Discharge steps" className="space-y-1">
                {discharge.map((row) => (
                  <li key={row.step} className={CARD}>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-mono">{row.step}.</span>
                      <span className="font-medium">{row.label}</span>
                      <Badge variant={row.done ? 'secondary' : 'outline'}>
                        {row.done ? 'done' : 'pending'}
                      </Badge>
                      <span className={`ml-auto ${MUTED}`}>{row.detail}</span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        ) : (
          <Panel title="Settlement recap">
            {recap === undefined ? (
              <p className={EMPTY}>
                No settlement recap is available until obligations or resources
                are reported.
              </p>
            ) : (
              <>
                <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                  {recap.obligationsCents === undefined ? null : (
                    <>
                      <dt className={MUTED}>Obligations</dt>
                      <dd className="text-right tabular-nums">
                        {money(recap.obligationsCents)}
                      </dd>
                    </>
                  )}
                  {recap.resourcesCents === undefined ? null : (
                    <>
                      <dt className={MUTED}>Resources</dt>
                      <dd className="text-right tabular-nums">
                        {money(recap.resourcesCents)}
                      </dd>
                    </>
                  )}
                  {recap.shortfallCents === undefined ? null : (
                    <>
                      <dt className={MUTED}>Shortfall</dt>
                      <dd className="text-right tabular-nums text-destructive">
                        {money(recap.shortfallCents)}
                      </dd>
                    </>
                  )}
                  {recap.surplusCents === undefined ? null : (
                    <>
                      <dt className={MUTED}>Surplus</dt>
                      <dd className="text-right tabular-nums">
                        {money(recap.surplusCents)}
                      </dd>
                    </>
                  )}
                </dl>
                <p className="text-xs">{recap.summary}</p>
              </>
            )}
          </Panel>
        )}
      </div>
    </div>
  );
}
