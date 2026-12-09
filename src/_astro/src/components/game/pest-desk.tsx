import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

const PEST_KIND =
  /pest|weed|scout|trap|beneficial|wildlife|disease|pressure|forecast|threshold/i;
const PEST_TOOL =
  /scout|pest|weed|spray|beneficial|wildlife|trap|disease|release|threshold/i;
const LABEL =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

type Scalar = string | number | boolean;
type Fact = { readonly label: string; readonly value: Scalar };

const HINT_GROUPS: readonly { label: string; pattern: RegExp }[] = [
  { label: 'Pressure', pattern: /pressure|infestation/i },
  { label: 'Counts', pattern: /count|captured|catch|population|trap/i },
  { label: 'Threshold', pattern: /threshold|economic/i },
  { label: 'GDD', pattern: /gdd|degree.?day/i },
  { label: 'Resistance', pattern: /resistan|mode.?of.?action|moa/i },
  { label: 'Host crop', pattern: /host|crop/i },
  { label: 'Severity', pattern: /severity|damage/i },
  {
    label: 'Treatment window',
    pattern: /window|phi|rei|harvest|re.?entry|interval|due/i,
  },
];

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  const ratio = /pct|percent|pressure|severity|threshold/i.test(key);
  if (ratio && value >= 0 && value <= 1) return `${Math.round(value * 100)}%`;
  return String(Math.round(value * 100) / 100);
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const key = [
    `${base}_id`,
    `${base}Id`,
    'field_id',
    'zone_id',
    'beneficial_id',
    'control_id',
  ].find((entry) => action.propertyKeys.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function FieldList({ entries }: { entries: readonly Fact[] }) {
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

function pestHints(facts: readonly Fact[]): Fact[] {
  const hints: Fact[] = [];
  for (const group of HINT_GROUPS) {
    const matches = facts
      .filter((fact) => group.pattern.test(fact.label))
      .slice(0, 2);
    for (const match of matches) {
      hints.push({
        label:
          matches.length > 1
            ? `${group.label} · ${titleCase(match.label)}`
            : group.label,
        value: match.value,
      });
    }
  }
  return hints;
}

function pressureOutlook(facts: readonly Fact[]): string | undefined {
  const pressure = facts.find((fact) => /pressure/i.test(fact.label));
  if (pressure === undefined) return undefined;
  const shown = formatValue(pressure.label, pressure.value);
  const threshold = facts.find((fact) => /threshold/i.test(fact.label));
  if (
    typeof pressure.value !== 'number' ||
    typeof threshold?.value !== 'number'
  ) {
    return `Observed pressure is ${shown}.`;
  }
  const limit = formatValue(threshold.label, threshold.value);
  const state = pressure.value >= threshold.value ? 'at or above' : 'below';
  return `Pressure ${shown} is ${state} the threshold ${limit}.`;
}

export function PestDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();

  const pestRecords = context.records.filter((record) =>
    PEST_KIND.test(record.kind),
  );
  const countOf = (pattern: RegExp): number =>
    pestRecords.filter((record) => pattern.test(record.kind)).length;

  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of pestRecords) {
    const hay =
      `${record.kind} ${record.id} ${record.label ?? ''}`.toLowerCase();
    if (!hay.includes(needle)) continue;
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const isActive = (record: EntityRecordView): boolean =>
    selected?.kind === record.kind && selected.id === record.id;

  const fields = Object.entries(selected?.fields ?? {}) as [string, Scalar][];
  const liveMetrics: readonly RecordMetric[] =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const facts: Fact[] = [
    ...fields.map(([label, value]) => ({ label, value })),
    ...liveMetrics,
  ];
  const hints = selected === undefined ? [] : pestHints(facts);
  const outlook = selected === undefined ? undefined : pressureOutlook(facts);
  const quickActions = actions
    .filter((action) =>
      PEST_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        <Badge variant="secondary">Scouting records: {countOf(/scout/i)}</Badge>
        <Badge variant="secondary">
          Pest / disease records:{' '}
          {countOf(/pest|disease|weed|pressure|forecast|threshold/i)}
        </Badge>
        <Badge variant="secondary">
          Beneficial releases: {countOf(/beneficial/i)}
        </Badge>
        <Badge variant="secondary">
          Wildlife records: {countOf(/wildlife|trap/i)}
        </Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <h2 className="font-medium">Pest &amp; scouting records</h2>
            <Input
              aria-label="Search pest and scouting records"
              placeholder="Search pests, scouting, traps…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${MUTED}`}>
                No pest records match.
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
                            className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${isActive(record) ? 'bg-muted' : ''}`}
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
            <h2 className="font-medium">Record details</h2>
            {selected === undefined ? (
              <p className={`text-sm ${MUTED}`}>
                Select a pest, scouting, beneficial, or wildlife record on the
                left to see its details.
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
                  <p className={`text-xs ${MUTED}`}>{selected.detail}</p>
                )}
                <FieldList
                  entries={fields.map(([label, value]) => ({ label, value }))}
                />
                <div>
                  <h3 className={LABEL}>Live status</h3>
                  {liveMetrics.length === 0 ? (
                    <p className={`text-xs ${MUTED}`}>
                      No live values reported for this record.
                    </p>
                  ) : (
                    <FieldList entries={liveMetrics} />
                  )}
                </div>
                {hints.length === 0 ? null : (
                  <div>
                    <h3 className={LABEL}>Pest hints</h3>
                    <FieldList entries={hints} />
                    {outlook === undefined ? null : (
                      <p className={`mt-1 text-xs ${MUTED}`}>{outlook}</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-wrap gap-1.5">
          <h2 className="w-full font-medium">Quick actions</h2>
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
            <p className={`text-sm ${MUTED}`}>
              No pest or scouting actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
