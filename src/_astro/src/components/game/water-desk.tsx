import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format.ts';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import {
  capacityStatus,
  droughtBand,
  rightRenewal,
  sensorConfidence,
  type WaterSourceRow,
  waterSources,
  winterisation,
  winterisationChecklist,
  zoneFactors,
} from '@/game/water-plan';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { IrrigationPassWizard } from './irrigation-pass-wizard';

const WATER_KIND =
  /water|right|well|pond|ditch|culvert|lane|fence|gate|pump|generator|solar|wind|digester|energy|tile|drainage/i;
const WATER_TOOL =
  /water|irrigat|drain|fence|pump|generator|solar|wind|energy|winteris|tile|conservation|infra/i;
const WATER_RECORD = /water|well|pond|ditch|right|irrigat/i;
const INFRA_RECORD =
  /fence|gate|lane|culvert|structure|tile|drainage|road|bridge|pond|ditch/i;
const ENERGY_RECORD = /energy|solar|wind|generator|digester|pump|power/i;
const DRAINAGE_RECORD = /drain|tile|ditch|culvert|outlet/i;
const IRRIGATION_KEY = /irrigat|watered|water.?applied/i;
const LABEL =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

type Scalar = string | number | boolean;
type Labelled = { readonly label: string; readonly value: Scalar };

const HINT_GROUPS: readonly { label: string; pattern: RegExp }[] = [
  { label: 'Flow', pattern: /flow|gpm|cfs|rate|throughput|yield/i },
  { label: 'Capacity', pattern: /capacity|volume|acre.?feet|level|head/i },
  { label: 'Condition', pattern: /condition|health|inspect|repair|status/i },
  {
    label: 'Right / permit',
    pattern: /right|permit|licen[cs]e|allocation|priority|decree/i,
  },
  {
    label: 'Energy output',
    pattern: /output|kw|kwh|power|generat|solar|wind|volt/i,
  },
  { label: 'Fuel', pattern: /fuel|diesel|gas|propane|tank/i },
  {
    label: 'Winter status',
    pattern: /winter|frozen|freeze|frost|season|snow/i,
  },
  {
    label: 'Drainage',
    pattern: /drain|tile|runoff|outlet|culvert|water.?table/i,
  },
];

const DRAINAGE_KEYS =
  /tile|outlet|wet|waterway|pond|condition|blocked|control|blowout|inspect/i;

function numberValue(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function joinParts(parts: readonly (string | undefined)[]): string {
  return parts
    .filter((part): part is string => part !== undefined && part.length > 0)
    .join(' · ');
}

function sumPresent(
  values: readonly (number | undefined)[],
): number | undefined {
  let total = 0;
  let found = false;
  for (const value of values) {
    if (value === undefined) continue;
    total += value;
    found = true;
  }
  return found ? total : undefined;
}

function daysLeftVariant(
  daysLeft: number | undefined,
): 'secondary' | 'destructive' | 'outline' {
  if (daysLeft === undefined) return 'outline';
  if (daysLeft < 0) return 'destructive';
  if (daysLeft <= 30) return 'destructive';
  if (daysLeft <= 90) return 'secondary';
  return 'outline';
}

function statusVariant(
  status: string | undefined,
): 'secondary' | 'destructive' | 'outline' {
  if (status === undefined) return 'outline';
  if (/fail|down|clog|burst|off|expired|blocked/i.test(status)) {
    return 'destructive';
  }
  if (/ok|active|good|open|service|winterised/i.test(status))
    return 'secondary';
  return 'outline';
}

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number') {
    const rounded = Math.round(value * 100) / 100;
    return /pct|percent/i.test(key) ? `${rounded}%` : String(rounded);
  }
  return value;
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [
    `${base}_id`,
    `${base}Id`,
    'water_right_id',
    'structure_id',
    'machine_id',
  ];
  const key = candidates.find((entry) => action.propertyKeys.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function hintsFor(
  record: EntityRecordView | undefined,
  live: readonly RecordMetric[],
): Labelled[] {
  if (record === undefined) return [];
  const entries = new Map<string, Scalar>(Object.entries(record.fields ?? {}));
  for (const metric of live) {
    if (!entries.has(metric.label)) entries.set(metric.label, metric.value);
  }
  const hints: Labelled[] = [];
  for (const group of HINT_GROUPS) {
    const matches = [...entries.entries()]
      .filter(([key]) => group.pattern.test(key))
      .slice(0, 2);
    for (const [key, value] of matches) {
      const label =
        matches.length > 1 ? `${group.label} · ${titleCase(key)}` : group.label;
      hints.push({ label, value });
    }
  }
  return hints;
}

function FieldList({ entries }: { entries: readonly Labelled[] }) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry, index) => (
        <div key={`${entry.label}-${index}`} className="contents">
          <dt className={MUTED}>{titleCase(entry.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface RightLine {
  readonly id: string;
  readonly acres?: number;
  readonly expiryYear?: number;
  readonly limitMl?: number;
  readonly usedMl?: number;
  readonly remainingMl?: number;
}

function waterRightLines(records: readonly EntityRecordView[]): RightLine[] {
  const lines = new Map<string, RightLine>();
  for (const record of records) {
    const fields = asRecord(record.fields);
    const limitMl =
      numberValue(fields['annualLimitMl']) ??
      numberValue(fields['allocationMl']);
    const usedMl = numberValue(fields['usedMl']);
    const acres = numberValue(fields['acres']);
    const expiryYear =
      numberValue(fields['expiresYearIndex']) ??
      numberValue(fields['expiryYear']);
    const looksLikeRight =
      /right|permit|water|well/i.test(`${record.kind} ${record.id}`) ||
      limitMl !== undefined;
    if (
      !looksLikeRight ||
      (limitMl === undefined &&
        usedMl === undefined &&
        acres === undefined &&
        expiryYear === undefined)
    ) {
      continue;
    }
    const next: RightLine = {
      id: record.id,
      ...(acres === undefined ? {} : { acres }),
      ...(expiryYear === undefined ? {} : { expiryYear }),
      ...(limitMl === undefined ? {} : { limitMl }),
      ...(usedMl === undefined ? {} : { usedMl }),
      ...(limitMl === undefined
        ? {}
        : {
            remainingMl:
              Math.round(Math.max(0, limitMl - (usedMl ?? 0)) * 100) / 100,
          }),
    };
    const existing = lines.get(record.id);
    lines.set(
      record.id,
      existing === undefined ? next : { ...next, ...existing },
    );
  }
  return [...lines.values()];
}

function todayEnergy(
  records: readonly EntityRecordView[],
  day: number,
  yearIndex: number,
): { passes: number; kwh?: number; cents?: number } {
  let kwh = 0;
  let cents = 0;
  let passes = 0;
  let hasKwh = false;
  let hasCents = false;
  for (const record of records) {
    if (!/irrigat/i.test(`${record.kind} ${record.id}`)) continue;
    const fields = asRecord(record.fields);
    if (numberValue(fields['day']) !== day) continue;
    const eventYear = numberValue(fields['yearIndex']);
    if (eventYear !== undefined && eventYear !== yearIndex) continue;
    passes += 1;
    const energy = numberValue(fields['energyKwh']);
    if (energy !== undefined) {
      kwh += energy;
      hasKwh = true;
    }
    const cost = numberValue(fields['costCents']);
    if (cost !== undefined) {
      cents += cost;
      hasCents = true;
    }
  }
  return {
    passes,
    ...(hasKwh ? { kwh: Math.round(kwh * 100) / 100 } : {}),
    ...(hasCents ? { cents: Math.round(cents) } : {}),
  };
}

function sourceFacts(row: WaterSourceRow): Labelled[] {
  const entries: (Labelled | undefined)[] = [
    row.lpm === undefined ? undefined : { label: 'Flow (LPM)', value: row.lpm },
    row.annualMl === undefined
      ? undefined
      : { label: 'Annual limit (ML)', value: row.annualMl },
    row.centsPerKwh === undefined
      ? undefined
      : { label: 'Tariff (cents/kWh)', value: row.centsPerKwh },
    row.acres === undefined ? undefined : { label: 'Acres', value: row.acres },
    row.expiryYear === undefined
      ? undefined
      : { label: 'Expires year', value: row.expiryYear },
  ];
  return entries.filter((entry): entry is Labelled => entry !== undefined);
}

function drainageFacts(record: EntityRecordView): Labelled[] {
  return Object.entries(record.fields ?? {})
    .filter(([key]) => DRAINAGE_KEYS.test(key))
    .map(([label, value]) => ({ label, value }));
}

function sortedValues(
  rows: readonly WaterSourceRow[],
  key: 'centsPerKwh' | 'reliabilityPct',
): number[] {
  return rows
    .flatMap((row) => {
      const value = row[key];
      return value === undefined ? [] : [value];
    })
    .sort((left, right) => left - right);
}

export function WaterDesk({ context, actions, onOpenAction: open }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const [guided, setGuided] = useState(false);

  const waterRecords = context.records.filter((r) => WATER_KIND.test(r.kind));
  const count = (pattern: RegExp) =>
    waterRecords.filter((record) => pattern.test(record.kind)).length;
  const fieldRows = context.fields.map(asRecord);
  const isIrrigated = (value: unknown): boolean => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value > 0;
    if (typeof value !== 'string') return false;
    const numeric = Number(value);
    if (value.trim() !== '' && Number.isFinite(numeric)) return numeric > 0;
    return value.length > 0 && !/none|off|inactive|false/i.test(value);
  };
  const hasIrrigation = fieldRows.some((row) =>
    Object.keys(row).some((key) => IRRIGATION_KEY.test(key)),
  );
  const irrigatedCount = fieldRows.filter((row) =>
    Object.entries(row).some(
      ([key, value]) => IRRIGATION_KEY.test(key) && isIrrigated(value),
    ),
  ).length;

  const sourceRows = waterSources(context.records);
  const season = capacityStatus(context.records);
  const fieldBudgets = context.fields.map((raw) =>
    asRecord(asRecord(raw)['waterBudget']),
  );
  const wellLpm = sumPresent(
    fieldBudgets.map((budget) => numberValue(budget['wellCapacityLpm'])),
  );
  const todayMl =
    wellLpm === undefined ? undefined : (wellLpm * 1440) / 1_000_000;
  const dailyAllowanceMl =
    season.limitMl === undefined ? undefined : season.limitMl / 365;
  const energy = todayEnergy(
    context.records,
    context.session.day,
    context.session.yearIndex,
  );
  const drought = droughtBand(context.fields);
  const winter = winterisation(context.records);
  const infrastructure = asRecord(context.desks?.infrastructure);
  const winterView = asRecord(infrastructure['winterisation']);
  const deadlineDay = numberValue(winterView['deadlineDay']);
  const dueCount = numberValue(winterView['dueCount']);
  const forecastMinC = numberValue(winterView['forecastMinC']);
  const burstCostCents = numberValue(winterView['burstCostEstimateCents']);
  const freezeRisk = winterView['freezeRiskTonight'] === true;
  const tonightMinC =
    context.weather.days.find((entry) => entry.offset === 0)?.tMinC ??
    context.weather.days[0]?.tMinC;
  const rights = waterRightLines(context.records);
  const renewals = rightRenewal(context.records);
  const winterChecklist = winterisationChecklist(context.fields);
  const checklistDone = winterChecklist.rows.filter((row) => row.done).length;
  const zoneRows = zoneFactors(context.fields);
  const sensorRows = sensorConfidence(context.records);
  const infrastructureAssets = Array.isArray(infrastructure['assets'])
    ? infrastructure['assets'].map(asRecord)
    : [];
  const drainageAssets = infrastructureAssets.filter((asset) =>
    /ditch|culvert|drain|tile|outlet|entrance|lane/i.test(
      String(asset['kind'] ?? ''),
    ),
  );
  const drainageRecords = context.records.filter((record) =>
    DRAINAGE_RECORD.test(`${record.kind} ${record.id} ${record.label ?? ''}`),
  );
  const pivotFields = context.fields.flatMap((raw) => {
    const record = asRecord(raw);
    const pct = numberValue(record['pivotUniformityPct']);
    const id =
      typeof record['id'] === 'string'
        ? record['id']
        : typeof record['fieldId'] === 'string'
          ? record['fieldId']
          : undefined;
    return pct === undefined || id === undefined ? [] : [{ id, pct }];
  });
  const pivotMachines = sourceRows.filter((row) => row.kind === 'pivot');
  const burstAction = actions.find(
    (action) =>
      /burst|repair/i.test(`${action.toolName} ${action.label}`) &&
      action.available,
  );
  const tariffs = sortedValues(sourceRows, 'centsPerKwh');
  const reliabilities = sortedValues(sourceRows, 'reliabilityPct');
  const lowestTariff = tariffs[0];
  const bestReliability = reliabilities[reliabilities.length - 1];
  const hasCapacity =
    season.usedMl !== undefined ||
    season.limitMl !== undefined ||
    todayMl !== undefined ||
    energy.passes > 0;

  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of waterRecords) {
    const hay =
      `${record.kind} ${record.id} ${record.label ?? ''}`.toLowerCase();
    if (needle !== '' && !hay.includes(needle)) continue;
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const isActive = (record: EntityRecordView): boolean =>
    selected?.kind === record.kind && selected.id === record.id;

  const recordFields = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const liveMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const hints = hintsFor(selected, liveMetrics);
  const quickActions = actions
    .filter((action) =>
      WATER_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">Water desk</h2>
        <Button
          size="sm"
          variant={guided ? 'default' : 'outline'}
          aria-pressed={guided}
          onClick={() => setGuided((value) => !value)}
        >
          Guided irrigation
        </Button>
        <Badge variant="secondary">Water: {count(WATER_RECORD)}</Badge>
        <Badge variant="secondary">Infrastructure: {count(INFRA_RECORD)}</Badge>
        <Badge variant="secondary">Energy: {count(ENERGY_RECORD)}</Badge>
        <Badge variant="secondary">Sources: {sourceRows.length}</Badge>
        <Badge variant="secondary">Rights: {rights.length}</Badge>
        <Badge variant="secondary">Drainage: {drainageRecords.length}</Badge>
        {hasIrrigation ? (
          <Badge variant="secondary">
            Irrigated / watered: {irrigatedCount} of {fieldRows.length}
          </Badge>
        ) : null}
      </div>

      {guided ? (
        <IrrigationPassWizard
          context={context}
          actions={actions}
          onOpenAction={open}
          onClose={() => setGuided(false)}
        />
      ) : null}

      {winter.burst ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
        >
          <p className="mr-auto">{winter.warning ?? 'Burst pipe flagged.'}</p>
          {burstAction === undefined ? null : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => open(burstAction.id)}
            >
              {burstAction.label}
            </Button>
          )}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Capacity</CardTitle>
            {season.usedPct === undefined ? null : (
              <MetricGauge
                label="Season water used"
                value={season.usedPct}
                tone={
                  season.usedPct >= 90
                    ? 'danger'
                    : season.usedPct >= 75
                      ? 'warning'
                      : 'default'
                }
              />
            )}
            {season.usedMl === undefined &&
            season.limitMl === undefined &&
            season.leftMl === undefined ? null : (
              <p className={`text-xs ${MUTED}`}>
                {joinParts([
                  season.limitMl === undefined
                    ? undefined
                    : `Limit ${season.limitMl} ML`,
                  season.usedMl === undefined
                    ? undefined
                    : `Used ${season.usedMl} ML`,
                  season.leftMl === undefined
                    ? undefined
                    : `Left ${season.leftMl} ML`,
                ])}
              </p>
            )}
            {todayMl === undefined ? null : (
              <MetricGauge
                label="Today's well capacity"
                value={Math.round(todayMl * 100) / 100}
                max={
                  dailyAllowanceMl === undefined
                    ? Math.max(1, Math.round(todayMl * 100) / 100)
                    : Math.max(1, Math.round(dailyAllowanceMl * 100) / 100)
                }
                unit=" ML"
              />
            )}
            {wellLpm === undefined ? null : (
              <p className={`text-xs ${MUTED}`}>
                {wellLpm.toLocaleString()} LPM · {(todayMl ?? 0).toFixed(2)}{' '}
                ML/day
                {dailyAllowanceMl === undefined
                  ? ''
                  : ` · daily share of season limit ${dailyAllowanceMl.toFixed(2)} ML`}
              </p>
            )}
            <p className={`text-xs ${MUTED}`}>
              {energy.passes === 0
                ? 'No irrigation logged today.'
                : `Today: ${energy.passes} pass${energy.passes === 1 ? '' : 'es'}${
                    energy.kwh === undefined ? '' : ` · ${energy.kwh} kWh`
                  }${energy.cents === undefined ? '' : ` · ${money(energy.cents)}`}`}
            </p>
            {drought.pctOfNormal === undefined ? null : (
              <MetricGauge
                label={`Drought · ${drought.source ?? 'reported'}`}
                value={drought.pctOfNormal}
                tone={
                  drought.tone === 'muted' || drought.tone === 'success'
                    ? 'success'
                    : drought.tone
                }
              />
            )}
            {hasCapacity ? null : (
              <p className={`text-sm ${MUTED}`}>
                No capacity figures reported.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Sources</CardTitle>
            {sourceRows.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                No well, river or pivot sources reported.
              </p>
            ) : (
              <ul className="space-y-2">
                {sourceRows.map((row) => (
                  <li
                    key={row.id}
                    className="space-y-1 rounded border p-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{titleCase(row.kind)}</Badge>
                      <span className="font-mono">{row.id}</span>
                      <Badge
                        variant={statusVariant(row.status)}
                        className="ml-auto"
                      >
                        {row.status ?? 'status unknown'}
                      </Badge>
                    </div>
                    <FieldList entries={sourceFacts(row)} />
                    {row.reliabilityPct === undefined ? null : (
                      <MetricGauge
                        label="Reliability"
                        value={row.reliabilityPct}
                        tone={
                          row.reliabilityPct < 50
                            ? 'danger'
                            : row.reliabilityPct < 75
                              ? 'warning'
                              : 'success'
                        }
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Source comparison</CardTitle>
            {sourceRows.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                Nothing to compare yet.
              </p>
            ) : (
              <div className="overflow-auto">
                <table className="w-full text-xs tabular-nums">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Source
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Flow
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Reliability
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Tariff
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Limit
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sourceRows.map((row) => (
                      <tr key={row.id} className="border-b border-border/50">
                        <th scope="row" className="py-1 text-left font-normal">
                          <span className="font-mono">{row.id}</span>
                          <span className="ml-1 text-muted-foreground">
                            {row.kind}
                          </span>
                          {lowestTariff !== undefined &&
                          row.centsPerKwh === lowestTariff ? (
                            <Badge variant="secondary" className="ml-1">
                              Lowest tariff
                            </Badge>
                          ) : null}
                          {bestReliability !== undefined &&
                          row.reliabilityPct === bestReliability ? (
                            <Badge variant="outline" className="ml-1">
                              Most reliable
                            </Badge>
                          ) : null}
                        </th>
                        <td className="text-right">
                          {row.lpm === undefined ? '—' : `${row.lpm} LPM`}
                        </td>
                        <td className="text-right">
                          {row.reliabilityPct === undefined
                            ? '—'
                            : `${row.reliabilityPct}%`}
                        </td>
                        <td className="text-right">
                          {row.centsPerKwh === undefined
                            ? '—'
                            : `${row.centsPerKwh}¢`}
                        </td>
                        <td className="text-right">
                          {row.annualMl === undefined
                            ? '—'
                            : `${row.annualMl} ML`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {lowestTariff === undefined ? (
                  <p className={`mt-1 text-[11px] ${MUTED}`}>
                    No tariff reported, so no cheapest source is claimed.
                  </p>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Water rights</CardTitle>
            {rights.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                No water-right records reported.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {rights.map((line) => (
                  <li key={line.id} className="rounded border p-2">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-mono">{line.id}</span>
                      <span className="ml-auto tabular-nums">
                        {line.remainingMl === undefined
                          ? 'remaining unknown'
                          : `${line.remainingMl} ML left`}
                      </span>
                    </div>
                    <p className={`text-[11px] ${MUTED}`}>
                      {joinParts([
                        line.acres === undefined
                          ? undefined
                          : `${line.acres} ac`,
                        line.expiryYear === undefined
                          ? undefined
                          : `expires year ${line.expiryYear}`,
                        line.limitMl === undefined
                          ? undefined
                          : `limit ${line.limitMl} ML`,
                        line.usedMl === undefined
                          ? undefined
                          : `used ${line.usedMl} ML`,
                      ])}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {renewals.length === 0 ? (
              <p className={`text-xs ${MUTED}`}>
                No renewal details reported for any right.
              </p>
            ) : (
              <div className="overflow-auto border-t pt-2">
                <table className="w-full text-xs tabular-nums">
                  <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                    Renewals · reported values only
                  </caption>
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Right
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Acres
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Expires
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Days left
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Remaining
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Renewal fee
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {renewals.map((row) => (
                      <tr key={row.id} className="border-b border-border/50">
                        <th scope="row" className="py-1 text-left font-normal">
                          <span className="font-mono">
                            {row.rightId ?? row.id}
                          </span>
                          {row.rightId === undefined ? null : (
                            <span className="ml-1 text-muted-foreground">
                              {row.id}
                            </span>
                          )}
                        </th>
                        <td className="text-right">
                          {row.acres === undefined ? '—' : row.acres}
                        </td>
                        <td className="text-right">
                          {row.expiresYear === undefined &&
                          row.expiresDay === undefined
                            ? '—'
                            : joinParts([
                                row.expiresYear === undefined
                                  ? undefined
                                  : `yr ${row.expiresYear}`,
                                row.expiresDay === undefined
                                  ? undefined
                                  : `day ${row.expiresDay}`,
                              ])}
                        </td>
                        <td className="py-1 text-right">
                          {row.daysLeft === undefined ? (
                            '—'
                          ) : (
                            <Badge variant={daysLeftVariant(row.daysLeft)}>
                              {row.daysLeft < 0
                                ? `${Math.abs(row.daysLeft)} days overdue`
                                : `${row.daysLeft} days`}
                            </Badge>
                          )}
                        </td>
                        <td className="text-right">
                          {row.remainingMl === undefined
                            ? '—'
                            : `${row.remainingMl} ML`}
                        </td>
                        <td className="text-right">
                          {row.renewalFeeCents === undefined
                            ? '—'
                            : money(row.renewalFeeCents)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {renewals.every((row) => row.daysLeft === undefined) ? (
                  <p className={`mt-1 text-[11px] ${MUTED}`}>
                    No expiry countdown reported.
                  </p>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Pivot panel</CardTitle>
            {pivotFields.length === 0 && pivotMachines.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                No pivot reported.
              </p>
            ) : (
              <>
                {pivotFields.map((entry) => (
                  <div
                    key={entry.id}
                    className="space-y-1 rounded border p-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono">{entry.id}</span>
                      <Badge variant="outline" className="ml-auto">
                        {entry.pct < 70
                          ? 'clog risk'
                          : entry.pct < 85
                            ? 'uneven'
                            : 'good'}
                      </Badge>
                    </div>
                    <MetricGauge
                      label="Uniformity"
                      value={entry.pct}
                      tone={
                        entry.pct < 70
                          ? 'danger'
                          : entry.pct < 85
                            ? 'warning'
                            : 'success'
                      }
                    />
                  </div>
                ))}
                {pivotMachines.map((row) => (
                  <div
                    key={row.id}
                    className="flex flex-wrap items-center gap-2 rounded border p-2 text-xs"
                  >
                    <span className="font-mono">{row.id}</span>
                    {row.lpm === undefined ? null : (
                      <span className={MUTED}>{row.lpm} LPM</span>
                    )}
                    <Badge
                      variant={statusVariant(row.status)}
                      className="ml-auto"
                    >
                      {row.status ?? 'status unknown'}
                    </Badge>
                  </div>
                ))}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Frost watch &amp; winterisation</CardTitle>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {tonightMinC === undefined ? null : (
                <span>Tonight {tonightMinC} °C</span>
              )}
              {freezeRisk || (tonightMinC !== undefined && tonightMinC <= 0) ? (
                <Badge variant="destructive">freeze risk</Badge>
              ) : null}
              {forecastMinC === undefined ? null : (
                <span className={MUTED}>forecast {forecastMinC} °C</span>
              )}
              {deadlineDay === undefined ? null : (
                <span className="ml-auto tabular-nums">
                  Winterise by day {deadlineDay}
                </span>
              )}
            </div>
            {dueCount === undefined ? null : (
              <p className={`text-xs ${MUTED}`}>
                {dueCount === 0
                  ? 'No system overdue.'
                  : `${dueCount} system${dueCount === 1 ? '' : 's'} not winterised.`}
              </p>
            )}
            {winter.rows.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No frost or winterisation rows reported.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {winter.rows.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-baseline gap-2 rounded border px-2 py-1"
                  >
                    <span className="font-mono">{row.id}</span>
                    {row.status === undefined ? null : (
                      <Badge variant={statusVariant(row.status)}>
                        {row.status}
                      </Badge>
                    )}
                    <span className="ml-auto tabular-nums text-muted-foreground">
                      {joinParts([
                        row.dueDay === undefined
                          ? undefined
                          : `due day ${row.dueDay}`,
                        row.daysLeft === undefined
                          ? undefined
                          : `${row.daysLeft} days left`,
                      ])}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {burstCostCents === undefined ? null : (
              <p className={`text-[11px] ${MUTED}`}>
                Burst repair estimate {money(burstCostCents)}
              </p>
            )}
            <div className="space-y-1 border-t pt-2">
              <div className="flex flex-wrap items-baseline gap-2 text-xs">
                <h4 className={LABEL}>Winterisation checklist</h4>
                {winterChecklist.rows.length === 0 ? null : (
                  <span className={`ml-auto ${MUTED}`}>
                    {checklistDone} of {winterChecklist.rows.length} done
                  </span>
                )}
              </div>
              {winterChecklist.rows.length === 0 ? (
                <p className={`text-xs ${MUTED}`}>
                  No winterisation checklist reported.
                </p>
              ) : (
                <>
                  <MetricGauge
                    label="Winterisation done"
                    value={checklistDone}
                    max={winterChecklist.rows.length}
                    unit={`/${winterChecklist.rows.length}`}
                    tone={
                      checklistDone === winterChecklist.rows.length
                        ? 'success'
                        : 'warning'
                    }
                  />
                  <ul className="space-y-0.5 text-xs">
                    {winterChecklist.rows.map((row, index) => (
                      <li
                        key={`${row.id}-${row.item}-${index}`}
                        className="flex flex-wrap items-baseline gap-2 rounded border px-2 py-1"
                      >
                        <span className="font-mono">{row.id}</span>
                        <span>{titleCase(row.item)}</span>
                        <Badge
                          variant={row.done ? 'secondary' : 'outline'}
                          className="ml-auto"
                        >
                          {row.done ? 'done' : 'not done'}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {winterChecklist.repairWindow === undefined ? null : (
                <p className={`text-[11px] ${MUTED}`}>
                  {joinParts([
                    winterChecklist.repairWindow.daysLeft === undefined
                      ? undefined
                      : `Repair window ${winterChecklist.repairWindow.daysLeft} days left`,
                    winterChecklist.repairWindow.burstCostCents === undefined
                      ? undefined
                      : `repair ${money(winterChecklist.repairWindow.burstCostCents)}`,
                  ])}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Zone factors</CardTitle>
            {zoneRows.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                No zone factors reported.
              </p>
            ) : (
              <div className="overflow-auto">
                <table className="w-full text-xs tabular-nums">
                  <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                    Per field · only reported values
                  </caption>
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Field
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Kc
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Stress
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Soil water
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Stage weight
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {zoneRows.map((row) => (
                      <tr
                        key={row.fieldId}
                        className="border-b border-border/50"
                      >
                        <th scope="row" className="py-1 text-left font-normal">
                          <span className="font-mono">{row.fieldId}</span>
                        </th>
                        <td className="text-right">
                          {row.kc === undefined ? '—' : row.kc}
                        </td>
                        <td className="text-right">
                          {row.stressPct === undefined
                            ? '—'
                            : `${row.stressPct}%`}
                        </td>
                        <td className="text-right">
                          {row.soilWaterMm === undefined
                            ? '—'
                            : `${row.soilWaterMm} mm`}
                        </td>
                        <td className="text-right">
                          {row.stageWeightMm === undefined
                            ? '—'
                            : `${row.stageWeightMm} mm`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Sensor confidence</CardTitle>
            {sensorRows.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                No sensor confidence reported.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {sensorRows.map((row) => (
                  <li
                    key={row.sensorId}
                    className="space-y-1 rounded border p-2"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono">{row.sensorId}</span>
                      {row.status === undefined ? null : (
                        <Badge
                          variant={statusVariant(row.status)}
                          className="ml-auto"
                        >
                          {row.status}
                        </Badge>
                      )}
                    </div>
                    {row.confidencePct === undefined ? null : (
                      <MetricGauge
                        label="Confidence"
                        value={row.confidencePct}
                        tone={
                          row.confidencePct < 50
                            ? 'danger'
                            : row.confidencePct < 75
                              ? 'warning'
                              : 'success'
                        }
                      />
                    )}
                    {row.confidencePct === undefined ? (
                      <p className={`text-[11px] ${MUTED}`}>
                        Confidence not reported.
                      </p>
                    ) : null}
                    {row.lastReadDay === undefined ? null : (
                      <p className={`text-[11px] ${MUTED}`}>
                        Last read day {row.lastReadDay}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <p className={`text-[11px] ${MUTED}`}>
              Sensor advice is an estimate, not truth; walk the field before a
              large pass.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Drainage</CardTitle>
          {drainageRecords.length === 0 && drainageAssets.length === 0 ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              No drainage records reported.
            </p>
          ) : (
            <>
              {drainageRecords.map((record) => (
                <div
                  key={`${record.kind}:${record.id}`}
                  className="space-y-1 rounded border p-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{titleCase(record.kind)}</Badge>
                    <span className="font-mono">{record.id}</span>
                    {asRecord(record.fields)['outletBlocked'] === true ? (
                      <Badge variant="destructive" className="ml-auto">
                        outlet blocked
                      </Badge>
                    ) : null}
                  </div>
                  <FieldList entries={drainageFacts(record)} />
                </div>
              ))}
              {drainageAssets.map((asset) => {
                const id =
                  typeof asset['id'] === 'string' ? asset['id'] : 'asset';
                const kind =
                  typeof asset['kind'] === 'string' ? asset['kind'] : 'asset';
                const condition = numberValue(asset['conditionPct']);
                const failed = asset['failed'] === true;
                const dueDay = numberValue(asset['dueDay']);
                return (
                  <div
                    key={id}
                    className="space-y-1 rounded border p-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{titleCase(kind)}</Badge>
                      <span className="font-mono">{id}</span>
                      {failed ? (
                        <Badge variant="destructive" className="ml-auto">
                          failed
                        </Badge>
                      ) : dueDay === undefined ? null : (
                        <span className={`ml-auto ${MUTED}`}>
                          due day {dueDay}
                        </span>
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
                  </div>
                );
              })}
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Water &amp; infrastructure records</CardTitle>
            <Input
              aria-label="Search water and infrastructure records"
              placeholder="Search water rights, wells, fences, pumps…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${MUTED}`}>
                No water or infrastructure records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <section key={kind} aria-label={titleCase(kind)}>
                    <h3 className={LABEL}>
                      {titleCase(kind)} ({entries.length})
                    </h3>
                    <ul className="space-y-0.5">
                      {entries.map((record) => (
                        <li key={`${record.kind}:${record.id}`}>
                          <button
                            type="button"
                            aria-pressed={isActive(record)}
                            onClick={() => setSelected(record)}
                            className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                          >
                            <span className="font-mono">{record.id}</span>
                            {record.label === undefined ? null : (
                              <span className={MUTED}>{record.label}</span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Record details</CardTitle>
            {selected === undefined ? (
              <p className={MUTED}>Select a record on the left.</p>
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
                    onClick={() =>
                      void navigator.clipboard?.writeText(selected.id)
                    }
                  >
                    Copy id
                  </Button>
                </div>
                {selected.detail === undefined ? null : (
                  <p className={`text-xs ${MUTED}`}>{selected.detail}</p>
                )}
                <FieldList entries={recordFields} />
                <div>
                  <h4 className={LABEL}>Live status</h4>
                  {liveMetrics.length === 0 ? (
                    <p className={MUTED}>No live values for this record.</p>
                  ) : (
                    <FieldList entries={liveMetrics} />
                  )}
                </div>
                {hints.length === 0 ? null : (
                  <div>
                    <h4 className={LABEL}>Water &amp; infrastructure hints</h4>
                    <FieldList entries={hints} />
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-wrap gap-1.5">
          <CardTitle className="w-full">Quick actions</CardTitle>
          {quickActions.map((action) => (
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
          {quickActions.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No water or infrastructure actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
