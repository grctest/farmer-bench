import { type ReactNode, useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { RiskBadge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { apiaryChannel } from '@/game/apiary-plan';
import {
  BASIS_ATTRIBUTION_NOTE,
  basisPanel,
  brokerCapacityStatus,
  capacityDrawers,
  competitorRows,
  ownerCapacityAttribution,
  relativeNav,
} from '@/game/competitor-plan';
import { bandFor } from '@/game/counterparty-plan';
import { asRecord } from '@/game/format';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import { money, titleCase } from '@/lib/format';
import { BuyerCard, receivablesByBuyer } from './buyer-card';
import { CounterpartyPanel } from './counterparty-panel';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Neighbours desk]]
type RowProps = {
  record: EntityRecordView;
  active: boolean;
  onPick: () => void;
};

const RELATIONS =
  /neighbour|competitor|community|reputation|standing|coop|organization/i;
const QUICK = /neighbour|community|coop|reputation|donat|standing/i;
const STANDING = /standing|reputation|score|trust|relationship/i;
const LOW = 35;
const RISKS = ['critical', 'high', 'medium', 'low', 'low'] as const;
const MUTED = 'text-muted-foreground';
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const ROW =
  'flex w-full flex-wrap items-center gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted';
const CHIP = 'h-auto gap-1.5 px-2.5 py-1 font-normal';
const RELATION_TEXT: readonly [RegExp, string][] = [
  [/food_?bank/, 'Food bank: accepts donations.'],
  [/town|community/, 'Town and local community.'],
  [/coop|co-?op|organization/, 'Co-operative partner.'],
  [/competitor/, 'Competitor for shared capacity.'],
];

const fmt = (key: string, value: string | number | boolean): string => {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents/i.test(key)) return money(value);
  const n = Math.round(value * 100) / 100;
  return /pct|percent/i.test(key) ? `${n}%` : String(n);
};

const label = (key: string): string =>
  titleCase(key.replace(/([a-z])([A-Z])/g, '$1 $2'));

type Scalar = string | number | boolean;

const isScalar = (value: unknown): value is Scalar =>
  typeof value === 'string' ||
  typeof value === 'number' ||
  typeof value === 'boolean';

const scalars = (record: Record<string, unknown>): [string, Scalar][] =>
  Object.entries(record).flatMap(([key, value]) =>
    isScalar(value) ? [[key, value] as [string, Scalar]] : [],
  );

const numericField = (
  record: EntityRecordView,
  pattern: RegExp,
): number | undefined => {
  const hit = Object.entries(record.fields ?? {}).find(
    ([key, value]) => typeof value === 'number' && pattern.test(key),
  );
  return typeof hit?.[1] === 'number' ? hit[1] : undefined;
};

const standingOf = (record: EntityRecordView): number | undefined =>
  numericField(record, STANDING);

const complaintsOf = (record: EntityRecordView): number | undefined =>
  numericField(record, /complaint/i);

const rankOf = (score: number): number =>
  [15, 35, 65, 85].filter((floor) => score >= floor).length;

const outlook = (score: number): string =>
  score < LOW
    ? 'Below 35, prices and terms turn against you.'
    : score >= 65
      ? 'Good terms and easier negotiations.'
      : 'Neutral terms; complaints or favours move it.';

const matches = (record: EntityRecordView, needle: string): boolean =>
  needle === '' ||
  `${record.id} ${record.kind} ${record.label ?? ''} ${record.detail ?? ''} ${Object.values(record.fields ?? {}).join(' ')}`
    .toLowerCase()
    .includes(needle);

const prefill = (
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> => {
  if (record === undefined) return {};
  const key = action.propertyKeys.find((entry) =>
    [
      `${record.kind}_id`,
      `${record.kind}Id`,
      'neighbour_id',
      'organization_id',
    ].includes(entry),
  );
  return key === undefined ? {} : { [key]: record.id };
};

/** Next band threshold above the current standing score. */
function nextBandHint(score: number): string {
  if (score >= 85) return 'Top band reached.';
  if (score < 15) return 'Next band: strained at 15.';
  if (score < 35) return 'Next band: neutral at 35.';
  if (score < 65) return 'Next band: friendly at 65.';
  return 'Next band: ally at 85.';
}

const hints = (record: EntityRecordView): readonly string[] => {
  const fields = record.fields ?? {};
  const score = standingOf(record);
  const complaints = complaintsOf(record);
  const relation =
    RELATION_TEXT.find(([pattern]) => pattern.test(record.kind))?.[1] ??
    'Community counterparty.';
  const standingHint =
    score === undefined
      ? ''
      : `Standing: ${titleCase(bandFor(score))} at ${score}/100. ${outlook(score)} ${nextBandHint(score)}`;
  const complaintHint =
    complaints === undefined
      ? ''
      : complaints > 0
        ? `Complaints: ${complaints} on file; respond to restore standing.`
        : 'Complaints: none on file.';
  const group = (pattern: RegExp, name: string): string => {
    const values = Object.entries(fields)
      .filter(([key]) => pattern.test(key))
      .slice(0, 3)
      .map(([key, value]) => `${label(key)} ${fmt(key, value)}`);
    return `${name}: ${values.join(' · ') || 'nothing on this record.'}`;
  };
  return [
    standingHint,
    `Relationship: ${relation}`,
    complaintHint,
    group(/capacity|units|booked|available|slots/i, 'Shared capacity'),
    group(/reputation|default|violation/i, 'Reputation'),
  ].filter((hint) => hint !== '');
};

const Panel = ({ title, children }: { title: string; children: ReactNode }) => (
  <Card size="sm">
    <CardContent className="space-y-2">
      <h2 className="text-sm font-medium">{title}</h2>
      {children}
    </CardContent>
  </Card>
);

const FieldList = ({ entries }: { entries: readonly RecordMetric[] }) =>
  entries.length === 0 ? null : (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry, index) => (
        <div key={`${entry.label}-${index}`} className="contents">
          <dt className={MUTED}>{label(entry.label)}</dt>
          <dd className="text-right">{fmt(entry.label, entry.value)}</dd>
        </div>
      ))}
    </dl>
  );

function RecordRow({ record, active, onPick }: RowProps) {
  const score = standingOf(record);
  return (
    <li>
      <button
        type="button"
        aria-pressed={active}
        onClick={onPick}
        className={`${ROW} ${active ? 'bg-muted' : ''}`}
      >
        <span title={record.id}>
          {record.label ?? titleCase(record.id.replaceAll('_', ' '))}
        </span>
        {record.label && <span className={MUTED}>{record.id}</span>}
        {score !== undefined && (
          <>
            <span className={`ml-auto ${MUTED}`}>{score}</span>
            {score < LOW && <RiskBadge level={RISKS[rankOf(score)] ?? 'low'} />}
          </>
        )}
      </button>
    </li>
  );
}

type SelectedProps = {
  record: EntityRecordView;
  context: DeskProps['context'];
};

function SelectedRecord({ record, context }: SelectedProps) {
  const live = liveMetricsFor(record, context);
  const fields = Object.entries(record.fields ?? {}).map(([key, value]) => ({
    label: key,
    value,
  }));
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span title={`${record.kind} ${record.id}`}>
          {record.label ??
            `${titleCase(record.kind)} ${titleCase(record.id.replaceAll('_', ' '))}`}
        </span>
        <Button
          variant="outline"
          className="ml-auto"
          aria-label={`Copy reference ${record.id}`}
          onClick={() => void navigator.clipboard?.writeText(record.id)}
        >
          Copy reference
        </Button>
      </div>
      <FieldList entries={fields} />
      {live.length > 0 && <h4 className={HEADING}>Live status</h4>}
      <FieldList entries={live} />
      {hints(record).map((hint, index) => (
        <p key={index} className={`text-xs ${MUTED}`}>
          {hint}
        </p>
      ))}
    </>
  );
}

export function NeighboursDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const relations = context.records.filter((r) => RELATIONS.test(r.kind));
  const count = (pattern: RegExp): number =>
    relations.filter((record) => pattern.test(record.kind)).length;
  const complaintCount =
    count(/complaint/i) +
    relations.reduce((sum, record) => sum + (complaintsOf(record) ?? 0), 0);
  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of relations)
    if (matches(record, needle))
      grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  const groups = [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b));
  const byStanding = relations
    .filter((record) => standingOf(record) !== undefined)
    .sort(
      (a, b) =>
        (standingOf(a) ?? 0) - (standingOf(b) ?? 0) || a.id.localeCompare(b.id),
    )
    .slice(0, 12);
  const quickActions = actions
    .filter((action) => QUICK.test(`${action.toolName} ${action.description}`))
    .sort(
      (a, b) =>
        Number(b.available) - Number(a.available) ||
        a.label.localeCompare(b.label),
    )
    .slice(0, 14);
  const chips: readonly [string, number][] = [
    ['Neighbours', count(/neighbour|neighbor/i)],
    ['Competitor records', count(/competitor/i)],
    ['Complaints', complaintCount],
    ['Co-op records', count(/coop|co-?op|organization/i)],
  ];
  const navCents = context.finance.navCents;
  const competitors = competitorRows(context.records);
  const byId = new Map(competitors.map((row) => [row.id, row] as const));
  const relative = relativeNav(competitors, navCents);
  const drawers = capacityDrawers(context.records);
  const tightRows = drawers.flatMap((drawer) =>
    drawer.rows.flatMap((row) =>
      row.available !== undefined && row.available <= 2
        ? [{ kind: drawer.kind, row, available: row.available }]
        : [],
    ),
  );
  const elevator = context.desks?.sales?.elevator;
  const ownerUnits = elevator?.bookedUnitsByOwner ?? [];
  const ownerAttribution = ownerCapacityAttribution(
    ownerUnits,
    elevator?.bookedUnits,
  );
  const broker = brokerCapacityStatus(drawers);
  const buyers = context.desks?.sales?.buyerStanding?.counterparties ?? [];
  const buyerReceivables = receivablesByBuyer(context.desks?.sales?.contracts);
  const basis = basisPanel(context.records);
  const community = asRecord(context.desks?.community);
  const equipmentLoans = Array.isArray(community['equipmentLoans'])
    ? community['equipmentLoans'].map(asRecord)
    : [];
  const communityIntake = asRecord(community['intake']);
  const intakeCap =
    typeof communityIntake['dailyCapUnits'] === 'number'
      ? communityIntake['dailyCapUnits']
      : undefined;
  const intakeRemaining =
    typeof communityIntake['remainingUnits'] === 'number'
      ? communityIntake['remainingUnits']
      : typeof community['intakeRemainingUnits'] === 'number'
        ? community['intakeRemainingUnits']
        : undefined;
  const intakeReset =
    typeof communityIntake['resetYearIndex'] === 'number' &&
    typeof communityIntake['resetDay'] === 'number'
      ? `year ${communityIntake['resetYearIndex'] + 1} day ${communityIntake['resetDay']}`
      : undefined;
  const reputationEntries = scalars(asRecord(community['reputation']))
    .filter(([key]) => !/id$/i.test(key))
    .slice(0, 10);
  const channel = apiaryChannel(context);

  return (
    <div className="space-y-4">
      <CounterpartyPanel
        records={context.records}
        community={community}
        actions={actions}
        heading="Counterparty directory"
        scopeNote="Shared with the Office counterparty directory; the relationship board below narrows to neighbours, competitors and community organisations."
        onOpenAction={onOpenAction}
      />

      <header className="flex flex-wrap items-center gap-2">
        {chips.map(([name, value]) => (
          <Badge key={name} variant="outline" className={CHIP}>
            <span className={MUTED}>{name}</span>
            <span className="font-medium tabular-nums">{value}</span>
          </Badge>
        ))}
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Relationship board">
          <Input
            aria-label="Search neighbour, competitor, community and co-op records"
            placeholder="Search neighbours, competitors, co-ops…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {groups.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No neighbour or community records match.
            </p>
          ) : (
            <div className="max-h-96 space-y-3 overflow-auto">
              {groups.map(([kind, entries]) => (
                <div key={kind}>
                  <h3 className={HEADING}>
                    {titleCase(kind)} ({entries.length})
                  </h3>
                  <ul className="space-y-0.5">
                    {entries.map((record) => (
                      <RecordRow
                        key={`${record.kind}:${record.id}`}
                        record={record}
                        active={selected?.id === record.id}
                        onPick={() => setSelected(record)}
                      />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Selected record">
          {selected === undefined ? (
            <p className={`text-sm ${MUTED}`}>
              Select a neighbour or co-op record.
            </p>
          ) : (
            <SelectedRecord record={selected} context={context} />
          )}
        </Panel>

        <Panel title="Standing strip">
          {byStanding.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No standing values on record yet.
            </p>
          ) : (
            <ul
              aria-label="Relationships ordered by standing, lowest first"
              className="max-h-80 space-y-1 overflow-auto"
            >
              {byStanding.map((record) => (
                <RecordRow
                  key={`${record.kind}:${record.id}`}
                  record={record}
                  active={selected?.id === record.id}
                  onPick={() => setSelected(record)}
                />
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Quick actions">
          <div className="flex flex-wrap gap-1.5">
            {quickActions.map((action) => (
              <Button
                key={action.id}
                variant="outline"
                disabled={!action.available}
                onClick={() =>
                  onOpenAction(action.id, prefill(action, selected))
                }
              >
                {action.label}
              </Button>
            ))}
            {quickActions.length === 0 && (
              <p className={`text-sm ${MUTED}`}>No matching actions.</p>
            )}
          </div>
        </Panel>

        <Panel title="Equipment loans">
          {equipmentLoans.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No equipment loans reported.
            </p>
          ) : (
            <ul className="space-y-1 text-xs">
              {equipmentLoans.map((loan, index) => {
                const machineId = String(loan['machineId'] ?? '');
                const machine = context.machines.find(
                  (entry) => entry.machineId === machineId,
                );
                return (
                  <li
                    key={String(loan['id'] ?? `${machineId}-${index}`)}
                    className="flex flex-wrap items-baseline gap-2"
                  >
                    <span className="font-medium">
                      {machine?.name ?? (machineId || 'machine not reported')}
                    </span>
                    <Badge variant="outline">
                      {String(loan['direction'] ?? 'loan')}
                    </Badge>
                    <span>{String(loan['neighbourId'] ?? 'neighbour')}</span>
                    <span className={MUTED}>
                      due day {String(loan['dueDay'] ?? '?')} ·{' '}
                      {String(loan['status'] ?? 'status not reported')}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Food-bank intake">
          {intakeCap === undefined && intakeRemaining === undefined ? (
            <p className={`text-sm ${MUTED}`}>
              No food-bank intake window published.
            </p>
          ) : (
            <p className="text-xs">
              {intakeRemaining ?? '?'} of {intakeCap ?? '?'} units left today
              {intakeRemaining === 0
                ? ' - intake closed until reset'
                : ' - accepting today'}
              {intakeReset === undefined ? '' : ` · resets ${intakeReset}`}
            </p>
          )}
        </Panel>

        <Panel title="Neighbour standings (unofficial)">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Relative NAV is context only, never part of the official score.
          </p>
          {relative.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>No neighbours in this run.</p>
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-xs">
                <caption className="sr-only">
                  Unofficial neighbour standings with relative NAV beside the
                  farm
                </caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Neighbour
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Kind
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Standing
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Band
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      NAV
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      vs my NAV
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Note
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {relative.map((row) => {
                    const source = byId.get(row.id);
                    return (
                      <tr key={row.id} className="border-t border-border/50">
                        <th scope="row" className="py-1 text-left font-normal">
                          {row.label ?? row.id}
                        </th>
                        <td className="py-1">
                          {source?.kind ?? 'not reported'}
                        </td>
                        <td className="py-1 text-right tabular-nums">
                          {source?.standing ?? 'not reported'}
                        </td>
                        <td className="py-1">
                          {source?.band ?? 'not reported'}
                        </td>
                        <td className="py-1 text-right tabular-nums">
                          {row.navCents === undefined
                            ? 'not published'
                            : money(row.navCents)}
                        </td>
                        <td className="py-1 text-right tabular-nums">
                          {row.deltaCents === undefined ||
                          row.ratio === undefined
                            ? 'no comparison'
                            : `${row.deltaCents >= 0 ? '+' : ''}${money(row.deltaCents)} · ${row.ratio}×`}
                        </td>
                        <td className={`py-1 ${MUTED}`}>{row.note}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {navCents === undefined ? (
            <p className={`text-xs ${MUTED}`}>
              Your NAV is not published yet, so no comparison is drawn.
            </p>
          ) : null}
        </Panel>

        <Panel title="Shared capacity">
          {drawers.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No elevator, contractor or broker capacity records.
            </p>
          ) : (
            <div className="space-y-3">
              {drawers.map((drawer) => (
                <div key={drawer.kind}>
                  <h3 className={HEADING}>
                    {titleCase(drawer.kind)} capacity ({drawer.rows.length})
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                    <caption className="sr-only">
                      {titleCase(drawer.kind)} capacity by record
                    </caption>
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th scope="col" className="py-1 font-medium">
                          Record
                        </th>
                        <th scope="col" className="py-1 font-medium">
                          Rotation holder
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Day
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Capacity
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Booked
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Your bookings
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Your share
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Available
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Crew-days
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {drawer.rows.map((row) => (
                        <tr key={row.id} className="border-t border-border/50">
                          <th
                            scope="row"
                            className="py-1 text-left font-mono font-normal"
                          >
                            {row.id}
                          </th>
                          <td className="py-1">
                            {row.owner ?? 'not attributed'}
                          </td>
                          <td className="py-1 text-right tabular-nums">
                            {row.day ?? '–'}
                          </td>
                          <td className="py-1 text-right tabular-nums">
                            {row.capacity ?? '–'}
                          </td>
                          <td className="py-1 text-right tabular-nums">
                            {row.booked ?? '–'}
                          </td>
                          <td className="py-1 text-right tabular-nums">
                            {row.farmBooked ?? '–'}
                          </td>
                          <td className="py-1 text-right tabular-nums">
                            {row.playerSharePct === undefined
                              ? '–'
                              : `${row.playerSharePct}%`}
                          </td>
                          <td className="py-1 text-right tabular-nums">
                            {row.available ?? '–'}
                          </td>
                          <td className="py-1 text-right tabular-nums">
                            {row.crewDays ?? '–'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </div>
              ))}
              {elevator === undefined ? null : ownerUnits.length === 0 ? (
                <p className={`text-xs ${MUTED}`}>
                  Owner breakdown not published for this session.
                </p>
              ) : (
                <div>
                  <h3 className={HEADING}>Elevator slots · booked units by owner</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                    <caption className="sr-only">
                      Elevator booked units by owner
                    </caption>
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th scope="col" className="py-1 font-medium">
                          Owner
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Booked units
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Share
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {ownerUnits.map((owner) => (
                        <tr
                          key={owner.ownerId}
                          className="border-t border-border/50"
                        >
                          <th
                            scope="row"
                            className="py-1 text-left font-normal"
                          >
                            {titleCase(owner.ownerId.replaceAll('_', ' '))}
                          </th>
                          <td className="py-1 text-right tabular-nums">
                            {owner.bookedUnits}
                          </td>
                          <td className="py-1 text-right tabular-nums">
                            {owner.sharePct}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </div>
              )}
              <p className="text-[10px] text-muted-foreground">
                NPC bookings are seeded and deterministic for this run; the
                rotation holder is not the owner of every booked unit.
              </p>
              {ownerUnits.length === 0 ? null : (
                <p className="text-[10px] text-muted-foreground">
                  {ownerAttribution.note}
                </p>
              )}
              <p className="text-[10px] text-muted-foreground">
                {broker.label}
              </p>
            </div>
          )}
        </Panel>

        <Panel title="Basis panel">
          {basis.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>No basis quotes reported.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <caption className="sr-only">Basis quotes by buyer</caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Buyer
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Basis
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {basis.map((row) => (
                    <tr key={row.id} className="border-t border-border/50">
                      <th scope="row" className="py-1 text-left font-normal">
                        {row.buyer}
                      </th>
                      <td className="py-1 text-right tabular-nums">
                        {row.basisCents === undefined
                          ? 'not published'
                          : money(row.basisCents)}
                      </td>
                      <td className="py-1">{row.status ?? 'not reported'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-[10px] text-muted-foreground">
            {BASIS_ATTRIBUTION_NOTE}
          </p>
        </Panel>

        <Panel title="Tight-week tips">
          {drawers.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>No capacity weeks to review.</p>
          ) : tightRows.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No tight weeks in the published capacity.
            </p>
          ) : (
            <ul className="space-y-0.5 text-xs">
              {tightRows.map(({ kind, row, available }) => (
                <li key={`${kind}:${row.id}`}>
                  {titleCase(kind)} {titleCase(row.id.replaceAll('_', ' '))}
                  {row.day === undefined ? '' : ` on day ${row.day}`} has{' '}
                  {available} left.
                  {row.owner === undefined
                    ? ''
                    : ` ${row.owner} holds this slot in the rotation.`}{' '}
                  Book early or try another outlet.
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Reputation">
          {reputationEntries.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>No reputation reported.</p>
          ) : (
            <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
              {reputationEntries.map(([key, value]) => (
                <div key={key} className="contents">
                  <dt className={MUTED}>{label(key)}</dt>
                  <dd className="text-right tabular-nums">{fmt(key, value)}</dd>
                </div>
              ))}
            </dl>
          )}
        </Panel>

        <Panel title="Buyer standing">
          {buyers.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No buyer standing reported for this run.
            </p>
          ) : (
            <ul className="space-y-1">
              {buyers.map((buyer) => {
                const receivable = buyerReceivables.get(buyer.counterpartyId);
                return (
                  <BuyerCard
                    key={buyer.counterpartyId}
                    buyer={buyer}
                    {...(receivable === undefined
                      ? {}
                      : { receivableCents: receivable })}
                  />
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Apiary channel">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Unofficial neighbour context; honey sales settle through the action
            desk.
          </p>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
            <div className="contents">
              <dt className={MUTED}>Hives in bloom</dt>
              <dd className="text-right tabular-nums">
                {channel.summary.inBloom} of {channel.summary.hives}
              </dd>
            </div>
            <div className="contents">
              <dt className={MUTED}>Honey on hives</dt>
              <dd className="text-right tabular-nums">
                {channel.summary.honeyKg} kg
              </dd>
            </div>
            <div className="contents">
              <dt className={MUTED}>Honey price</dt>
              <dd className="text-right tabular-nums">
                {channel.price.quoteCents === undefined
                  ? channel.price.catalogBaseCents === undefined
                    ? 'not published'
                    : `${money(channel.price.catalogBaseCents)}/${channel.price.unit ?? 'unit'} catalog base`
                  : `${money(channel.price.quoteCents)}/${channel.price.unit ?? 'unit'}${
                      channel.price.changeCents === undefined
                        ? ''
                        : ` (${channel.price.changeCents >= 0 ? '+' : ''}${money(channel.price.changeCents)})`
                    }`}
              </dd>
            </div>
          </dl>
          <p className={`text-xs ${MUTED}`}>{channel.price.label}</p>
          <p className={`text-xs ${MUTED}`}>{channel.supplyPressure.label}</p>
          {channel.contracts.length === 0 ? null : (
            <>
              <h3 className={HEADING}>Pollination contracts</h3>
              <ul className="space-y-0.5 text-xs">
                {channel.contracts.map((contract) => (
                  <li key={contract.colonyId} className="flex flex-wrap gap-2">
                    <span className="font-mono">{contract.colonyId}</span>
                    {contract.bloomOverlapDays === undefined ? null : (
                      <span className="tabular-nums">
                        overlap {contract.bloomOverlapDays} days
                      </span>
                    )}
                    {contract.deliveryBasis === undefined ? null : (
                      <span className={MUTED}>{contract.deliveryBasis}</span>
                    )}
                    <span className={MUTED}>
                      {contract.settlementRisk === undefined
                        ? 'weather risk unavailable'
                        : `settlement risk ${contract.settlementRisk}`}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="text-[10px] text-muted-foreground">
            Preview only; accept contracts through the action desk.
          </p>
        </Panel>
      </div>
    </div>
  );
}
