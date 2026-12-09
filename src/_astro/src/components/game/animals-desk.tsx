import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format.ts';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

const ANIMAL_KIND =
  /herd|animal|housing|colony|apiary|hive|ration|health|episode|poultry|bee|livestock/i;
const ANIMAL_TOOL =
  /livestock|herd|animal|poultry|dairy|bee|apiary|feed|water|treat|breed|colostrum|veterinar|housing|graze|quarantine|diagnostic|sell/i;
const HERD_KIND = /herd|animal|livestock|poultry/i;
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';

interface Entry {
  readonly label: string;
  readonly value: string | number | boolean;
}

function pick(
  record: Record<string, unknown>,
  keys: readonly string[],
): string | number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

function num(
  record: Record<string, unknown>,
  keys: readonly string[],
  fallback = 0,
): number {
  const value = pick(record, keys);
  return typeof value === 'number' ? value : fallback;
}

function formatValue(key: string, value: string | number | boolean): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  if (/kg$/i.test(key)) return `${value} kg`;
  if (/pct$/i.test(key)) return `${value}%`;
  if (/l$/i.test(key)) return `${value} L`;
  return String(value);
}

function StatChip({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border px-3 py-1.5">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function FieldList({ entries }: { entries: readonly Entry[] }) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry) => (
        <div key={entry.label} className="contents">
          <dt className="text-muted-foreground">{titleCase(entry.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function animalHints(entries: readonly Entry[]): string[] {
  const hints: string[] = [];
  const note = (
    prefix: string,
    pattern: RegExp,
    render = (entry: Entry) => formatValue(entry.label, entry.value),
  ) => {
    const entry = entries.find((candidate) => pattern.test(candidate.label));
    if (entry !== undefined) hints.push(`${prefix}: ${render(entry)}`);
  };
  note('Species', /^species/i, (entry) => titleCase(String(entry.value)));
  note(
    'Head',
    /^(head|headCount|animals)$/i,
    (entry) => `${entry.value} animals`,
  );
  note('Feed reserve', /feed(?!.*cents)/i);
  note('Water reserve', /water(?!.*cents)/i);
  note('Health', /health/i);
  note('Withdrawal', /withdraw/i, (entry) =>
    typeof entry.value === 'number'
      ? `${entry.value} ticks remaining`
      : String(entry.value),
  );
  note('Housing', /housing|shelter/i);
  const production = entries
    .filter((entry) =>
      /product|milk|egg|wool|lactation|weight|yield|tanktemp|fat|protein/i.test(
        entry.label,
      ),
    )
    .slice(0, 4);
  if (production.length > 0) {
    hints.push(
      `Production: ${production.map((entry) => `${titleCase(entry.label)} ${formatValue(entry.label, entry.value)}`).join(' · ')}`,
    );
  }
  return hints;
}

function prefillFor(
  action: GameActionView,
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const key = [`${base}_id`, `${base}Id`, 'herd_id', 'herdId'].find(
    (candidate) => action.propertyKeys.includes(candidate),
  );
  return key === undefined ? {} : { [key]: record.id };
}

export function AnimalsDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();

  const herds = context.herds.map(asRecord);
  const totalHead = herds.reduce(
    (sum, herd) => sum + num(herd, ['head', 'headCount', 'animals']),
    0,
  );
  const species = new Set(
    herds
      .map((herd) => pick(herd, ['speciesId', 'species', 'kind', 'type']))
      .filter((entry) => entry !== undefined),
  );
  const capacity = context.housings
    .map(asRecord)
    .reduce((sum, row) => sum + num(row, ['capacityHead']), 0);
  const flagged = herds.filter(
    (herd) =>
      herd['injured'] === true ||
      herd['ill'] === true ||
      herd['sick'] === true ||
      num(herd, ['healthPct'], 100) < 60,
  ).length;

  const animalRecords = context.records.filter((record) =>
    ANIMAL_KIND.test(record.kind),
  );
  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of animalRecords) {
    const matches =
      needle === '' ||
      record.id.toLowerCase().includes(needle) ||
      record.kind.toLowerCase().includes(needle) ||
      (record.label ?? '').toLowerCase().includes(needle);
    if (matches)
      grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }

  const fields = Object.entries(selected?.fields ?? {}) as [
    string,
    string | number | boolean,
  ][];
  const liveMetrics: readonly RecordMetric[] =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const hints =
    selected === undefined || !HERD_KIND.test(selected.kind)
      ? []
      : animalHints([
          ...fields.map(([label, value]) => ({ label, value })),
          ...liveMetrics,
        ]);

  const quickActions = actions
    .filter((action) =>
      ANIMAL_TOOL.test(`${action.toolName} ${action.description}`),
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
        <StatChip label="Herds" value={herds.length} />
        <StatChip label="Total head" value={totalHead} />
        <StatChip label="Species" value={species.size} />
        <StatChip label="Housing capacity" value={capacity} />
        {herds.length === 0 ? null : (
          <StatChip label="Injury / illness" value={flagged} />
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Livestock records</CardTitle>
            <CardDescription>
              {animalRecords.length} herd, housing, and health entries.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Input
              aria-label="Search livestock records"
              placeholder="Search herds, housing, health…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No livestock records match.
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
                              className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${active ? 'bg-muted' : ''}`}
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
            <CardTitle>Animal details</CardTitle>
          </CardHeader>
          <CardContent>
            {selected === undefined ? (
              <p className="text-sm text-muted-foreground">
                Select a herd, housing, or health record on the left to see its
                details.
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
                <FieldList
                  entries={fields.map(([label, value]) => ({ label, value }))}
                />
                {liveMetrics.length === 0 ? null : (
                  <div>
                    <h4 className={HEADING}>Live status</h4>
                    <FieldList entries={liveMetrics} />
                  </div>
                )}
                {hints.length === 0 ? null : (
                  <div>
                    <h4 className={HEADING}>Animal notes</h4>
                    <ul className="space-y-0.5 text-xs">
                      {hints.map((hint, index) => (
                        <li key={`${hint}-${index}`}>{hint}</li>
                      ))}
                    </ul>
                  </div>
                )}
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
              No livestock actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
