import { type ReactNode, useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format.ts';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types.ts';

const FINANCE_KIND =
  /loan|credit|policy|contract|position|option|lease|application|settlement|receipt|finance|program/i;
const FINANCE_ACTION =
  /loan|credit|financ|insurance|policy|tax|ledger|cash|borrow|repay|collateral|covenant/i;
const FINANCE_HINT =
  /balance|rate|due|collateral|insured|status|principal|interest|premium|coverage|limit|maturity|payment|apr|apy|term/i;
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';

type Entry = readonly [label: string, value: string];

function formatValue(key: string, value: string | number | boolean): string {
  if (typeof value === 'number' && key.toLowerCase().endsWith('cents')) {
    return money(value);
  }
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  return String(value);
}

function deadlineDays(deadline: Record<string, unknown>): number | undefined {
  const days = deadline['daysUntil'];
  return typeof days === 'number' && Number.isFinite(days) ? days : undefined;
}

function deadlineSummary(deadline: Record<string, unknown>): string {
  const days = deadlineDays(deadline);
  const amount = deadline['amountCents'];
  const rawKind = deadline['kind'];
  const kind = typeof rawKind === 'string' ? titleCase(rawKind) : 'Deadline';
  const due = days === undefined ? '' : ` · in ${days}d`;
  return `${kind}${due}${typeof amount === 'number' ? ` · ${money(amount)}` : ''}`;
}

function prefillFor(
  action: GameActionView,
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const snake = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const names = [record.kind, snake, 'loan', 'policy'];
  const candidates = names.flatMap((name) => [`${name}_id`, `${name}Id`]);
  const key = action.propertyKeys.find((entry) => candidates.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function MetricList({ entries }: { entries: readonly Entry[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map(([label, value], index) => (
        <div key={`${label}-${index}`} className="contents">
          <dt className="text-muted-foreground">{titleCase(label)}</dt>
          <dd className="text-right tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className={HEADING}>{title}</h4>
      {children}
    </div>
  );
}

export function FinanceDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string>();
  const records = context.records.filter((r) => FINANCE_KIND.test(r.kind));
  const needle = query.trim().toLowerCase();
  const matches = (text: string | undefined) =>
    needle === '' || (text ?? '').toLowerCase().includes(needle);
  const shown = records.filter((r) => matches(r.id) || matches(r.label));
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of shown) {
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const selectedRecord = records.find(
    (record) => `${record.kind}:${record.id}` === selected,
  );
  const deadlines = context.deadlines.map(asRecord);
  const dated = deadlines
    .map((deadline) => ({ deadline, days: deadlineDays(deadline) }))
    .filter(
      (entry): entry is { deadline: Record<string, unknown>; days: number } =>
        entry.days !== undefined,
    )
    .sort((left, right) => left.days - right.days);
  const nearest = dated[0];
  const related =
    selectedRecord === undefined
      ? []
      : deadlines.filter((deadline) => {
          const id = String(deadline['id'] ?? '');
          const kind = String(deadline['kind'] ?? '').toLowerCase();
          return (
            id === selectedRecord.id ||
            kind === selectedRecord.kind.toLowerCase()
          );
        });
  const fieldEntries: Entry[] = Object.entries(
    selectedRecord?.fields ?? {},
  ).map(([key, value]) => [key, formatValue(key, value)]);
  const live =
    selectedRecord === undefined ? [] : liveMetricsFor(selectedRecord, context);
  const liveEntries: Entry[] = live.map((metric) => [
    metric.label,
    formatValue(metric.label, metric.value),
  ]);
  const hints = [...fieldEntries, ...liveEntries].filter(([label]) =>
    FINANCE_HINT.test(label),
  );
  const copyId = () =>
    void navigator.clipboard?.writeText(selectedRecord?.id ?? '');
  const chips = [
    { label: 'Cash', value: money(context.finance.cashCents) },
    { label: 'Debt', value: money(context.finance.debtCents) },
    { label: 'NAV', value: money(context.finance.navCents) },
    {
      label: 'Operating line',
      value: money(context.finance.operatingLineCents),
    },
    ...(nearest === undefined
      ? []
      : [{ label: 'Next deadline', value: deadlineSummary(nearest.deadline) }]),
  ];
  const quickActions = actions
    .filter((action) =>
      FINANCE_ACTION.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center gap-2">
        {chips.map((chip) => (
          <Badge
            key={chip.label}
            variant="outline"
            className="h-auto gap-1.5 px-2.5 py-1 font-normal"
          >
            <span className="text-muted-foreground">{chip.label}</span>
            <span className="font-medium tabular-nums">{chip.value}</span>
          </Badge>
        ))}
      </header>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card size="sm">
          <CardContent className="space-y-2">
            <h2 className="text-sm font-medium">Finance records</h2>
            <Input
              aria-label="Search finance records"
              placeholder="Search finance records"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">
                No finance records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto pr-1">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <div key={kind}>
                    <h3 className={HEADING}>
                      {titleCase(kind)} ({entries.length})
                    </h3>
                    {entries.map((record) => {
                      const key = `${record.kind}:${record.id}`;
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={selected === key}
                          onClick={() => setSelected(key)}
                          className={`w-full rounded px-2 py-1 text-left text-xs hover:bg-muted ${
                            selected === key ? 'bg-muted' : ''
                          }`}
                        >
                          <span className="font-mono">{record.id}</span>
                          {record.label === undefined ? null : (
                            <span className="text-muted-foreground">
                              {' '}
                              · {record.label}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-3">
            <h2 className="text-sm font-medium">Finance details</h2>
            {selectedRecord === undefined ? (
              <p className="text-sm text-muted-foreground">
                Select a finance record to see its details.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Badge variant="outline">{selectedRecord.kind}</Badge>
                  <span className="font-mono">{selectedRecord.id}</span>
                  {selectedRecord.label === undefined ? null : (
                    <span className="text-muted-foreground">
                      {selectedRecord.label}
                    </span>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto"
                    onClick={copyId}
                  >
                    Copy id
                  </Button>
                </div>
                <MetricList entries={fieldEntries} />
                <Section title="Live status">
                  <MetricList entries={liveEntries} />
                </Section>
                <Section title="Finance hints">
                  <MetricList entries={hints} />
                </Section>
                {related.length === 0 ? null : (
                  <Section title="Related deadlines">
                    <p className="text-xs">
                      {related
                        .map((deadline) => deadlineSummary(deadline))
                        .join(' · ')}
                    </p>
                  </Section>
                )}
              </>
            )}

            <Section title="Obligations">
              <ul className="space-y-0.5 text-xs">
                {dated.slice(0, 5).map(({ deadline }, index) => (
                  <li key={index}>{deadlineSummary(deadline)}</li>
                ))}
              </ul>
            </Section>

            <Section title="Quick actions">
              <div className="flex flex-wrap gap-1.5">
                {quickActions.map((action) => (
                  <Button
                    key={action.id}
                    size="sm"
                    variant="outline"
                    disabled={!action.available}
                    title={action.reason ?? action.description}
                    onClick={() =>
                      onOpenAction(
                        action.id,
                        prefillFor(action, selectedRecord),
                      )
                    }
                  >
                    {action.label}
                  </Button>
                ))}
              </div>
            </Section>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
