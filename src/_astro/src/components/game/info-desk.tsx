import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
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
