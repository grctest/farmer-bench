import { type ReactNode, useState } from 'react';
import { isDefined } from 'remeda';
import type { EntityRecordView, TurnContext } from '@/api/types.ts';
import { CalendarStrip } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { contractorCapacityDays, contractorQuoteTable } from '@/game/crew-plan';
import { contractorDesk, type ContractorDeskView } from '@/game/desk-views';
import { asRecord } from '@/game/format.ts';
import { liveMetricsFor } from '@/game/record-context';
import {
  checkKindLabel,
  fieldVerificationView,
} from '@/game/verification-panel.ts';
import { money, titleCase } from '@/lib/format';
import { ContractorBookingWizard } from './contractor-booking-wizard';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Contractor desk]]
type Scalar = string | number | boolean;
type Facts = Readonly<Record<string, Scalar>>;
type Row = { label: string; value: Scalar };
type Span = { start: number; end: number; cap?: number };
type Action = DeskProps['actions'][number];

const BOOKING = /contractor|booking|service|quote|capacity/i;
const TOOL = /contractor|custom|hire|booking|service|quote|capacity/i;
const HINT =
  /quote|rate|price|amount|cost|cents|capacity|penalty|settle|status|due|week|acre|day/i;
const CLOSED = /settled|complete|paid|closed|cancel/i;
const CAP = ['remainingCapacityPct', 'availableCrewDays', 'capacity'];
const DAY = ['dueDay', 'day', 'scheduledDay'];
const LABEL = 'mb-1 text-[11px] font-medium uppercase text-muted-foreground';
const MUTED = 'text-muted-foreground';
const BTN =
  'flex w-full flex-wrap items-baseline gap-2 px-2 py-1 text-left text-xs hover:bg-muted';
const CHIP = 'h-auto gap-1.5 px-2.5 py-1 font-normal';
const TONE: Record<string, string> = {
  Booked: 'border-destructive/40 bg-destructive/10 text-destructive',
  Open: 'border-success/40 bg-success/10 text-success',
  '–': MUTED,
};
const SERVICES: readonly [string, string, RegExp][] = [
  ['Combine', 'Custom harvest by the acre.', /combine|harvest/i],
  ['Spraying', 'Hired sprayer applies sprays.', /spray/i],
  ['Hauling', 'Field grain moved to storage.', /haul/i],
  ['Trucking', 'Long-distance delivery trucks.', /truck|freight|transport/i],
  ['Baling', 'Windrows baled into forage.', /bal(e|ing)/i],
  ['Tillage', 'Ground worked before planting.', /till/i],
  ['Planting', 'Contractor planter sows seed.', /plant/i],
  ['Drilling', 'Seed drilled in tight rows.', /drill/i],
  ['Tile drainage', 'Tile installed to drain ground.', /tile|drain/i],
];
const SERVICE_KEY: Record<string, string> = {
  Combine: 'combine_harvest',
  Spraying: 'spraying',
  Hauling: 'hauling',
  Trucking: 'trucking',
  Baling: 'baling',
  Tillage: 'till',
  Planting: 'plant',
  Drilling: 'drill',
  'Tile drainage': 'tiling',
};
const SERVICE_LABEL: Record<string, string> = {
  spraying: 'Spraying',
  combineHarvest: 'Combine harvest',
  combine_harvest: 'Combine harvest',
  till: 'Tillage',
  drill: 'Drilling',
  plant: 'Planting',
  hauling: 'Hauling',
  tiling: 'Tile drainage',
  baling: 'Baling',
  trucking: 'Trucking',
};

function fmt(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents/i.test(key)) return money(value);
  const n = Math.round(value * 100) / 100;
  return /pct|percent/i.test(key) ? `${n}%` : String(n);
}

const isStr = (v: Scalar): v is string => typeof v === 'string' && v.length > 0;
const isNum = (v: Scalar): v is number =>
  typeof v === 'number' && Number.isFinite(v);
const str = (f: Facts, keys: readonly string[]) =>
  keys.map((k) => f[k]).find(isStr);
const nbr = (f: Facts, keys: readonly string[]) =>
  keys.map((k) => f[k]).find(isNum);
const tagged = (v: Scalar | undefined, tag: string) =>
  v === undefined ? undefined : `${tag} ${v}`;

function prefillFor(a: Action, record?: EntityRecordView) {
  if (record === undefined) return {};
  const k = record.kind;
  const key = a.propertyKeys.find((e) =>
    [`${k}_id`, `${k}Id`, 'booking_id', 'contractor_id'].includes(e),
  );
  return key === undefined ? {} : { [key]: record.id };
}

function daySpan(r: EntityRecordView): Span | undefined {
  const f = r.fields ?? {};
  const cap = nbr(f, CAP);
  const start = nbr(f, ['startDay']);
  const end = nbr(f, ['endDay']);
  const due = nbr(f, DAY);
  const week = nbr(f, ['weekIndex', 'week']);
  if (start !== undefined) return { start, end: end ?? start + 6, cap };
  if (due !== undefined) return { start: due, end: end ?? due, cap };
  return week === undefined
    ? undefined
    : { start: week * 7 + 1, end: week * 7 + 7, cap };
}

function markerFor(day: number, spans: readonly Span[]): string {
  const week = Math.floor((day - 1) / 7);
  if (spans.some((s) => day >= s.start && day <= s.end)) return 'Booked';
  return spans.some(
    (s) => (s.cap ?? 0) > 0 && Math.floor((s.start - 1) / 7) === week,
  )
    ? 'Open'
    : '–';
}

function metaFor(r: EntityRecordView): string {
  const f = r.fields ?? {};
  const day = nbr(f, DAY);
  const week = nbr(f, ['weekIndex', 'week']);
  const parts = [str(f, ['status']), tagged(nbr(f, CAP), 'cap')];
  return [...parts, tagged(day ?? week, day === undefined ? 'week' : 'day')]
    .filter(Boolean)
    .join(' · ');
}

function acresFor(records: readonly EntityRecordView[], c: TurnContext) {
  const ids = new Set(
    records
      .map((r) => str(r.fields ?? {}, ['fieldId', 'field_id']))
      .filter(isDefined),
  );
  const acres = c.fields.reduce<number>((sum, raw) => {
    const f = asRecord(raw);
    const hit =
      typeof f['id'] === 'string' &&
      ids.has(f['id']) &&
      typeof f['acres'] === 'number';
    return hit ? sum + (f['acres'] as number) : sum;
  }, 0);
  return `${Math.round(acres * 10) / 10} ac · ${ids.size} fields`;
}

function Panel(p: { title: string; children: ReactNode }) {
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <h2 className="text-sm font-medium">{p.title}</h2>
        {p.children}
      </CardContent>
    </Card>
  );
}

function Rows(p: { rows: readonly Row[] }) {
  if (p.rows.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {p.rows.map((r, i) => (
        <div key={`${r.label}-${i}`} className="contents">
          <dt className={MUTED}>{titleCase(r.label)}</dt>
          <dd className="text-right tabular-nums">{fmt(r.label, r.value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function SelectedRecord(p: {
  record?: EntityRecordView;
  context: TurnContext;
}) {
  const { record, context } = p;
  if (record === undefined)
    return <p className={`text-sm ${MUTED}`}>Select a booking.</p>;
  const fields: Row[] = Object.entries(record.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const live = liveMetricsFor(record, context);
  const all: Record<string, Scalar> = {};
  for (const r of [...live, ...fields]) all[r.label] ??= r.value;
  const done = all['settled'] === true || CLOSED.test(String(all['status']));
  const hinted = [...fields, ...live].filter((r) => HINT.test(r.label));
  const hints = [...new Map(hinted.map((r) => [r.label, r])).values()].slice(
    0,
    10,
  );
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">{record.kind}</Badge>
        <span className="font-mono text-sm">{record.id}</span>
        <Button
          variant="outline"
          className="ml-auto"
          aria-label={`Copy id ${record.id}`}
          onClick={() => void navigator.clipboard?.writeText(record.id)}
        >
          Copy id
        </Button>
      </div>
      {record.detail && <p className={`text-xs ${MUTED}`}>{record.detail}</p>}
      <Rows rows={fields} />
      {live.length > 0 && (
        <div>
          <h4 className={LABEL}>Live status</h4>
          <Rows rows={live} />
        </div>
      )}
      <div>
        <h4 className={LABEL}>Quote vs settled</h4>
        <p className="text-xs">{done ? 'Settled' : 'Open / quoted'}</p>
        {hints.length > 0 && (
          <div className="mt-1">
            <Rows rows={hints} />
          </div>
        )}
      </div>
    </>
  );
}

function VerificationPanel(p: {
  context: TurnContext;
  actions: readonly Action[];
  selected?: EntityRecordView;
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const view = fieldVerificationView({
    records: p.context.records,
    actions: p.actions,
    ...(p.selected === undefined ? {} : { selected: p.selected }),
  });
  const run = (a?: Action) =>
    a && p.onOpenAction(a.id, view.prefill, p.selected?.id);
  return (
    <Panel title="Field verification">
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <Badge variant="outline">Pass {view.passCount}</Badge>
        <Badge variant="outline">Issue {view.failCount}</Badge>
        <Badge variant="outline">Pending {view.pendingCount}</Badge>
      </div>
      {view.rows.length === 0 ? (
        <p className={`text-xs ${MUTED}`}>
          No verification outcomes recorded yet.
        </p>
      ) : (
        <ul className="max-h-64 space-y-1 overflow-auto pr-1 text-xs">
          {view.rows.map((row) => (
            <li key={row.id} className="rounded border p-1.5">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-medium">{row.sourceLabel}</span>
                <span className={`text-[10px] ${MUTED}`} title={row.workOrderId}>
                  {row.workOrderId}
                </span>
                <span className="font-medium">{row.statusLabel}</span>
                {row.checkKind === undefined ? null : (
                  <span className={MUTED}>{checkKindLabel(row.checkKind)}</span>
                )}
              </div>
              <p className={`text-[11px] ${MUTED}`}>
                {row.reworkHours === undefined
                  ? ''
                  : `rework ${row.reworkHours} h`}
                {row.day === undefined
                  ? ''
                  : ` · day ${row.day}${row.yearIndex === undefined ? '' : ` y${row.yearIndex}`}`}
              </p>
            </li>
          ))}
        </ul>
      )}
      {view.checkKinds === undefined ? null : (
        <div>
          <h4 className={LABEL}>Check kinds</h4>
          <div className="flex flex-wrap gap-1">
            {view.checkKinds.map((kind) => (
              <Badge
                key={kind.value}
                variant="secondary"
                className={CHIP}
              >
                {kind.label}
              </Badge>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        <Button
          size="sm"
          variant="outline"
          disabled={view.verifyAction === undefined}
          title={
            view.verifyAction === undefined
              ? 'verify_field is not available in this phase'
              : (view.verifyAction.reason ?? view.verifyAction.description)
          }
          onClick={() => run(view.verifyAction)}
        >
          Verify field
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={view.statusAction === undefined}
          title={
            view.statusAction === undefined
              ? 'get_verification_status is not available in this phase'
              : (view.statusAction.reason ?? view.statusAction.description)
          }
          onClick={() => run(view.statusAction)}
        >
          Verification status
        </Button>
      </div>
      <ul className={`space-y-0.5 text-[11px] ${MUTED}`}>
        {view.notPublished.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </Panel>
  );
}

function PublishedBookings(p: {
  bookings: readonly ContractorDeskView['bookings'][number][];
}) {
  if (p.bookings.length === 0) return null;
  return (
    <div className="border-t pt-2">
      <h3 className={LABEL}>Published booking terms</h3>
      <ul className="space-y-1">
        {p.bookings.map((b) => (
          <li key={b.id} className="rounded border p-1.5 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono">{b.id}</span>
              <span className="font-medium">
                {b.service === undefined || b.service === null
                  ? 'service not published'
                  : (SERVICE_LABEL[b.service] ?? titleCase(b.service))}
              </span>
              {b.weekIndex === undefined ? null : (
                <span className={MUTED}>week {b.weekIndex}</span>
              )}
              {b.status === undefined ? null : (
                <Badge variant="outline">{b.status}</Badge>
              )}
              {b.recordedOnly === true ? (
                <Badge variant="secondary">recorded only</Badge>
              ) : null}
              {b.nextEnablingTool === undefined ||
              b.nextEnablingTool === null ? null : (
                <Badge variant="outline">next: {b.nextEnablingTool}</Badge>
              )}
            </div>
            <dl className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px]">
              <div className="flex gap-1">
                <dt className={MUTED}>Crew-days</dt>
                <dd className="tabular-nums">
                  {b.crewDays === undefined ? 'not published' : b.crewDays}
                </dd>
              </div>
              <div className="flex gap-1">
                <dt className={MUTED}>Locked cost</dt>
                <dd className="tabular-nums">
                  {b.lockedCostCents === undefined
                    ? 'not published'
                    : money(b.lockedCostCents)}
                </dd>
              </div>
              {b.ratePerAcre === undefined ||
              b.ratePerAcre === null ? null : (
                <div className="flex gap-1">
                  <dt className={MUTED}>Rate /ac</dt>
                  <dd className="tabular-nums">{money(b.ratePerAcre)}</dd>
                </div>
              )}
              <div className="flex gap-1">
                <dt className={MUTED}>Cancel penalty</dt>
                <dd className="tabular-nums">
                  {b.cancellationPenaltyCents === undefined
                    ? 'not published'
                    : money(b.cancellationPenaltyCents)}
                </dd>
              </div>
              <div className="flex gap-1">
                <dt className={MUTED}>Standing if settled</dt>
                <dd className="tabular-nums">
                  {b.standingOnSettle === undefined
                    ? 'not published'
                    : `${b.standingOnSettle > 0 ? '+' : ''}${b.standingOnSettle}`}
                </dd>
              </div>
              <div className="flex gap-1">
                <dt className={MUTED}>Standing if cancelled</dt>
                <dd className="tabular-nums">
                  {b.standingOnCancel === undefined
                    ? 'not published'
                    : `${b.standingOnCancel > 0 ? '+' : ''}${b.standingOnCancel}`}
                </dd>
              </div>
              {b.fieldId === undefined || b.fieldId === null ? null : (
                <div className="flex gap-1">
                  <dt className={MUTED}>Field</dt>
                  <dd className="font-mono">{b.fieldId}</dd>
                </div>
              )}
              {b.enablingTool === undefined ||
              b.enablingTool === null ? null : (
                <div className="flex gap-1">
                  <dt className={MUTED}>Unblock</dt>
                  <dd className="font-mono">{b.enablingTool}</dd>
                </div>
              )}
              {b.standStage === undefined || b.standStage === null ? null : (
                <div className="flex gap-1">
                  <dt className={MUTED}>Stand</dt>
                  <dd>{b.standStage}</dd>
                </div>
              )}
            </dl>
            {b.recordedOnly === true ? (
              <p className={`mt-1 text-[11px] ${MUTED}`}>
                This hire records cost and crew-days; move the grain with{' '}
                <span className="font-mono">
                  {b.nextEnablingTool ?? 'haul_load'}
                </span>{' '}
                afterwards.
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ContractorDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView>();
  const [wizardOpen, setWizardOpen] = useState(false);
  const bookings = context.records.filter((r) => BOOKING.test(r.kind));
  const tools = actions.filter((a) =>
    TOOL.test(`${a.toolName} ${a.description}`),
  );
  const hireAction = tools.find((a) => a.toolName === 'hire_contractor');
  const bookWeek = (service: string, startDay: number) => {
    if (hireAction === undefined) return;
    const prefill: Record<string, unknown> = {};
    const serviceKey = hireAction.propertyKeys.find(
      (key) => key === 'service',
    );
    const startKey = hireAction.propertyKeys.find(
      (key) => key === 'startDay' || key === 'start_day',
    );
    const bookOnlyKey = hireAction.propertyKeys.find(
      (key) => key === 'bookOnly' || key === 'book_only',
    );
    if (serviceKey !== undefined) prefill[serviceKey] = service;
    if (startKey !== undefined) prefill[startKey] = startDay;
    if (bookOnlyKey !== undefined) prefill[bookOnlyKey] = true;
    onOpenAction(hireAction.id, prefill);
  };
  const enabled = SERVICES.filter(([, , re]) =>
    tools.some((a) => a.available && re.test(`${a.toolName} ${a.label}`)),
  ).length;
  const open = (r: EntityRecordView) =>
    r.fields?.['settled'] !== true &&
    !CLOSED.test(String(r.fields?.['status'] ?? ''));
  const needle = query.trim().toLowerCase();
  const groups = new Map<string, EntityRecordView[]>();
  for (const r of bookings) {
    const hay = `${r.kind} ${r.id} ${r.label ?? ''}`.toLowerCase();
    if (hay.includes(needle))
      groups.set(r.kind, [...(groups.get(r.kind) ?? []), r]);
  }
  const ordered = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  const ranked = (a: Action, b: Action) =>
    Number(b.available) - Number(a.available) || a.label.localeCompare(b.label);
  const quick = [...tools].sort(ranked).slice(0, 14);
  const spans = bookings.map(daySpan).filter(isDefined);
  const days = Array.from({ length: 14 }, (_v, i) => context.session.day + i);
  const contractor = contractorDesk(context);
  const settledStanding = contractor?.bookings.find(
    (booking) => booking.standingOnSettle !== undefined,
  )?.standingOnSettle;
  const cancelledStanding = contractor?.bookings.find(
    (booking) => booking.standingOnCancel !== undefined,
  )?.standingOnCancel;
  const quoteRows = contractorQuoteTable(contractor);
  const capacityDays = contractorCapacityDays(contractor, context.session.day);
  const claimed = new Set<string>();
  const book = (a?: Action, service?: string) => {
    if (!a) return;
    const prefill: Record<string, unknown> = { ...prefillFor(a, selected) };
    const serviceKey = a.propertyKeys.find((key) => key === 'service');
    if (serviceKey !== undefined && service !== undefined) {
      prefill[serviceKey] = service;
    }
    onOpenAction(a.id, prefill);
  };
  const publishedRecordedOnly = new Set(
    (contractor?.bookings ?? [])
      .filter((b) => b.recordedOnly === true && typeof b.service === 'string')
      .map((b) => b.service as string),
  );
  const serviceRows = SERVICES.map(([name, blurb, re]) => {
    const found = tools.filter(
      (t) =>
        !claimed.has(t.id) &&
        re.test(`${t.toolName} ${t.label} ${t.description}`),
    );
    for (const t of found) claimed.add(t.id);
    return {
      name,
      blurb,
      count: found.length,
      hire: found.find((t) => t.available) ?? found[0],
      recordedOnly:
        publishedRecordedOnly.has(SERVICE_KEY[name] ?? '') ||
        /recorded[- ]only/i.test(
          (found.find((t) => t.available) ?? found[0])?.description ?? '',
        ),
    };
  });
  const focus = selected === undefined ? bookings : [selected];
  const poolCrewDaysPublished = quoteRows
    .flatMap((row) => row.weeks.map((week) => week.poolCrewDays))
    .filter((value): value is number => typeof value === 'number');
  const poolCrewDaysLabel =
    poolCrewDaysPublished.length === 0
      ? undefined
      : `${Math.min(...poolCrewDaysPublished)}–${Math.max(...poolCrewDaysPublished)} crew-days/week`;
  const chips: [string, string | number][] = [
    ['Services available', enabled],
    ['Active bookings', bookings.filter(open).length],
    ['Acres / fields', acresFor(focus, context)],
    ['Cash', money(context.finance.cashCents)],
    [
      'Regional NPC capacity',
      contractor === undefined
        ? 'not published'
        : `${contractor.npcContractorCapacityPct}%`,
    ],
  ];

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center gap-2">
        {chips.map(([label, value]) => (
          <Badge key={label} variant="outline" className={CHIP}>
            <span className={MUTED}>{label}</span>
            <span className="font-medium tabular-nums">{value}</span>
          </Badge>
        ))}
      </header>
      <p className="text-[11px] text-muted-foreground">
        Audits and certification checks are random — there is no inspector
        button to press.
      </p>

      {wizardOpen ? (
        <ContractorBookingWizard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
          onClose={() => setWizardOpen(false)}
        />
      ) : (
        <div>
          <Button size="sm" onClick={() => setWizardOpen(true)}>
            Guided booking
          </Button>
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Contractor services">
          {serviceRows.map(({ name, blurb, count, hire, recordedOnly }) => (
            <div
              key={name}
              className="flex items-start justify-between gap-2 rounded border p-1.5"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium">
                  {name} {count > 0 && <span className={MUTED}>({count})</span>}
                </p>
                <p className={`text-[11px] ${MUTED}`}>{blurb}</p>
                {recordedOnly ? (
                  <p className="text-[11px] text-warning">
                    Records the hire — move the grain yourself after booking.
                  </p>
                ) : null}
              </div>
              <Button
                size="xs"
                variant="outline"
                aria-label={`Book ${name}`}
                disabled={!hire?.available}
                title={hire?.reason ?? hire?.description}
                onClick={() => book(hire)}
              >
                Book
              </Button>
              {hire?.available === false && (hire.reason ?? hire.description) ? (
                <p className="basis-full text-[11px] text-warning">
                  {hire.reason ?? hire.description}
                </p>
              ) : null}
            </div>
          ))}
          <div className="border-t pt-2">
            <h3 className={LABEL}>Quick actions</h3>
            <div className="flex flex-wrap gap-1.5">
              {quick.map((a) => (
                <Button
                  key={a.id}
                  size="sm"
                  variant="outline"
                  disabled={!a.available}
                  title={a.reason ?? a.description}
                  onClick={() => book(a)}
                >
                  {a.label}
                </Button>
              ))}
              {quick
                .filter((a) => !a.available)
                .map((a) => (
                  <p
                    key={`${a.id}-reason`}
                    className="basis-full text-[11px] text-warning"
                  >
                    {a.label}: {a.reason ?? a.description}
                  </p>
                ))}
              {quick.length === 0 && (
                <p className={`text-sm ${MUTED}`}>
                  No contractor actions available.
                </p>
              )}
            </div>
          </div>
        </Panel>

        <Panel title="Bookings">
          <Input
            aria-label="Search bookings"
            placeholder="Search bookings…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {ordered.length === 0 ? (
            <p className={`py-4 text-center text-sm ${MUTED}`}>
              No contractor bookings or service records match.
            </p>
          ) : (
            <div className="max-h-80 space-y-3 overflow-auto pr-1">
              {ordered.map(([kind, entries]) => (
                <div key={kind}>
                  <h3 className={LABEL}>
                    {titleCase(kind)} ({entries.length})
                  </h3>
                  <ul className="space-y-0.5">
                    {entries.map((r) => (
                      <li key={r.id}>
                        <button
                          type="button"
                          aria-pressed={selected?.id === r.id}
                          onClick={() => setSelected(r)}
                          className={`${BTN} ${selected?.id === r.id ? 'bg-muted' : ''}`}
                        >
                          <span className="font-mono">{r.id}</span>
                          {r.label !== undefined && (
                            <span className={MUTED}>{r.label}</span>
                          )}
                          <span className={`tabular-nums ${MUTED}`}>
                            {metaFor(r)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          <PublishedBookings bookings={contractor?.bookings ?? []} />
        </Panel>

        <Panel title="Quote comparison">
          {quoteRows.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>
              No contractor quotes published yet.
            </p>
          ) : (
            <>
              <div className="max-h-72 overflow-auto">
                <table className="w-full text-xs tabular-nums">
                  <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                    Next 8 quoted weeks per service · cheapest week highlighted
                    · booked crew-days = regional pool bookings + your own
                  </caption>
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Week / service
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Days
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Base rate
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Rate / acre
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Booked (pool+you)
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Pool
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Left
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Capacity left
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {quoteRows.flatMap((row) =>
                      row.weeks.slice(0, 8).map((week) => {
                        const cheapest = row.cheapestWeek === week.weekIndex;
                        const peak = row.peakWeek === week.weekIndex;
                        return (
                          <tr
                            key={`${row.service}:${week.weekIndex}`}
                            className={`border-b border-border/50 ${cheapest ? 'bg-success/10' : ''}`}
                          >
                            <th
                              scope="row"
                              className="py-1 text-left font-normal"
                            >
                              <button
                                type="button"
                                className="fb-focus rounded px-1 font-mono underline-offset-2 hover:underline disabled:no-underline disabled:opacity-60"
                                disabled={
                                  hireAction === undefined ||
                                  !hireAction.available
                                }
                                title={
                                  hireAction === undefined
                                    ? 'hire_contractor is not offered in this phase'
                                    : hireAction.available
                                      ? `Book ${SERVICE_LABEL[row.service] ?? row.service} in week ${week.weekIndex} (day ${week.startDay}–${week.startDay + 6})`
                                      : (hireAction.reason ??
                                        hireAction.description)
                                }
                                onClick={() =>
                                  bookWeek(row.service, week.startDay)
                                }
                              >
                                W{week.weekIndex}
                              </button>{' '}
                              {SERVICE_LABEL[row.service] ??
                                titleCase(row.service)}
                              {cheapest ? (
                                <Badge variant="secondary" className="ml-1">
                                  cheapest
                                </Badge>
                              ) : null}
                              {peak ? (
                                <Badge variant="outline" className="ml-1">
                                  peak
                                </Badge>
                              ) : null}
                            </th>
                            <td className="py-1 text-right tabular-nums">
                              day {week.startDay}–{week.startDay + 6}
                            </td>
                            <td className="py-1 text-right">
                              {week.baseRateCents === undefined
                                ? '—'
                                : money(week.baseRateCents)}
                            </td>
                            <td className="py-1 text-right">
                              {week.rateCentsPerAcre === undefined
                                ? 'not published'
                                : money(week.rateCentsPerAcre)}
                            </td>
                            <td className="py-1 text-right">
                              {week.bookedCrewDays === undefined
                                ? '—'
                                : week.bookedSharePct === undefined
                                  ? week.bookedCrewDays
                                  : `${week.bookedCrewDays} (${week.bookedSharePct}%)`}
                            </td>
                            <td className="py-1 text-right">
                              {week.poolCrewDays ?? '—'}
                            </td>
                            <td className="py-1 text-right">
                              {week.availableCrewDays ?? '—'}
                            </td>
                            <td className="py-1 text-right">
                              {week.remainingCapacityPct === undefined
                                ? '—'
                                : `${week.remainingCapacityPct}%`}
                            </td>
                          </tr>
                        );
                      }),
                    )}
                  </tbody>
                </table>
              </div>
              {quoteRows
                .filter((row) => row.nextWeekWithCapacity !== undefined)
                .map((row) => (
                  <p key={row.service} className={`text-[11px] ${MUTED}`}>
                    {SERVICE_LABEL[row.service] ?? titleCase(row.service)}: next
                    week with capacity {row.nextWeekWithCapacity}
                  </p>
                ))}
            </>
          )}
        </Panel>

        <Panel title="Standing">
          {contractor?.contractorScore === undefined ? (
            <p className={`text-xs ${MUTED}`}>
              Contractor standing is not published.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-baseline gap-2 text-xs">
                <Badge variant="outline">
                  {contractor.contractorBand === undefined
                    ? 'band not published'
                    : titleCase(contractor.contractorBand)}
                </Badge>
                <span className="tabular-nums">
                  {contractor.contractorScore}/100
                </span>
                {contractor.contractorAllocationFactor === undefined ? null : (
                  <span className="tabular-nums">
                    ×{contractor.contractorAllocationFactor.toFixed(2)} pool
                    allocation
                  </span>
                )}
                <span className={`tabular-nums ${MUTED}`}>
                  {poolCrewDaysLabel === undefined
                    ? 'base pool crew-days not published'
                    : `base pool ${poolCrewDaysLabel}`}
                </span>
              </div>
              <p className={`mt-1 text-[11px] ${MUTED}`}>
                Standing changes how much of the regional pool you are offered
                (0.8× at 0, 1.0× at 50, 1.2× at 100). It never adds crew-days: a
                full pool still refuses the booking.
              </p>
              <p className={`mt-1 text-[11px] ${MUTED}`}>
                {settledStanding === undefined || cancelledStanding === undefined
                  ? 'Standing delta per booking: not published. Only a cancelled or expired booking reports its forfeited penalty and standing loss in the notices feed.'
                  : `Each honoured booking posts ${settledStanding > 0 ? '+' : ''}${settledStanding} standing; a cancelled or lapsed booking posts ${cancelledStanding > 0 ? '+' : ''}${cancelledStanding}.`}
              </p>
            </>
          )}
        </Panel>

        <Panel title="Selected record">
          <SelectedRecord record={selected} context={context} />
        </Panel>

        <VerificationPanel
          context={context}
          actions={actions}
          {...(selected === undefined ? {} : { selected })}
          onOpenAction={onOpenAction}
        />

        <Panel title="Capacity calendar">
          {contractor === undefined ? (
            spans.length === 0 ? (
              <p className={`text-xs ${MUTED}`}>
                No day or capacity fields on bookings yet.
              </p>
            ) : (
              <ul
                aria-label="Upcoming capacity"
                className="flex flex-wrap gap-1 text-[11px]"
              >
                {days.map((day) => {
                  const mark = markerFor(day, spans);
                  return (
                    <li
                      key={day}
                      className={`rounded border px-1.5 py-0.5 ${TONE[mark]}`}
                    >
                      <span className="font-medium tabular-nums">{day}</span>{' '}
                      {mark}
                    </li>
                  );
                })}
              </ul>
            )
          ) : (
            <>
              <CalendarStrip
                label="Contractor capacity calendar"
                days={capacityDays}
              />
              <p className={`text-[11px] ${MUTED}`}>
                Booked days overlap an active booking; open days still have
                quoted crew capacity.
              </p>
            </>
          )}
        </Panel>
      </div>
    </div>
  );
}
