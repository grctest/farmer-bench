import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { MetricGauge, StatStrip } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

const SECURITY_RECORD = /control|alarm|patrol|security|camera|theft|incident/i;
const SECURITY_TOOL =
  /security|patrol|alarm|control|camera|lock|lighting|infrastructure|gate/i;
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

type Scalar = string | number | boolean;

interface Labelled {
  readonly label: string;
  readonly value: Scalar;
}

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number') {
    if (/cents/i.test(key)) return money(value);
    if (/pct|percent/i.test(key)) return `${value}%`;
    return String(Math.round(value * 100) / 100);
  }
  return value;
}

function isAlarmRecord(record: EntityRecordView): boolean {
  return /alarm/i.test(`${record.kind} ${record.id}`);
}

function investigated(record: EntityRecordView): boolean | undefined {
  const value = record.fields?.['investigated'];
  return typeof value === 'boolean' ? value : undefined;
}

function openAlarmCount(
  records: readonly EntityRecordView[],
  alerts: DeskProps['context']['alerts'],
): number {
  const fromRecords = records.filter(
    (record) => isAlarmRecord(record) && investigated(record) !== true,
  ).length;
  const fromAlerts = alerts.filter((alert) =>
    /security|alarm|theft/i.test(
      typeof alert === 'string' ? alert : JSON.stringify(alert),
    ),
  ).length;
  return Math.max(fromRecords, fromAlerts);
}

function Unavailable({ label, reason }: { label: string; reason: string }) {
  return (
    <div className="rounded border border-dashed px-2 py-1.5 text-xs">
      <span className="font-medium">{label}: </span>
      <span className={MUTED}>unavailable - {reason}</span>
    </div>
  );
}

function RecordFacts({ record }: { record: EntityRecordView }) {
  const rows: Labelled[] = Object.entries(record.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  if (rows.length === 0) {
    return <p className={`text-xs ${MUTED}`}>No published fields.</p>;
  }
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {rows.map((row) => (
        <div key={row.label} className="contents">
          <dt className={MUTED}>{titleCase(row.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(row.label, row.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function prefillFor(
  action: GameActionView,
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [`${base}_id`, `${base}Id`, 'alarm_id', 'site_id', 'id'];
  const key = candidates.find((entry) => action.propertyKeys.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function IncidentsCard({
  incidents,
  floodProtected,
  today,
}: {
  incidents: NonNullable<
    NonNullable<DeskProps['context']['desks']>['incidents']
  >;
  floodProtected:
    | NonNullable<DeskProps['context']['desks']>['floodProtected']
    | undefined;
  today: number;
}) {
  return (
    <Card className="lg:col-span-2">
      <CardContent className="space-y-2">
        <CardTitle>Incidents</CardTitle>
        {incidents.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>
            No open incidents. The engine opens one when a hazard event needs a
            playbook response.
          </p>
        ) : (
          <ul className="space-y-1 text-xs">
            {incidents.map((incident) => {
              const daysLeft = incident.deadlineDay - today;
              return (
                <li
                  key={incident.id}
                  className="flex flex-wrap items-center gap-2 border-b pb-1 last:border-b-0"
                >
                  <span className="font-mono">{incident.id}</span>
                  <Badge variant="outline">{incident.kind}</Badge>
                  <Badge
                    variant={
                      incident.status === 'contained'
                        ? 'secondary'
                        : 'destructive'
                    }
                  >
                    {incident.status}
                  </Badge>
                  <span className={MUTED}>
                    deadline day {incident.deadlineDay}
                    {daysLeft < 0
                      ? ' · overdue'
                      : ` · ${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}
                  </span>
                  <span className="tabular-nums">
                    {money(incident.lossPerDayCents)}/day at risk
                  </span>
                  {incident.responseScore === undefined ? null : (
                    <span className="tabular-nums">
                      response {incident.responseScore}%
                    </span>
                  )}
                  {incident.remainingActions.length === 0 ? null : (
                    <span className="flex flex-wrap gap-1">
                      {incident.remainingActions.map((action) => (
                        <span
                          key={action}
                          className="rounded-full border px-1.5 py-0.5 text-[10px]"
                        >
                          {action}
                        </span>
                      ))}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {floodProtected === undefined ? null : (
          <p className={`text-xs ${MUTED}`}>
            Flood-protected: {floodProtected.machines} machines ·{' '}
            {floodProtected.structures} structures.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function numberValue(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function GateAccessCard({
  infrastructure,
}: {
  infrastructure: Record<string, unknown>;
}) {
  const gates = Array.isArray(infrastructure['gates'])
    ? infrastructure['gates'].map(asRecord)
    : [];
  const perimeter = asRecord(infrastructure['perimeter']);
  const exposure = numberValue(perimeter['theftExposureFactor']);
  const deterrence = numberValue(perimeter['theftDeterrenceFactor']);
  const gateUplift = numberValue(perimeter['gateUpliftPct']);
  const failedIds = Array.isArray(perimeter['failedAssetIds'])
    ? perimeter['failedAssetIds'].filter(
        (id): id is string => typeof id === 'string',
      )
    : [];
  return (
    <Card className="lg:col-span-2">
      <CardContent className="space-y-2">
        <CardTitle>Gate access</CardTitle>
        {gates.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>
            No gates yet. Gates control who and what enters your farm.
          </p>
        ) : (
          <ul className="space-y-2 text-xs">
            {gates.map((gate) => {
              const id = typeof gate['id'] === 'string' ? gate['id'] : 'gate';
              const condition = numberValue(gate['conditionPct']);
              const dueDay = numberValue(gate['dueDay']);
              const daysUntilDue = numberValue(gate['daysUntilDue']);
              const overdueDays = numberValue(gate['overdueDays']);
              const failed = gate['failed'] === true;
              const servesFieldId =
                typeof gate['servesFieldId'] === 'string'
                  ? gate['servesFieldId']
                  : undefined;
              const lastInspectedDay = numberValue(gate['lastInspectedDay']);
              const lock = asRecord(gate['lock']);
              const lockSite =
                typeof lock['siteId'] === 'string' ? lock['siteId'] : 'yard';
              const locksInstalled = lock['installed'] === true;
              const access = Array.isArray(gate['access'])
                ? gate['access'].map(asRecord)
                : [];
              const inspection =
                overdueDays !== undefined && overdueDays > 0
                  ? `overdue ${overdueDays} day${overdueDays === 1 ? '' : 's'}`
                  : daysUntilDue === undefined
                    ? undefined
                    : `${daysUntilDue} day${daysUntilDue === 1 ? '' : 's'} until inspection`;
              return (
                <li key={id} className="space-y-1 rounded border p-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">Gate</Badge>
                    <span className="font-mono">{id}</span>
                    {failed ? (
                      <Badge variant="destructive" className="ml-auto">
                        failed
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="ml-auto">
                        passable
                      </Badge>
                    )}
                  </div>
                  {condition === undefined ? null : (
                    <MetricGauge
                      label="Condition"
                      value={condition}
                      tone={
                        condition < 40
                          ? 'danger'
                          : condition < 70
                            ? 'warning'
                            : 'success'
                      }
                    />
                  )}
                  <p className={MUTED}>
                    Serves{' '}
                    {servesFieldId === undefined
                      ? 'yard and all fields'
                      : `field ${servesFieldId}`}
                    {dueDay === undefined ? '' : ` · due day ${dueDay}`}
                    {inspection === undefined ? '' : ` · ${inspection}`}
                  </p>
                  <p className={MUTED}>
                    Last inspected:{' '}
                    {lastInspectedDay === undefined
                      ? 'never'
                      : `day ${lastInspectedDay}`}
                  </p>
                  <div>
                    <h4 className={HEADING}>Access list</h4>
                    <ul className="space-y-0.5">
                      {access.map((entry, index) => {
                        const name =
                          typeof entry['entry'] === 'string'
                            ? entry['entry']
                            : 'entry';
                        const state =
                          typeof entry['state'] === 'string'
                            ? entry['state']
                            : 'open';
                        const reason =
                          typeof entry['reason'] === 'string'
                            ? entry['reason']
                            : '';
                        return (
                          <li
                            key={`${name}-${index}`}
                            className="flex flex-wrap items-center gap-2"
                          >
                            <span className="font-mono">{name}</span>
                            <Badge
                              variant={
                                state === 'blocked'
                                  ? 'destructive'
                                  : state === 'locked'
                                    ? 'secondary'
                                    : 'outline'
                              }
                            >
                              {state}
                            </Badge>
                            <span className={MUTED}>{reason}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                  <p className="flex flex-wrap items-center gap-2">
                    <Badge variant={locksInstalled ? 'secondary' : 'outline'}>
                      Locks: {locksInstalled ? 'installed' : 'not installed'}
                    </Badge>
                    <span className={MUTED}>at {lockSite}</span>
                  </p>
                </li>
              );
            })}
          </ul>
        )}
        <p className={`text-xs ${MUTED}`}>
          Theft exposure{' '}
          {exposure === undefined ? 'unavailable' : `${exposure.toFixed(2)}x`}
          {gateUplift === undefined
            ? ''
            : ` · gate contributed +${gateUplift}%`}
          {deterrence === undefined
            ? ''
            : ` · deterrence factor ${deterrence.toFixed(2)}x`}
          {failedIds.length === 0
            ? ''
            : ` · failed perimeter: ${failedIds.join(', ')}`}
        </p>
        <p className={`text-xs ${MUTED}`}>
          Per-gate latches and a worker or machine allow-list are not modelled
          yet; this card shows the lock and access state the engine publishes.
        </p>
      </CardContent>
    </Card>
  );
}

export function SecurityDesk({
  context,
  detail,
  actions,
  onOpenAction: open,
}: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();

  const records = context.records.filter((record) =>
    SECURITY_RECORD.test(`${record.kind} ${record.id} ${record.label ?? ''}`),
  );
  const controls = records.filter((record) =>
    /control/i.test(`${record.kind} ${record.id}`),
  );
  const alarms = records.filter(isAlarmRecord);
  const openAlarms = openAlarmCount(records, context.alerts);

  const theftLog = (detail?.inbox ?? []).filter((entry) =>
    /theft|stolen|break|trespass|alarm/i.test(`${entry.tool} ${entry.text}`),
  );
  const infrastructure = asRecord(context.desks?.infrastructure);

  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of records) {
    const hay =
      `${record.kind} ${record.id} ${record.label ?? ''}`.toLowerCase();
    if (needle !== '' && !hay.includes(needle)) continue;
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }

  const selectedMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const quickActions = actions
    .filter((action) =>
      SECURITY_TOOL.test(
        `${action.toolName} ${action.description} ${action.label}`,
      ),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 12);

  return (
    <section aria-label="Security desk" className="space-y-3">
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">Security desk</h2>
        <Badge variant="secondary">Controls: {controls.length}</Badge>
        <Badge variant="secondary">Alarms: {alarms.length}</Badge>
        {openAlarms === 0 ? (
          <Badge variant="outline">No open alarms</Badge>
        ) : (
          <Badge variant="destructive">Open alarms: {openAlarms}</Badge>
        )}
      </header>

      <StatStrip
        items={[
          { label: 'Installed controls', value: controls.length },
          { label: 'Alarm records', value: alarms.length },
          { label: 'Open alarms', value: openAlarms },
          { label: 'Inbox security notes', value: theftLog.length },
        ]}
      />

      <div className="grid gap-2 md:grid-cols-3">
        <Unavailable
          label="Deterrence meter"
          reason="the theft deterrence factor is a tool readout, not a dashboard value"
        />
        <Unavailable
          label="Patrol clock"
          reason="patrol stamps are not published as records"
        />
        <Unavailable
          label="Power state"
          reason="control power is resolved per control inside the engine"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label="Search security records"
          placeholder="Search controls and alarms…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="max-w-xs"
        />
        {quickActions.slice(0, 3).map((action) => (
          <Button
            key={action.id}
            size="sm"
            variant="outline"
            disabled={!action.available}
            title={action.reason ?? action.description}
            onClick={() => open(action.id, prefillFor(action, selected))}
          >
            {action.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Control catalogue</CardTitle>
            {controls.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No security controls installed. Lighting, alarms, locks and GPS
                trackers are bought with the install action.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {controls.map((record) => (
                  <li key={`${record.kind}:${record.id}`}>
                    <button
                      type="button"
                      aria-pressed={selected?.id === record.id}
                      onClick={() =>
                        setSelected((current) =>
                          current?.id === record.id ? undefined : record,
                        )
                      }
                      className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left hover:bg-muted aria-pressed:bg-muted"
                    >
                      <span className="font-mono">{record.id}</span>
                      <span className={MUTED}>
                        {record.label ?? record.kind}
                      </span>
                      {typeof record.fields?.['conditionPct'] === 'number' ? (
                        <span className="ml-auto">
                          condition {record.fields['conditionPct']}%
                        </span>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {selected === undefined ? (
              <p className={`text-xs ${MUTED}`}>Select a record to inspect.</p>
            ) : (
              <div className="rounded border p-2">
                <h3 className={HEADING}>
                  {selected.kind}: {selected.id}
                </h3>
                <RecordFacts record={selected} />
                {selectedMetrics.length === 0 ? null : (
                  <dl className="mt-1 grid grid-cols-2 gap-x-3 text-xs">
                    {selectedMetrics.map((metric) => (
                      <div key={metric.label} className="contents">
                        <dt className={MUTED}>{titleCase(metric.label)}</dt>
                        <dd className="text-right tabular-nums">
                          {formatValue(metric.label, metric.value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Alarm inbox</CardTitle>
            {alarms.length === 0 && context.alerts.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>No alarms or alerts today.</p>
            ) : (
              <ul className="space-y-1 text-xs">
                {alarms.map((record) => (
                  <li
                    key={`${record.kind}:${record.id}`}
                    className="flex flex-wrap items-center gap-2 border-b pb-1 last:border-b-0"
                  >
                    <span className="font-mono">{record.id}</span>
                    <Badge
                      variant={
                        investigated(record) === true
                          ? 'secondary'
                          : 'destructive'
                      }
                    >
                      {investigated(record) === true ? 'investigated' : 'open'}
                    </Badge>
                    {typeof record.fields?.['siteId'] === 'string' ? (
                      <span className={MUTED}>
                        site {record.fields['siteId']}
                      </span>
                    ) : null}
                  </li>
                ))}
                {context.alerts
                  .filter((alert) =>
                    /security|alarm|theft/i.test(
                      typeof alert === 'string' ? alert : JSON.stringify(alert),
                    ),
                  )
                  .slice(0, 8)
                  .map((alert, index) => (
                    <li
                      key={`alert-${index}`}
                      className="border-b pb-1 text-destructive last:border-b-0"
                    >
                      {typeof alert === 'string'
                        ? alert
                        : ((asRecord(alert)['message'] as string | undefined) ??
                          JSON.stringify(alert).slice(0, 160))}
                    </li>
                  ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <IncidentsCard
          incidents={context.desks?.incidents ?? []}
          floodProtected={context.desks?.floodProtected}
          today={context.session.day}
        />

        <GateAccessCard infrastructure={infrastructure} />

        <Card className="lg:col-span-2">
          <CardContent className="space-y-2">
            <CardTitle>Theft and incident log</CardTitle>
            {theftLog.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No theft, alarm or incident notes in this session's inbox yet.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {theftLog.slice(0, 12).map((entry) => (
                  <li
                    key={entry.id}
                    className="flex gap-2 border-b pb-1 last:border-b-0"
                  >
                    <Badge variant="outline">{entry.tool}</Badge>
                    <span className="min-w-0 flex-1">
                      {entry.text.slice(0, 240)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className={`text-xs ${MUTED}`}>
              Each note keeps the tool that produced it; controls are credited
              by the engine's deterrence factor, which this desk cannot show.
            </p>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
