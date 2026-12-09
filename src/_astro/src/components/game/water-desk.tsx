import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format.ts';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import { titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

const WATER_KIND =
  /water|right|well|pond|ditch|culvert|lane|fence|gate|pump|generator|solar|wind|digester|energy|tile|drainage/i;
const WATER_TOOL =
  /water|irrigat|drain|fence|pump|generator|solar|wind|energy|winteris|tile|conservation|infra/i;
const WATER_RECORD = /water|well|pond|ditch|right|irrigat/i;
const INFRA_RECORD =
  /fence|gate|lane|culvert|structure|tile|drainage|road|bridge|pond|ditch/i;
const ENERGY_RECORD = /energy|solar|wind|generator|digester|pump|power/i;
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

export function WaterDesk({ context, actions, onOpenAction: open }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();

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
        <Badge variant="secondary">Water: {count(WATER_RECORD)}</Badge>
        <Badge variant="secondary">Infrastructure: {count(INFRA_RECORD)}</Badge>
        <Badge variant="secondary">Energy: {count(ENERGY_RECORD)}</Badge>
        {hasIrrigation ? (
          <Badge variant="secondary">
            Irrigated / watered: {irrigatedCount} of {fieldRows.length}
          </Badge>
        ) : null}
      </div>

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
