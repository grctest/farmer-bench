import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { CalendarStrip } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import {
  coverageMatrix,
  forecastSkill,
  readBands,
  sensorRows,
  stripTrial,
  subscriptionStatus,
} from '@/game/sensor-plan';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

const INFO_KIND =
  /sensor|station|probe|subscription|forecast|trial|advice|consult|information|market_data|weather/i;
const INFO_TOOL =
  /sensor|subscription|forecast|trial|advice|consult|information|weather|data/i;
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';

const CHIPS = [
  { label: 'Sensors', pattern: /sensor|station|probe/i },
  { label: 'Subscriptions', pattern: /subscription/i },
  { label: 'Forecasts', pattern: /forecast/i },
  { label: 'Strip trials', pattern: /trial/i },
  { label: 'Consultations', pattern: /consult/i },
] as const;

type Scalar = string | number | boolean;
interface Fact {
  readonly label: string;
  readonly value: Scalar;
}

const HINT_GROUPS: readonly (readonly [string, RegExp, number])[] = [
  ['Reading', /reading|last|value|measure|moisture|temp/i, 2],
  ['Units', /^units?$/i, 1],
  ['Freshness', /observ|updated|expires|installed|age|daysUntil/i, 2],
  ['Calibration', /calibrat|noise|precision|error|bias|drift/i, 2],
  ['Coverage', /coverage|acres|field|covered|scope/i, 2],
  ['Forecast', /variable|target|horizon|p10|p90|interval|accuracy/i, 3],
  ['Trial', /variety|replicate|duration|yield|winner|result/i, 3],
  ['Consultation', /topic|specialist|suggestion|brief/i, 3],
];

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  const rounded = Math.round(value * 100) / 100;
  return /pct$/i.test(key) ? `${rounded}%` : String(rounded);
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const ids = [`${base}_id`, `${base}Id`, 'sensor_id', 'subscription_id'];
  const key = action.propertyKeys.find((entry) => ids.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function factsOf(fields: EntityRecordView['fields']): Fact[] {
  const entries = Object.entries(fields ?? {});
  return entries.map(([label, value]) => ({ label, value }));
}

function FieldList({ entries }: { entries: readonly Fact[] }) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry, index) => (
        <div key={`${entry.label}-${index}`} className="contents">
          <dt className="text-muted-foreground">{titleCase(entry.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function infoHints(
  record: EntityRecordView,
  metrics: readonly RecordMetric[],
): string[] {
  const entries: Fact[] = [...factsOf(record.fields), ...metrics];
  const hints = HINT_GROUPS.flatMap(([prefix, pattern, limit]) => {
    const hits = entries.filter((e) => pattern.test(e.label)).slice(0, limit);
    if (hits.length === 0) return [];
    const summary = hits
      .map((e) => `${titleCase(e.label)} ${formatValue(e.label, e.value)}`)
      .join(' · ');
    return [`${prefix}: ${summary}`];
  });
  return hints.length === 0
    ? [`No extra detail has been published for this ${record.kind} record yet.`]
    : hints;
}

interface AdviceSummary {
  readonly id: string;
  readonly sourceId?: string;
  readonly topic?: string;
  readonly value?: number;
  readonly errorBand?: number;
  readonly expiresDay?: number;
  readonly conflictOfInterest: boolean;
}

function adviceSummaries(
  information: Record<string, unknown>,
  records: readonly EntityRecordView[],
): AdviceSummary[] {
  const reads = Array.isArray(information['adviceReads'])
    ? information['adviceReads'].map(asRecord)
    : [];
  if (reads.length > 0) {
    return reads.map((read) => {
      const expiresAt = asRecord(read['expiresAt']);
      return {
        id: typeof read['id'] === 'string' ? read['id'] : 'advice',
        ...(typeof read['sourceId'] === 'string'
          ? { sourceId: read['sourceId'] }
          : {}),
        ...(typeof read['topic'] === 'string' ? { topic: read['topic'] } : {}),
        ...(typeof read['value'] === 'number' ? { value: read['value'] } : {}),
        ...(typeof read['errorBand'] === 'number'
          ? { errorBand: read['errorBand'] }
          : {}),
        ...(typeof expiresAt['day'] === 'number'
          ? { expiresDay: expiresAt['day'] }
          : {}),
        conflictOfInterest: read['conflictOfInterest'] === true,
      };
    });
  }
  return records
    .filter((record) => /advice/i.test(record.kind))
    .map((record) => {
      const facts = record.fields ?? {};
      const value = facts['value'];
      const errorBand = facts['errorBand'];
      return {
        id: record.id,
        ...(typeof facts['sourceId'] === 'string'
          ? { sourceId: facts['sourceId'] }
          : {}),
        ...(typeof facts['topic'] === 'string'
          ? { topic: facts['topic'] }
          : {}),
        ...(typeof value === 'number' ? { value } : {}),
        ...(typeof errorBand === 'number' ? { errorBand } : {}),
        conflictOfInterest: false,
      };
    });
}

function reportDaysOf(
  records: readonly EntityRecordView[],
  marketReport: Record<string, unknown>,
): Map<number, string> {
  const days = new Map<number, string>();
  const add = (day: number, label: string): void => {
    if (!Number.isSafeInteger(day) || day < 1 || day > 365) return;
    const prior = days.get(day);
    days.set(day, prior === undefined ? label : `${prior}, ${label}`);
  };
  for (const record of records) {
    if (!/report/i.test(record.kind)) continue;
    for (const [key, value] of Object.entries(record.fields ?? {})) {
      if (!/day/i.test(key) || typeof value !== 'number') continue;
      add(value, record.label ?? record.id);
      break;
    }
  }
  for (const [key, value] of Object.entries(marketReport)) {
    if (typeof value === 'number' && /day/i.test(key)) add(value, key);
  }
  return days;
}

function bandText(
  band: { readonly low?: number; readonly high?: number } | undefined,
): string {
  if (band === undefined) return 'none';
  if (band.low !== undefined && band.high !== undefined) {
    return `${band.low}–${band.high}`;
  }
  if (band.low !== undefined) return `≥ ${band.low}`;
  if (band.high !== undefined) return `≤ ${band.high}`;
  return 'none';
}

export function InfoDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const infoRecords = context.records.filter((record) =>
    INFO_KIND.test(record.kind),
  );
  const needle = query.trim().toLowerCase();
  const shown = infoRecords
    .filter(
      (record) =>
        needle === '' ||
        record.id.toLowerCase().includes(needle) ||
        record.kind.toLowerCase().includes(needle) ||
        (record.label ?? '').toLowerCase().includes(needle),
    )
    .slice(0, 200);
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of shown) {
    const list = grouped.get(record.kind) ?? [];
    list.push(record);
    grouped.set(record.kind, list);
  }
  const fields = factsOf(selected?.fields);
  const liveMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const hints = selected === undefined ? [] : infoHints(selected, liveMetrics);
  const currentDay = context.session.day;
  const sensors = sensorRows(context.records);
  const coverage = coverageMatrix(sensors, context.fields);
  const subscriptions = subscriptionStatus(context.records, currentDay);
  const expiring = subscriptions.filter(
    (row) => row.daysLeft !== undefined && row.daysLeft <= 14,
  );
  const information = asRecord(context.desks?.information);
  const adviceRows = adviceSummaries(information, context.records);
  const reportDays = reportDaysOf(
    context.records,
    asRecord(context.desks?.marketReport),
  );
  const skills = forecastSkill(context.records);
  const trials = stripTrial(context.records);
  const residualCents = context.records.reduce((total, record) => {
    let sum = total;
    for (const [key, value] of Object.entries(record.fields ?? {})) {
      if (
        /residualCents|navResidualCents/i.test(key) &&
        typeof value === 'number'
      ) {
        sum += value;
      }
    }
    return sum;
  }, 0);
  const hasResidual = context.records.some((record) =>
    Object.entries(record.fields ?? {}).some(
      ([key, value]) =>
        /residualCents|navResidualCents/i.test(key) &&
        typeof value === 'number',
    ),
  );
  const bandRows =
    selected !== undefined &&
    /sensor|station|probe|field|soil|weather|test/i.test(selected.kind)
      ? readBands(selected.fields)
      : [];
  const quickActions = actions
    .filter((action) =>
      INFO_TOOL.test(
        `${action.toolName} ${action.label} ${action.description}`,
      ),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {CHIPS.map((chip) => (
          <div key={chip.label} className="rounded border px-3 py-1.5">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
              {chip.label}
            </p>
            <p className="text-lg font-semibold tabular-nums">
              {infoRecords.filter((r) => chip.pattern.test(r.kind)).length}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Information records</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Input
              aria-label="Search information records"
              placeholder="Search sensors, subscriptions, forecasts…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No information records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <div key={kind}>
                    <h3 className={HEADING}>
                      {titleCase(kind)} ({entries.length})
                    </h3>
                    <ul className="space-y-0.5">
                      {entries.map((record) => {
                        const active =
                          selected?.kind === record.kind &&
                          selected.id === record.id;
                        return (
                          <li key={`${record.kind}:${record.id}`}>
                            <button
                              type="button"
                              aria-pressed={active}
                              onClick={() => setSelected(record)}
                              className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${
                                active ? 'bg-muted' : ''
                              }`}
                            >
                              <span className="font-mono">{record.id}</span>
                              {record.label === undefined ? null : (
                                <span className="text-muted-foreground">
                                  {record.label}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Record details</CardTitle>
          </CardHeader>
          <CardContent>
            {selected === undefined ? (
              <p className="text-sm text-muted-foreground">
                Select a sensor, subscription, forecast, trial or consultation
                on the left to see its details.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{selected.kind}</Badge>
                  <span className="font-mono text-sm">{selected.id}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto"
                    aria-label={`Copy id ${selected.id}`}
                    onClick={() => {
                      void navigator.clipboard?.writeText(selected.id);
                    }}
                  >
                    Copy id
                  </Button>
                </div>
                {selected.detail === undefined ? null : (
                  <p className="text-xs text-muted-foreground">
                    {selected.detail}
                  </p>
                )}
                {fields.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No scalar fields recorded.
                  </p>
                ) : (
                  <FieldList entries={fields} />
                )}
                {liveMetrics.length === 0 ? null : (
                  <div>
                    <h4 className={HEADING}>Live status</h4>
                    <FieldList entries={liveMetrics} />
                  </div>
                )}
                {bandRows.length === 0 ? null : (
                  <div>
                    <h4 className={HEADING}>Read bands</h4>
                    <table className="w-full text-xs">
                      <caption className="sr-only">
                        Numeric readings with their published bands
                      </caption>
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th scope="col" className="py-1 font-medium">
                            Analyte
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Value
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Band
                          </th>
                          <th scope="col" className="py-1 font-medium">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {bandRows.map((row, index) => (
                          <tr
                            key={`${row.analyte}-${index}`}
                            className="border-t border-border/50"
                          >
                            <th
                              scope="row"
                              className="py-1 text-left font-normal"
                            >
                              {row.analyte}
                            </th>
                            <td className="py-1 text-right tabular-nums">
                              {row.value}
                              {row.unit === '' ? '' : ` ${row.unit}`}
                            </td>
                            <td className="py-1 text-right tabular-nums">
                              {bandText(row.band)}
                            </td>
                            <td className="py-1">{row.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <div>
                  <h4 className={HEADING}>What this means</h4>
                  <ul className="space-y-0.5 text-xs">
                    {hints.map((hint, index) => (
                      <li key={`${hint}-${index}`}>{hint}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>My sensors</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {sensors.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No sensors installed. Buy one from the Shop when a read needs to
                be tighter.
              </p>
            ) : (
              <div className="max-h-64 overflow-auto">
                <table className="w-full text-xs">
                  <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                    Installed devices
                  </caption>
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Field
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Kind
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Status
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Last read
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Lifetime
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sensors.map((row) => (
                      <tr
                        key={`${row.kind}:${row.id}`}
                        className="border-t border-border/50"
                      >
                        <td className="py-1">{row.fieldId ?? 'farm-wide'}</td>
                        <td className="py-1">
                          <Badge variant="outline">{row.kind}</Badge>
                          <span className="ml-1 font-mono text-[10px] text-muted-foreground">
                            {row.id}
                          </span>
                        </td>
                        <td className="py-1">{row.status ?? 'not reported'}</td>
                        <td className="py-1 tabular-nums">
                          {row.lastRead ?? 'not published'}
                        </td>
                        <td className="py-1 text-right tabular-nums">
                          {row.lifetimeDays === undefined
                            ? 'not published'
                            : `${row.lifetimeDays} days`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {hasResidual ? (
              <p className="text-xs text-muted-foreground">
                Sensor residual in NAV: {money(residualCents)} · a device is
                worth at most what you paid.
              </p>
            ) : null}
            <div>
              <h3 className={HEADING}>Coverage matrix</h3>
              {coverage.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No fields to map sensor coverage against.
                </p>
              ) : (
                <table className="w-full text-xs">
                  <caption className="sr-only">
                    Sensor kinds covering each field
                  </caption>
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Field
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Covered by
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {coverage.map((row) => (
                      <tr
                        key={row.fieldId}
                        className="border-t border-border/50"
                      >
                        <th scope="row" className="py-1 text-left font-normal">
                          {row.fieldId}
                        </th>
                        <td className="py-1">
                          {row.kinds.length === 0
                            ? 'no sensor'
                            : row.kinds.join(', ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div>
              <h3 className={HEADING}>Subscriptions</h3>
              {subscriptions.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No subscriptions on record.
                </p>
              ) : (
                <>
                  {expiring.length === 0 ? null : (
                    <div
                      role="status"
                      className="mb-1 rounded border border-warning/40 bg-warning/10 px-2 py-1 text-xs"
                    >
                      {expiring
                        .map((row) => {
                          const left = row.daysLeft;
                          const expiry =
                            row.expiresDay === undefined
                              ? ''
                              : ` on day ${row.expiresDay}`;
                          if (left === undefined) return '';
                          return left < 0
                            ? `${row.id} expired${expiry}.`
                            : `${row.id} expires in ${left} days${expiry}.`;
                        })
                        .join(' ')}{' '}
                      Renew before covered reads lose the fee waiver and lag
                      reduction.
                      {typeof information['enablingTool'] === 'string'
                        ? ` Renew with ${information['enablingTool']}.`
                        : null}
                    </div>
                  )}
                  <ul className="flex flex-wrap gap-1.5">
                    {subscriptions.map((row) => (
                      <li
                        key={row.id}
                        className="rounded border px-2 py-1 text-xs"
                      >
                        <span className="font-mono">{row.id}</span>
                        <span className="ml-2 text-muted-foreground">
                          {row.term === undefined
                            ? 'term not published'
                            : `${row.term}-day term`}
                        </span>
                        <span className="ml-2 tabular-nums">
                          {row.expiresDay === undefined
                            ? 'expiry not published'
                            : `day ${row.expiresDay}`}
                          {row.daysLeft === undefined
                            ? ''
                            : ` · ${row.daysLeft} days left`}
                        </span>
                        <Badge variant="outline" className="ml-2">
                          {row.expiresDay === undefined
                            ? 'term unpublished'
                            : row.active
                              ? 'active'
                              : 'expired'}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            <div>
              <h3 className={HEADING}>Advice reads</h3>
              {adviceRows.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No active advice reads.
                </p>
              ) : (
                <ul className="space-y-1">
                  {adviceRows.map((row) => (
                    <li
                      key={row.id}
                      className="rounded border border-dashed p-1.5 text-xs"
                    >
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-mono">
                          {row.sourceId ?? 'unknown source'}
                        </span>
                        <Badge variant="outline">{row.topic ?? 'advice'}</Badge>
                        <span className="ml-auto text-[10px] uppercase text-muted-foreground">
                          estimate
                        </span>
                      </div>
                      <p>
                        {row.value === undefined
                          ? 'No value published'
                          : row.value}
                        {row.errorBand === undefined
                          ? null
                          : ` ± ${row.errorBand}`}
                      </p>
                      <p className="text-muted-foreground">
                        {row.expiresDay === undefined
                          ? 'Expiry not published'
                          : `Expires day ${row.expiresDay}`}
                      </p>
                      {row.conflictOfInterest ? (
                        <p className="text-warning">
                          Advisor may profit from this.
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Reports, forecasts & trials</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <h3 className={HEADING}>Report-day calendar</h3>
              {reportDays.size === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No report days published.
                </p>
              ) : (
                <>
                  <CalendarStrip
                    label="Report-day calendar"
                    days={Array.from({ length: 14 }, (_unused, index) => {
                      const day = currentDay + index;
                      return {
                        day,
                        label: `D${day}`,
                        ...(reportDays.has(day)
                          ? { marker: 'report', tone: 'info' as const }
                          : {}),
                      };
                    })}
                  />
                  <ul className="mt-1 space-y-0.5 text-xs">
                    {[...reportDays.entries()]
                      .sort(([left], [right]) => left - right)
                      .slice(0, 10)
                      .map(([day, label]) => (
                        <li key={day} className="flex flex-wrap gap-2">
                          <span className="tabular-nums">Day {day}</span>
                          <span className="text-muted-foreground">{label}</span>
                        </li>
                      ))}
                  </ul>
                </>
              )}
            </div>
            <div>
              <h3 className={HEADING}>Forecast-skill audit</h3>
              {skills.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No forecasts submitted yet.
                </p>
              ) : (
                <>
                  <table className="w-full text-xs">
                    <caption className="sr-only">
                      Forecast counts and mean error by topic
                    </caption>
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th scope="col" className="py-1 font-medium">
                          Topic
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Forecasts
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Resolved
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Mean error
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {skills.map((row) => (
                        <tr
                          key={row.topic}
                          className="border-t border-border/50"
                        >
                          <th
                            scope="row"
                            className="py-1 text-left font-normal"
                          >
                            {row.topic}
                          </th>
                          <td className="py-1 text-right tabular-nums">
                            {row.forecasts}
                          </td>
                          <td className="py-1 text-right tabular-nums">
                            {row.resolved}
                          </td>
                          <td className="py-1 text-right tabular-nums">
                            {row.error === undefined ? 'not scored' : row.error}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    A small sample is noisy; one good forecast does not prove
                    skill.
                  </p>
                </>
              )}
            </div>
            <div>
              <h3 className={HEADING}>Strip-trial results</h3>
              {trials.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No strip trials running.
                </p>
              ) : (
                <table className="w-full text-xs">
                  <caption className="sr-only">
                    Strip trials with published intervals and confidence
                  </caption>
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Subject
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Interval
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Confidence
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Replicates needed
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {trials.map((row) => (
                      <tr key={row.id} className="border-t border-border/50">
                        <th scope="row" className="py-1 text-left font-normal">
                          {row.subject}
                        </th>
                        <td className="py-1 text-right tabular-nums">
                          {row.intervalLow === undefined &&
                          row.intervalHigh === undefined
                            ? 'not published'
                            : `${row.intervalLow ?? 'open'}–${row.intervalHigh ?? 'open'}`}
                        </td>
                        <td className="py-1 text-right tabular-nums">
                          {row.confidence ?? 'not published'}
                        </td>
                        <td className="py-1 text-right tabular-nums">
                          {row.replicatesNeeded ?? 'not published'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-1.5">
          {quickActions.map((action) => (
            <Button
              key={action.id}
              size="sm"
              variant="outline"
              disabled={!action.available}
              title={action.reason ?? action.description}
              onClick={() =>
                onOpenAction(action.id, prefillFor(action, selected))
              }
            >
              {action.label}
            </Button>
          ))}
          {quickActions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No information actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
