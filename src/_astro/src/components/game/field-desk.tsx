import { useState } from 'react';
import type { EntityRecordView, TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format.ts';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

const FIELD_KIND = /field|paddock|zone|stand|perennial|soil|parcel/i;
const FIELD_TOOL =
  /field|crop|plant|harvest|spray|fertil|scout|irrigat|soil|till|lime|amend|pasture|zone|perennial/i;

type Scalar = string | number | boolean;
type HintTone = 'danger' | 'warning' | 'info';
type LabelledValue = {
  readonly label: string;
  readonly value: Scalar;
  readonly tone?: HintTone;
};

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number') {
    if (/cents$/i.test(key)) return money(value);
    const rounded = Math.round(value * 100) / 100;
    return /pct$/i.test(key) ? `${rounded}%` : String(rounded);
  }
  return value;
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [`${base}_id`, `${base}Id`, 'field_id', 'fieldId'];
  const key = action.propertyKeys.find((entry) => candidates.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function StatChip({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded border px-3 py-1.5">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function FieldList({ entries }: { entries: readonly LabelledValue[] }) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry, index) => (
        <div key={`${entry.label}-${index}`} className="contents">
          <dt className="text-muted-foreground">{titleCase(entry.label)}</dt>
          <dd
            className={`text-right tabular-nums ${
              entry.tone === 'danger'
                ? 'text-destructive'
                : entry.tone === 'warning'
                  ? 'text-warning'
                  : ''
            }`}
          >
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const HINT_GROUPS: readonly { label: string; pattern: RegExp }[] = [
  { label: 'Crop', pattern: /(^|\.)crop(\.id|id|_id)?$/i },
  { label: 'Growth stage', pattern: /stage/i },
  {
    label: 'Soil moisture',
    pattern: /moisture|watermm|soilwater|saturation|wilting|fieldcapacity/i,
  },
  {
    label: 'Nutrients',
    pattern:
      /nitrate|ammonium|nitrogen|phosphorus|potassium|organicn|nutrient|(^|\.)ph$/i,
  },
  {
    label: 'Pest & weeds',
    pattern: /pest|weed|disease|insect|scout|pressure|seedbank/i,
  },
];

function scalarEntries(
  record: EntityRecordView,
  context: TurnContext,
  live: readonly RecordMetric[],
): Map<string, Scalar> {
  const entries = new Map<string, Scalar>();
  const add = (key: string, value: unknown, prefix = ''): void => {
    if (
      typeof value !== 'string' &&
      typeof value !== 'number' &&
      typeof value !== 'boolean'
    )
      return;
    const full = prefix === '' ? key : `${prefix}.${key}`;
    if (!entries.has(full)) entries.set(full, value);
  };
  for (const [key, value] of Object.entries(record.fields ?? {}))
    add(key, value);
  const fieldEntry = context.fields
    .map(asRecord)
    .find((entry) => Object.values(entry).some((value) => value === record.id));
  for (const [key, value] of Object.entries(fieldEntry ?? {})) {
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      for (const [childKey, childValue] of Object.entries(asRecord(value)))
        add(childKey, childValue, key);
    } else {
      add(key, value);
    }
  }
  for (const metric of live) add(metric.label, metric.value);
  return entries;
}

const MAX_HINTS = 10;

function entryValue(
  entries: Map<string, Scalar>,
  key: string,
): Scalar | undefined {
  const exact = entries.get(key);
  if (exact !== undefined) return exact;
  for (const [entryKey, value] of entries) {
    if (entryKey.endsWith(`.${key}`)) return value;
  }
  return undefined;
}

function numberValue(
  entries: Map<string, Scalar>,
  key: string,
): number | undefined {
  const value = entryValue(entries, key);
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function millimetres(value: number): string {
  return `${Math.round(value * 10) / 10} mm`;
}

/** Agronomy hints for a field record: what blocks work and how the season is going. */
export function agronomyHints(
  record: EntityRecordView | undefined,
  context: TurnContext,
  live: readonly RecordMetric[],
): LabelledValue[] {
  if (record === undefined || !FIELD_KIND.test(record.kind)) return [];
  const entries = scalarEntries(record, context, live);
  const hints: LabelledValue[] = [];
  const push = (hint: LabelledValue): void => {
    if (hints.length < MAX_HINTS) hints.push(hint);
  };

  if (entryValue(entries, 'trafficable') === false) {
    const reason = entryValue(entries, 'trafficabilityReason');
    push({
      label: 'Trafficability',
      value:
        typeof reason === 'string' && reason.trim().length > 0
          ? reason
          : 'blocked until dry',
      tone: 'danger',
    });
  }

  const rain24h = numberValue(entries, 'rainMmLast24h');
  if (rain24h !== undefined) {
    push({ label: 'Weather exposure · Rain 24h', value: millimetres(rain24h) });
  }
  const rain48h = numberValue(entries, 'rainMmLast48h');
  if (rain48h !== undefined) {
    push({ label: 'Weather exposure · Rain 48h', value: millimetres(rain48h) });
  }
  const ponded = numberValue(entries, 'pondedMm');
  if (ponded !== undefined) {
    push({ label: 'Weather exposure · Ponding', value: millimetres(ponded) });
  }

  const gddFraction = numberValue(entries, 'gddFraction');
  if (gddFraction !== undefined) {
    push({
      label: 'Growth · Season progress',
      value: `${Math.round(gddFraction * 100)}%`,
    });
  }
  const standGdd = numberValue(entries, 'standGddAccrued');
  const gddTarget = numberValue(entries, 'gddTarget');
  if (standGdd !== undefined) {
    push({
      label: 'Growth · GDD',
      value:
        gddTarget === undefined || gddTarget <= 0
          ? `${Math.round(standGdd)} GDD`
          : `${Math.round(standGdd)}/${Math.round(gddTarget)} GDD`,
    });
  }

  for (const group of HINT_GROUPS) {
    const matches = [...entries.entries()]
      .filter(([key]) => group.pattern.test(key))
      .slice(0, 2);
    for (const [key, value] of matches) {
      const label =
        matches.length > 1
          ? `${group.label} · ${titleCase(key.split('.').pop() ?? key)}`
          : group.label;
      push({ label, value });
    }
  }
  return hints;
}

export function FieldDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();

  const fieldRows = context.fields.map(asRecord);
  const acres = fieldRows.reduce(
    (sum, row) => sum + Number(row['acres'] ?? 0),
    0,
  );
  const cropIds = new Set<string>();
  for (const row of fieldRows) {
    const cropId = asRecord(row['crop'])['id'] ?? row['cropId'];
    if (typeof cropId === 'string') cropIds.add(cropId);
  }
  const planted = fieldRows.filter(
    (row) => typeof (asRecord(row['crop'])['id'] ?? row['cropId']) === 'string',
  ).length;
  const fallow = fieldRows.length - planted;

  const needle = query.trim().toLowerCase();
  const shown = context.records.filter(
    (record) =>
      FIELD_KIND.test(record.kind) &&
      (needle === '' ||
        record.id.toLowerCase().includes(needle) ||
        record.kind.toLowerCase().includes(needle) ||
        (record.label ?? '').toLowerCase().includes(needle)),
  );
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of shown)
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  const isActive = (record: EntityRecordView): boolean =>
    selected?.kind === record.kind && selected.id === record.id;

  const liveMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const recordFields = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const hints = agronomyHints(selected, context, liveMetrics);
  const quickActions = actions
    .filter((action) =>
      FIELD_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Field desk</h2>
          <p className="text-sm text-muted-foreground">
            Crops, paddocks, and soil across the farm.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatChip label="Fields" value={context.fields.length} />
          <StatChip label="Acres" value={Math.round(acres * 10) / 10} />
          <StatChip label="Planted / fallow" value={`${planted} / ${fallow}`} />
          <StatChip label="Crops" value={cropIds.size} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <h3 className="font-medium">Field records</h3>
            <Input
              aria-label="Search field records"
              placeholder="Search fields, paddocks, zones…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No field records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <section key={kind} aria-label={titleCase(kind)}>
                    <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      {titleCase(kind)} ({entries.length})
                    </h4>
                    <div className="space-y-0.5">
                      {entries.map((record) => (
                        <button
                          key={`${record.kind}:${record.id}`}
                          type="button"
                          aria-pressed={isActive(record)}
                          onClick={() => setSelected(record)}
                          className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${isActive(record) ? 'bg-muted' : ''}`}
                        >
                          <span className="font-mono">{record.id}</span>
                          {record.label === undefined ? null : (
                            <span className="text-muted-foreground">
                              {record.label}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <h3 className="font-medium">Record details</h3>
            {selected === undefined ? (
              <p className="text-sm text-muted-foreground">
                Select a field, paddock, or zone on the left to see its details
                and agronomy hints.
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
                    onClick={() =>
                      void navigator.clipboard?.writeText(selected.id)
                    }
                  >
                    Copy id
                  </Button>
                </div>
                {selected.detail === undefined ? null : (
                  <p className="text-xs text-muted-foreground">
                    {selected.detail}
                  </p>
                )}
                <FieldList entries={recordFields} />
                <div>
                  <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Live status
                  </h4>
                  {liveMetrics.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No live values reported for this record.
                    </p>
                  ) : (
                    <FieldList entries={liveMetrics} />
                  )}
                </div>
                {hints.length === 0 ? null : (
                  <div>
                    <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Agronomy
                    </h4>
                    <FieldList entries={hints} />
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-2">
          <h3 className="font-medium">Quick actions</h3>
          <div className="flex flex-wrap gap-1.5">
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
                No field actions are available right now.
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
