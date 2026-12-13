import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord, summaryOf } from '@/game/format.ts';
import { compostStatus, mmpStatus } from '@/game/manure-plan';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { ManureSpreadWizard } from './manure-spread-wizard';

const MANURE_KIND =
  /manure|waste|nutrient|lagoon|pit|stockpile|compost|application/i;
const STRUCTURE_KIND = /lagoon|pit|stockpile|compost|structure|barn|shed|tank/i;
const MANURE_TOOL =
  /manure|nutrient|waste|compost|storage|application|environment/i;
const WASTE_DUTY =
  /manure|waste|nutrient|compost|lagoon|pit|stockpile|application|environment/i;
const LABEL =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

type Scalar = string | number | boolean;
type Labelled = { readonly label: string; readonly value: Scalar };
type Tone = 'default' | 'success' | 'warning' | 'danger';
type Gauge = {
  readonly label: string;
  readonly value: number;
  readonly tone: Tone;
};

const HINT_GROUPS: readonly { label: string; pattern: RegExp }[] = [
  {
    label: 'Volume',
    pattern: /volume|stored|amount|level|depth|gallons|tonnes|tons/i,
  },
  { label: 'Capacity', pattern: /capacity|maximum|limit|freeboard/i },
  {
    label: 'Days to full',
    pattern: /days.?to.?full|days.?until.?full|fill|inflow/i,
  },
  {
    label: 'Nutrient content',
    pattern: /nutrient|nitrogen|phosphorus|potassium|n.?p.?k|ammonia|solids/i,
  },
  { label: 'Setback', pattern: /setback|distance|buffer|clearance/i },
  { label: 'Plan', pattern: /plan|design|schedule|permit/i },
  {
    label: 'Compliance',
    pattern: /complian|inspect|violation|status|due|expire|risk/i,
  },
];

const copyId = (id: string) => void navigator.clipboard?.writeText(id);
const round = (v: number): number => Math.round(v * 100) / 100;
const toneFor = (pct: number): Tone =>
  pct >= 90 ? 'danger' : pct >= 75 ? 'warning' : 'success';
const num = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? v : undefined;

function numeric(value: Scalar | undefined): number | undefined {
  return typeof value === 'string' && value.trim() !== ''
    ? num(Number(value))
    : num(value);
}

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  if (/pct|percent/i.test(key)) return `${round(value)}%`;
  return /days/i.test(key) ? `${round(value)} d` : String(round(value));
}

function factsFor(
  record: EntityRecordView,
  context: DeskProps['context'],
): Map<string, Scalar> {
  const facts = new Map<string, Scalar>(Object.entries(record.fields ?? {}));
  for (const m of liveMetricsFor(record, context))
    if (!facts.has(m.label)) facts.set(m.label, m.value);
  return facts;
}

function pick(
  facts: ReadonlyMap<string, Scalar>,
  pattern: RegExp,
): Scalar | undefined {
  for (const [key, value] of facts) if (pattern.test(key)) return value;
  return undefined;
}

function gaugeFor(
  record: EntityRecordView,
  context: DeskProps['context'],
): Gauge | undefined {
  const facts = factsFor(record, context);
  const volume = numeric(pick(facts, /volume|stored|level/i));
  const capacity = numeric(pick(facts, /capacity|maximum/i));
  if (volume === undefined || capacity === undefined || capacity <= 0)
    return undefined;
  const pct = Math.min(100, round((volume / capacity) * 100));
  return { label: `${record.id} fill`, value: pct, tone: toneFor(pct) };
}

function hintsFor(
  record: EntityRecordView | undefined,
  live: readonly Labelled[],
): Labelled[] {
  if (record === undefined) return [];
  const facts = new Map<string, Scalar>(Object.entries(record.fields ?? {}));
  for (const m of live) if (!facts.has(m.label)) facts.set(m.label, m.value);
  const hints: Labelled[] = [];
  for (const group of HINT_GROUPS) {
    const matches = [...facts.entries()]
      .filter(([k]) => group.pattern.test(k))
      .slice(0, 2);
    for (const [key, value] of matches) {
      hints.push({
        label:
          matches.length > 1
            ? `${group.label} · ${titleCase(key)}`
            : group.label,
        value,
      });
    }
  }
  return hints;
}

function prefillFor(
  action: GameActionView,
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [
    `${base}_id`,
    `${base}Id`,
    `${record.kind}_id`,
    `${record.kind}Id`,
    'structure_id',
    'lot_id',
  ];
  const key = candidates.find((entry) => action.propertyKeys.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function dutyText(value: unknown): string {
  const record = asRecord(value);
  const affected = Array.isArray(record['affectedIds'])
    ? record['affectedIds'].join(' ')
    : '';
  return `${summaryOf(value)} ${String(record['kind'] ?? '')} ${String(record['id'] ?? '')} ${String(record['enablingTool'] ?? '')} ${affected}`;
}

function dutyLine(value: unknown): string {
  const record = asRecord(value);
  const parts = [summaryOf(value)];
  const days = num(record['daysUntil']);
  if (days !== undefined) parts.push(`in ${round(days)}d`);
  const tool = record['enablingTool'];
  if (typeof tool === 'string' && tool.length > 0) parts.push(titleCase(tool));
  return parts.join(' · ');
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

export function ManureDesk({
  context,
  actions,
  onOpenAction: open,
}: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const [spreadOpen, setSpreadOpen] = useState(false);
  const manureRecords = context.records.filter((r) => MANURE_KIND.test(r.kind));
  const mmp = mmpStatus(context.records);
  const compost = compostStatus(context.records);
  const structures = manureRecords.filter((r) => STRUCTURE_KIND.test(r.kind));
  let storedVolume = 0;
  let daysToFull: number | undefined;
  for (const record of manureRecords) {
    const facts = factsFor(record, context);
    const volume = numeric(pick(facts, /volume|stored/i));
    if (volume !== undefined) storedVolume += volume;
    const days = numeric(pick(facts, /days.?to.?full|days.?until.?full/i));
    if (days !== undefined)
      daysToFull = daysToFull === undefined ? days : Math.min(daysToFull, days);
  }
  const wasteDuties = [...context.deadlines, ...context.alerts].filter(
    (entry) => WASTE_DUTY.test(dutyText(entry)),
  ).length;
  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of manureRecords) {
    const hay =
      `${record.kind} ${record.id} ${record.label ?? ''}`.toLowerCase();
    if (needle === '' || hay.includes(needle))
      grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const isActive = (record: EntityRecordView): boolean =>
    selected?.kind === record.kind && selected.id === record.id;
  const fieldRows = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const liveMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const hints = hintsFor(selected, liveMetrics);
  const selectedGauge =
    selected === undefined ? undefined : gaugeFor(selected, context);
  const related = [
    ...context.deadlines.map((entry) => ({ kind: 'deadline', entry })),
    ...context.alerts.map((entry) => ({ kind: 'alert', entry })),
  ]
    .filter(({ entry }) => {
      const text = dutyText(entry);
      return (
        WASTE_DUTY.test(text) ||
        (selected !== undefined && text.includes(selected.id))
      );
    })
    .slice(0, 12);
  const quickActions = actions
    .filter((action) =>
      MANURE_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">Manure desk</h2>
        <Badge variant="secondary">
          Manure structures: {structures.length}
        </Badge>
        {storedVolume > 0 ? (
          <Badge variant="secondary">
            Stored volume: {round(storedVolume)}
          </Badge>
        ) : null}
        {daysToFull === undefined ? null : (
          <Badge variant="secondary">Days to full: {round(daysToFull)}</Badge>
        )}
        <Badge variant="secondary">Open waste duties: {wasteDuties}</Badge>
        {mmp?.au === undefined ? null : (
          <Badge variant="secondary">
            MMP {mmp.au}
            {mmp.auCap === undefined ? '' : ` / ${mmp.auCap}`} AU
          </Badge>
        )}
        {mmp?.feeCents === undefined ? null : (
          <Badge variant="secondary">Annual fee {money(mmp.feeCents)}</Badge>
        )}
      </header>
      {compost === undefined ? null : (
        <p className={`text-xs ${MUTED}`}>
          Compost: {compost.windrows ?? '?'} windrows · turn{' '}
          {compost.turn ?? '?'} of {compost.turns ?? '?'} · curing{' '}
          {compost.curingDays ?? '?'} d
        </p>
      )}
      {spreadOpen ? (
        <ManureSpreadWizard
          context={context}
          actions={actions}
          onOpenAction={open}
          onClose={() => setSpreadOpen(false)}
        />
      ) : (
        <div>
          <Button size="sm" onClick={() => setSpreadOpen(true)}>
            Guided spread
          </Button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Manure structures</CardTitle>
            <Input
              aria-label="Search manure, nutrient, and waste records"
              placeholder="Search lagoons, pits, stockpiles, compost…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${MUTED}`}>
                No manure or nutrient records match.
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
                        const gauge = gaugeFor(record, context);
                        return (
                          <li key={`${record.kind}:${record.id}`}>
                            <button
                              type="button"
                              aria-pressed={isActive(record)}
                              aria-label={`Select ${record.kind} ${record.id}`}
                              onClick={() => setSelected(record)}
                              className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                            >
                              <span className="font-mono">{record.id}</span>
                              {record.label === undefined ? null : (
                                <span className={MUTED}>{record.label}</span>
                              )}
                            </button>
                            {gauge === undefined ? null : (
                              <div className="px-2 pb-1">
                                <MetricGauge
                                  label={gauge.label}
                                  value={gauge.value}
                                  tone={gauge.tone}
                                />
                              </div>
                            )}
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
            <CardTitle>Record details</CardTitle>
            {selected === undefined ? (
              <p className={`text-sm ${MUTED}`}>
                Select a structure, stockpile, or application record on the
                left.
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
                    onClick={() => copyId(selected.id)}
                  >
                    Copy id
                  </Button>
                </div>
                {selected.detail === undefined ? null : (
                  <p className={`text-xs ${MUTED}`}>{selected.detail}</p>
                )}
                <FieldList entries={fieldRows} />
                <div>
                  <h4 className={LABEL}>Live status</h4>
                  {liveMetrics.length === 0 ? (
                    <p className={`text-xs ${MUTED}`}>
                      No live values for this record.
                    </p>
                  ) : (
                    <FieldList entries={liveMetrics} />
                  )}
                </div>
                {selectedGauge === undefined ? null : (
                  <div className="space-y-2">
                    <h4 className={LABEL}>Capacity</h4>
                    <MetricGauge
                      label={selectedGauge.label}
                      value={selectedGauge.value}
                      tone={selectedGauge.tone}
                    />
                  </div>
                )}
                {hints.length === 0 ? null : (
                  <div>
                    <h4 className={LABEL}>Manure &amp; nutrient hints</h4>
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
          <CardTitle>Related deadlines &amp; alerts</CardTitle>
          {related.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No manure or waste deadlines or alerts right now.
            </p>
          ) : (
            <ul className="space-y-1" aria-label="Related deadlines and alerts">
              {related.map(({ kind, entry }, index) => (
                <li
                  key={`${kind}-${index}`}
                  className="flex flex-wrap items-baseline gap-2 text-xs"
                >
                  <Badge
                    variant={kind === 'deadline' ? 'outline' : 'secondary'}
                  >
                    {titleCase(kind)}
                  </Badge>
                  <span>{dutyLine(entry)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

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
              No manure or nutrient actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
