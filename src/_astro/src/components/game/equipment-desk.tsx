import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format.ts';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

const EQUIPMENT_KIND =
  /machine|implement|attachment|structure|bin|dryer|auction|trailer|equipment/i;
const EQUIPMENT_TOOL =
  /machine|equipment|implement|tractor|combine|planter|sprayer|trailer|storage|bin|dryer|repair|service|fuel|auction/i;
const HINT_KEY =
  /condition|engine.?hours|hours|repair|downtime|fuel|capacity|lease|ownership|owned|owner|rent/i;

function formatValue(key: string, value: string | number | boolean): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number' && key.toLowerCase().endsWith('cents')) {
    return money(value);
  }
  return String(value);
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [`${base}_id`, `${base}Id`, 'machine_id', 'machineId'];
  const key = candidates.find((entry) => action.propertyKeys.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function hintsFor(
  record: EntityRecordView,
  live: readonly RecordMetric[],
): RecordMetric[] {
  const entries: RecordMetric[] = [];
  const seen = new Set<string>();
  for (const [label, value] of Object.entries(record.fields ?? {})) {
    if (!HINT_KEY.test(label) || seen.has(label)) continue;
    seen.add(label);
    entries.push({ label, value });
  }
  for (const metric of live) {
    if (!HINT_KEY.test(metric.label) || seen.has(metric.label)) continue;
    seen.add(metric.label);
    entries.push(metric);
  }
  return entries;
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

function FieldList({
  entries,
}: {
  entries: readonly { label: string; value: string | number | boolean }[];
}) {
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

export function EquipmentDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();

  const machineRecords = context.machines.map(asRecord);
  const conditions = machineRecords.flatMap((machine) => {
    const value = machine['condition'];
    return typeof value === 'number' && Number.isFinite(value) ? [value] : [];
  });
  const totalCondition = conditions.reduce((sum, value) => sum + value, 0);
  const averageCondition =
    conditions.length === 0
      ? '—'
      : `${Math.round(totalCondition / conditions.length)}%`;
  const outOfService = machineRecords.filter(
    (machine) => machine['outOfService'] === true,
  ).length;
  const storageCount = context.records.filter((record) =>
    /bin|silo|storage|warehouse|dryer/i.test(record.kind),
  ).length;

  const equipmentRecords = context.records.filter((record) =>
    EQUIPMENT_KIND.test(record.kind),
  );
  const needle = query.trim().toLowerCase();
  const shown = equipmentRecords
    .filter(
      (record) =>
        needle === '' ||
        record.id.toLowerCase().includes(needle) ||
        record.kind.toLowerCase().includes(needle) ||
        (record.label ?? '').toLowerCase().includes(needle),
    )
    .slice(0, 300);
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of shown) {
    const list = grouped.get(record.kind) ?? [];
    list.push(record);
    grouped.set(record.kind, list);
  }
  const groups = [...grouped.entries()].sort(([left], [right]) =>
    left.localeCompare(right),
  );
  const fields = Object.entries(selected?.fields ?? {}) as [
    string,
    string | number | boolean,
  ][];
  const liveMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const hints = selected === undefined ? [] : hintsFor(selected, liveMetrics);
  const quickActions = actions
    .filter((action) =>
      EQUIPMENT_TOOL.test(`${action.toolName} ${action.description}`),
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
        <StatChip label="Machines" value={context.machines.length} />
        <StatChip label="Avg condition" value={averageCondition} />
        <StatChip label="Out of service" value={outOfService} />
        <StatChip label="Storage / bins" value={storageCount} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Equipment records</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Input
              aria-label="Search equipment records"
              placeholder="Search machines, implements, storage…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {groups.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No equipment records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {groups.map(([kind, entries]) => (
                  <div key={kind}>
                    <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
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
            <CardTitle>Equipment details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {selected === undefined ? (
              <p className="text-sm text-muted-foreground">
                Select a piece of equipment on the left to see its details.
              </p>
            ) : (
              <>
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
                    <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Live status
                    </h4>
                    <FieldList entries={liveMetrics} />
                  </div>
                )}
                <div>
                  <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Equipment hints
                  </h4>
                  {hints.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No condition, hours, fuel, or ownership details recorded.
                    </p>
                  ) : (
                    <FieldList entries={hints} />
                  )}
                </div>
              </>
            )}
            <div className="border-t pt-3">
              <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Quick actions
              </h4>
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
                    No equipment actions are available right now.
                  </p>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
