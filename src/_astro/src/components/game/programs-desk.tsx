import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format.ts';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import { titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

const PROGRAM_KIND =
  /program|application|certif|lease|easement|policy|audit|chain/i;
const PROGRAM_TOOL =
  /program|certif|compliance|application|audit|verif|lease|easement|conservation/i;

function formatValue(key: string, value: string | number | boolean): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number')
    return key.endsWith('Cents')
      ? `$${(value / 100).toFixed(2)}`
      : String(value);
  return value;
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [`${base}_id`, `${base}Id`, 'application_id', 'lease_id'];
  const key = action.propertyKeys.find((entry) => candidates.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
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

export function ProgramsDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();

  const programRecords = context.records.filter((record) =>
    PROGRAM_KIND.test(record.kind),
  );
  const applications = programRecords.filter((r) =>
    /application/i.test(r.kind),
  ).length;
  const certifications = programRecords.filter((r) =>
    /certif/i.test(r.kind),
  ).length;
  const leases = programRecords.filter((r) =>
    /lease|easement/i.test(r.kind),
  ).length;
  const openDeadlines = context.deadlines.length;

  const needle = query.trim().toLowerCase();
  const shown = programRecords.filter(
    (record) =>
      needle === '' ||
      record.id.toLowerCase().includes(needle) ||
      record.kind.toLowerCase().includes(needle) ||
      (record.label ?? '').toLowerCase().includes(needle),
  );
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of shown) {
    const list = grouped.get(record.kind) ?? [];
    list.push(record);
    grouped.set(record.kind, list);
  }

  const fields = Object.entries(selected?.fields ?? {}) as [
    string,
    string | number | boolean,
  ][];
  const liveMetrics: RecordMetric[] =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const relatedDeadlines =
    selected === undefined
      ? []
      : context.deadlines.filter((deadline) => {
          const record = asRecord(deadline);
          const ids = [
            ...(Array.isArray(record['affectedIds'])
              ? record['affectedIds']
              : []),
            record['id'],
            record['kind'],
          ].map((entry) => String(entry ?? '').toLowerCase());
          return (
            ids.includes(selected.id.toLowerCase()) ||
            ids.includes(selected.kind.toLowerCase())
          );
        });

  const quickActions = actions
    .filter((action) =>
      PROGRAM_TOOL.test(`${action.toolName} ${action.description}`),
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
        <StatChip label="Applications" value={applications} />
        <StatChip label="Certifications" value={certifications} />
        <StatChip label="Leases / easements" value={leases} />
        <StatChip label="Open deadlines" value={openDeadlines} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Program records</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Input
              aria-label="Search program records"
              placeholder="Search programs, certs, leases…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No program records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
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
            <CardTitle>Record details</CardTitle>
          </CardHeader>
          <CardContent>
            {selected === undefined ? (
              <p className="text-sm text-muted-foreground">
                Select a program record on the left to see its details.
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
                    <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Live status
                    </h4>
                    <FieldList entries={liveMetrics} />
                  </div>
                )}
                <div>
                  <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Related deadlines ({relatedDeadlines.length})
                  </h4>
                  {relatedDeadlines.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No linked deadlines.
                    </p>
                  ) : (
                    <ul className="space-y-0.5 text-xs">
                      {relatedDeadlines.map((deadline, index) => {
                        const record = asRecord(deadline);
                        return (
                          <li key={index} className="flex flex-wrap gap-2">
                            <span>
                              {titleCase(String(record['kind'] ?? 'deadline'))}
                            </span>
                            {typeof record['daysUntil'] === 'number' ? (
                              <span className="text-muted-foreground">
                                in {record['daysUntil']}d
                              </span>
                            ) : null}
                            {typeof record['amountCents'] === 'number' ? (
                              <span className="tabular-nums">
                                {formatValue(
                                  'amountCents',
                                  record['amountCents'],
                                )}
                              </span>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  )}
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
              No program actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
