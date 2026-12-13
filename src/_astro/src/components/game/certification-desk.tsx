import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord, summaryOf } from '@/game/format.ts';
import { liveMetricsFor } from '@/game/record-context';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { ProgramApplicationWizard } from './program-application-wizard';
import { ProgramRecordSections } from './programs-desk';

const CERT_KIND =
  /certif|audit|organic|welfare|grass|pollinator|csa|inspection/i;
const CERT_TOOL = /certif|audit|organic|verify|inspect|program/i;
const CERT_DUTY =
  /certif|audit|organic|welfare|grass|pollinator|csa|inspect|premium|transition/i;
const LABEL =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

type Scalar = string | number | boolean;
type Fact = { readonly label: string; readonly value: Scalar };

const HINT_GROUPS: readonly (readonly [string, RegExp, string])[] = [
  ['Scope', /scope|acres?|crop|coverage|enrolled/i, 'applies to'],
  ['Status', /status|standing|state/i, 'standing is'],
  ['Audit due', /audit|inspection|due/i, 'next audit:'],
  ['Premium', /premium|uplift|rate/i, 'premium paid:'],
  [
    'Noncompliance',
    /noncompl|violation|finding|corrective|suspend|fraud/i,
    'open concern:',
  ],
  ['Transition', /transition|remaining|expires?|certified.?at/i, 'progress:'],
];

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  if (/pct|percent|rate/i.test(key) && value >= 0 && value <= 1)
    return `${Math.round(value * 100)}%`;
  return /days/i.test(key)
    ? `${Math.round(value)} d`
    : String(Math.round(value * 100) / 100);
}

function hintsFor(facts: readonly Fact[]): string[] {
  const hints: string[] = [];
  for (const [label, pattern, verb] of HINT_GROUPS) {
    for (const match of facts
      .filter((fact) => pattern.test(fact.label))
      .slice(0, 2)) {
      hints.push(
        `${label} · ${titleCase(match.label)}: ${verb} ${formatValue(match.label, match.value)}`,
      );
    }
  }
  return hints;
}

function dutyText(value: unknown): string {
  const record = asRecord(value);
  const affected = Array.isArray(record['affectedIds'])
    ? record['affectedIds'].join(' ')
    : '';
  return [summaryOf(value), record['kind'], record['id'], affected]
    .map((part) => String(part ?? ''))
    .join(' ');
}

function deadlineNote(value: unknown): string {
  const record = asRecord(value);
  const days = record['daysUntil'];
  const amount =
    record['amountCents'] ?? record['penaltyCents'] ?? record['feeCents'];
  const parts: string[] = [];
  if (typeof days === 'number') parts.push(`in ${Math.round(days)}d`);
  if (typeof amount === 'number' && Number.isFinite(amount))
    parts.push(money(amount));
  return parts.join(' · ');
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
    'application_id',
    'certificate_id',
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

export function CertificationDesk({
  context,
  actions,
  onOpenAction,
}: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const [wizardOpen, setWizardOpen] = useState(false);

  const certRecords = context.records.filter((record) =>
    CERT_KIND.test(record.kind),
  );
  const certDeadlines = context.deadlines.filter((entry) =>
    CERT_DUTY.test(dutyText(entry)),
  );
  const countOf = (pattern: RegExp) =>
    certRecords.filter((record) => pattern.test(record.kind)).length;
  const chips = [
    `Certifications: ${countOf(/certif/i)}`,
    `Audits due: ${certDeadlines.filter((entry) => /audit|inspect/i.test(dutyText(entry))).length}`,
    `Premiums tracked: ${certRecords.filter((record) => Object.keys(record.fields ?? {}).some((key) => /premium/i.test(key))).length}`,
    `Records: ${certRecords.length}`,
  ];

  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of certRecords) {
    const hay =
      `${record.kind} ${record.id} ${record.label ?? ''}`.toLowerCase();
    if (needle !== '' && !hay.includes(needle)) continue;
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const isActive = (record: EntityRecordView): boolean =>
    selected?.kind === record.kind && selected.id === record.id;

  const fields = Object.entries(selected?.fields ?? {}) as [string, Scalar][];
  const liveMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const hints =
    selected === undefined
      ? []
      : hintsFor([
          ...fields.map(([label, value]) => ({ label, value })),
          ...liveMetrics,
        ]);
  const relatedDeadlines = context.deadlines
    .filter((entry) => {
      const text = dutyText(entry);
      return (
        CERT_DUTY.test(text) ||
        (selected !== undefined &&
          text.toLowerCase().includes(selected.id.toLowerCase()))
      );
    })
    .slice(0, 12);
  const quickActions = actions
    .filter((action) =>
      CERT_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-4">
      {wizardOpen ? (
        <ProgramApplicationWizard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
          onClose={() => setWizardOpen(false)}
        />
      ) : (
        <div>
          <Button size="sm" onClick={() => setWizardOpen(true)}>
            Guided application
          </Button>
        </div>
      )}

      <header className="flex flex-wrap gap-1.5">
        {chips.map((chip) => (
          <Badge key={chip}>{chip}</Badge>
        ))}
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Certification hub</CardTitle>
            <Input
              aria-label="Search certification records"
              placeholder="Search certifications, audits, premiums…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${MUTED}`}>
                No certification records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <section key={kind} aria-label={titleCase(kind)}>
                    <h3 className={LABEL}>
                      {titleCase(kind)} ({entries.length})
                    </h3>
                    <ul className="space-y-0.5">
                      {entries.map((record) => {
                        const rowFacts = Object.entries(record.fields ?? {})
                          .filter(([key]) => /status|scope|premium/i.test(key))
                          .slice(0, 3) as [string, Scalar][];
                        return (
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
                              {rowFacts.map(([key, value]) => (
                                <span
                                  key={key}
                                  className="rounded border px-1 text-[10px] text-muted-foreground"
                                >
                                  {titleCase(key)}: {formatValue(key, value)}
                                </span>
                              ))}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Selected record</CardTitle>
            {selected === undefined ? (
              <p className={`text-sm ${MUTED}`}>
                Select a certification, audit, or inspection record on the left
                to see its details.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{selected.kind}</Badge>
                  <span className="font-mono text-sm">{selected.id}</span>
                  <Button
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
                <div>
                  <h3 className={LABEL}>Live status</h3>
                  {fields.length + liveMetrics.length === 0 ? (
                    <p className={`text-xs ${MUTED}`}>
                      No values reported for this record.
                    </p>
                  ) : (
                    <FieldList
                      entries={[
                        ...fields.map(([label, value]) => ({ label, value })),
                        ...liveMetrics,
                      ]}
                    />
                  )}
                </div>
                {hints.length === 0 ? null : (
                  <div>
                    <h3 className={LABEL}>What this means</h3>
                    <p className={`text-xs ${MUTED}`}>{hints.join(' ')}</p>
                  </div>
                )}
                <ProgramRecordSections
                  record={selected}
                  currentDay={context.session.day}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Related deadlines</CardTitle>
          {relatedDeadlines.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No certification or audit deadlines right now.
            </p>
          ) : (
            <ul
              className="space-y-1"
              aria-label="Related certification deadlines"
            >
              {relatedDeadlines.map((entry, index) => (
                <li
                  key={index}
                  className="flex flex-wrap items-baseline gap-2 text-xs"
                >
                  <Badge variant="outline">
                    {titleCase(String(asRecord(entry)['kind'] ?? 'deadline'))}
                  </Badge>
                  <span>{summaryOf(entry)}</span>
                  <span className={MUTED}>{deadlineNote(entry)}</span>
                </li>
              ))}
            </ul>
          )}
          <CardTitle>Quick actions</CardTitle>
          {quickActions.map((action) => (
            <Button
              key={action.id}
              disabled={!action.available}
              onClick={() =>
                onOpenAction(action.id, prefillFor(action, selected))
              }
            >
              {action.label}
            </Button>
          ))}
          {quickActions.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No certification actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
