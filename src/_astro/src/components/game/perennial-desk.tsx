import { type ReactNode, useState } from 'react';
import type { EntityRecordView, TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format.ts';
import {
  blockChoices,
  blockPlan,
  fruitLots,
  vintageTimeline,
  windowAlerts,
} from '@/game/perennial-plan';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

const KIND = /perennial|orchard|vineyard|block|stand|tree|vine|strawberry/i;
const TOOL = /perennial|prune|thin|harvest|orchard|vineyard|trellis|bloom/i;
const BLOCKISH = /apple|grape|peach|cherry|strawberry|perennial|orchard|vine/i;
const MUTED = 'text-muted-foreground';
const HEAD =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const TONE: Record<string, string> = {
  warning: 'text-warning',
  danger: 'text-destructive',
  success: 'text-success',
  muted: MUTED,
};
const HINTS: readonly [string, RegExp, string][] = [
  ['Age', /age/i, 'years since planting'],
  ['Acres', /acre/i, 'planted area'],
  ['Variety', /variety|cultivar|cropid|rootstock|scion/i, 'block variety'],
  ['Bloom', /bloom/i, 'bloom timing'],
  ['Harvest window', /harvest/i, 'pick timing'],
  ['Yield', /yield/i, 'expected production'],
  ['Chill hours', /chill/i, 'cold hours needed to break dormancy'],
  ['Pruning', /prune/i, 'care status'],
];

type Scalar = string | number | boolean;
type Fact = { readonly label: string; readonly value: Scalar };
type Row = { id: string; acres?: number; variety?: string; ready?: boolean };
type Window = { id: string; label: string; start: number; end?: number };

function pick(r: Record<string, unknown>, keys: readonly string[]) {
  for (const key of keys) {
    const v = r[key];
    if (typeof v === 'string' && v.length > 0) return v;
    if (typeof v === 'number' && Number.isFinite(v)) return v;
  }
  return undefined;
}

const asNum = (v: string | number | undefined) =>
  typeof v === 'number' ? v : undefined;
const asStr = (v: string | number | undefined) =>
  typeof v === 'string' ? v : undefined;
const round = (v: number) => Math.round(v * 10) / 10;

function fmt(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  const n = Math.round(value * 100) / 100;
  return /pct$/i.test(key) ? `${n}%` : String(n);
}

function daySpan(value: Scalar): { start: number; end?: number } | undefined {
  const [start, end] = String(value).match(/\d+/g) ?? [];
  if (start === undefined) return undefined;
  return end === undefined ? { start: +start } : { start: +start, end: +end };
}

function blockRows(context: TurnContext): Row[] {
  return context.fields.flatMap((entry, index) => {
    const row = asRecord(entry);
    const block = asRecord(row['perennialBlock']);
    const cropId = asStr(
      pick(block, ['cropId']) ??
        pick(asRecord(row['crop']), ['id', 'cropId']) ??
        pick(row, ['cropId', 'crop_id']),
    );
    if (Object.keys(block).length === 0 && !BLOCKISH.test(cropId ?? '')) {
      return [];
    }
    const years = asNum(pick(block, ['yearsToBearing']));
    const next =
      pick(block, ['enablingTool', 'nextTool']) ?? pick(row, ['enablingTool']);
    return [
      {
        id: asStr(pick(row, ['fieldId', 'field_id', 'id'])) ?? `field-${index}`,
        acres: asNum(pick(row, ['acres', 'areaAcres', 'sizeAcres'])),
        variety:
          asStr(
            pick(block, ['variety', 'cultivar']) ??
              pick(row, ['variety', 'cultivar']),
          ) ?? cropId,
        ready: years === 0 || next === 'harvest_perennial_block',
      },
    ];
  });
}

function blockRecords(records: readonly EntityRecordView[]) {
  return records.filter((record) => KIND.test(record.kind));
}

function headerStats(context: TurnContext) {
  let rows = blockRows(context);
  if (rows.length === 0) {
    rows = blockRecords(context.records).map((record) => {
      const fields = record.fields ?? {};
      const find = (re: RegExp) =>
        Object.entries(fields).find(([key]) => re.test(key))?.[1];
      const acres = find(/acre/i);
      const variety = find(/variety|cultivar|cropid/i);
      const status = String(fields['status'] ?? '');
      return {
        id: record.id,
        acres: typeof acres === 'number' ? acres : undefined,
        variety: typeof variety === 'string' ? variety : undefined,
        ready:
          fields['yearsToBearing'] === 0 ||
          /ready|bearing|harvest/i.test(status),
      };
    });
  }
  const varieties = new Set(rows.flatMap((row) => row.variety ?? []));
  const acres = round(rows.reduce((sum, row) => sum + (row.acres ?? 0), 0));
  const ready = rows.filter((row) => row.ready === true).length;
  return { blocks: rows.length, acres, varieties: varieties.size, ready };
}

function phenology(records: readonly EntityRecordView[]): Window[] {
  const windows: Window[] = [];
  for (const record of blockRecords(records)) {
    for (const [key, value] of Object.entries(record.fields ?? {})) {
      const span = /bloom|harvest/i.test(key) ? daySpan(value) : undefined;
      if (span === undefined) continue;
      windows.push({
        id: record.id,
        label: `${titleCase(key)} (${record.kind})`,
        ...span,
      });
    }
  }
  return windows.sort(
    (l, r) => l.start - r.start || l.label.localeCompare(r.label),
  );
}

function prefillFor(a: GameActionView, record: EntityRecordView | undefined) {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const keys = [`${base}_id`, `${base}Id`, 'block_id', 'field_id'];
  const key = a.propertyKeys.find((entry) => keys.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-1">
      <dt className={MUTED}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardContent className="space-y-2">
        <h3 className="font-medium">{title}</h3>
        {children}
      </CardContent>
    </Card>
  );
}

export function PerennialDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView>();
  const stats = headerStats(context);
  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of blockRecords(context.records)) {
    const hay = `${record.kind} ${record.id} ${record.label ?? ''}`;
    if (!hay.toLowerCase().includes(needle)) continue;
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const active = (record: EntityRecordView) =>
    selected?.kind === record.kind && selected.id === record.id;
  const live = selected === undefined ? [] : liveMetricsFor(selected, context);
  const facts: Fact[] = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const hints = HINTS.flatMap(([label, re, note]) => {
    const fact = [...facts, ...live].find((entry) => re.test(entry.label));
    return fact === undefined ? [] : [{ label, note, fact }];
  });
  const windows = phenology(context.records);
  const currentDay = context.session.day;
  const blockPlans = blockChoices(context.records).map((block) => ({
    block,
    key: `${block.kind}:${block.id}`,
    plan: blockPlan(block, currentDay),
  }));
  const plansByKey = new Map(
    blockPlans.map((entry) => [entry.key, entry.plan]),
  );
  const selectedPlan =
    selected === undefined
      ? undefined
      : plansByKey.get(`${selected.kind}:${selected.id}`);
  const frostWatch = blockPlans.some((entry) =>
    entry.plan.warnings.some((warning) => warning.startsWith('Frost')),
  );
  const notBearing = blockPlans.filter((entry) =>
    entry.plan.lines.some(
      (line) =>
        line.label === 'Bearing' && line.value.startsWith('Not bearing'),
    ),
  );
  const careChips = Object.entries(selected?.fields ?? {}).filter(([key]) =>
    /prune|thin/i.test(key),
  );
  const vintages = vintageTimeline(context.records);
  const lots = fruitLots(context.records);
  const careWindows = windowAlerts(context.records, currentDay);
  const quick = actions
    .filter((a) => TOOL.test(`${a.toolName} ${a.description}`))
    .sort(
      (l, r) =>
        Number(r.available) - Number(l.available) ||
        l.label.localeCompare(r.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Perennial desk</h2>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="secondary">Perennial blocks: {stats.blocks}</Badge>
          <Badge variant="secondary">Acres: {stats.acres}</Badge>
          <Badge variant="secondary">Varieties: {stats.varieties}</Badge>
          <Badge variant="secondary">Ready to harvest: {stats.ready}</Badge>
          {frostWatch ? <Badge variant="destructive">Frost watch</Badge> : null}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Block board">
          <Input
            aria-label="Search perennial block records"
            placeholder="Search blocks, orchards, vineyards, stands…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {grouped.size === 0 ? (
            <p className={`text-center text-sm ${MUTED}`}>No blocks match.</p>
          ) : (
            <div className="max-h-96 space-y-3 overflow-auto">
              {[...grouped.entries()].map(([kind, entries]) => (
                <section key={kind} aria-label={titleCase(kind)}>
                  <h4 className={HEAD}>
                    {titleCase(kind)} ({entries.length})
                  </h4>
                  {entries.map((record) => (
                    <button
                      key={`${record.kind}:${record.id}`}
                      type="button"
                      aria-pressed={active(record)}
                      onClick={() => setSelected(record)}
                      className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${active(record) ? 'bg-muted' : ''}`}
                    >
                      <span className="font-mono">{record.id}</span>
                      {record.label === undefined ? null : (
                        <span className={MUTED}>{record.label}</span>
                      )}
                    </button>
                  ))}
                </section>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Selected block">
          {selected === undefined ? (
            <p className={`text-sm ${MUTED}`}>Select a block on the left.</p>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{selected.kind}</Badge>
                <span className="font-mono text-sm">{selected.id}</span>
                <Button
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
              <div>
                <h4 className={HEAD}>Live status</h4>
                {[...facts, ...live].length === 0 ? (
                  <p className={`text-xs ${MUTED}`}>No live values.</p>
                ) : (
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                    {[...facts, ...live].map((entry, index) => (
                      <div key={`${entry.label}-${index}`} className="contents">
                        <dt className={MUTED}>{titleCase(entry.label)}</dt>
                        <dd className="text-right tabular-nums">
                          {fmt(entry.label, entry.value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
              {selectedPlan === undefined ? null : (
                <div>
                  <h4 className={HEAD}>Block plan</h4>
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                    {selectedPlan.lines.map((line, index) => (
                      <div key={`${line.label}-${index}`} className="contents">
                        <dt className={MUTED}>{line.label}</dt>
                        <dd
                          className={`text-right tabular-nums ${
                            line.tone === undefined
                              ? ''
                              : (TONE[line.tone] ?? '')
                          }`}
                        >
                          {line.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  {selectedPlan.warnings.length === 0 ? (
                    <p className={`mt-1 text-xs ${MUTED}`}>
                      No block warnings.
                    </p>
                  ) : (
                    <ul className="mt-1 space-y-0.5 text-xs">
                      {selectedPlan.warnings.map((warning) => (
                        <li key={warning} className="text-warning">
                          • {warning}
                        </li>
                      ))}
                    </ul>
                  )}
                  {careChips.length === 0 ? null : (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {careChips.map(([key, value]) => (
                        <Badge key={key} variant="outline">
                          {titleCase(key)}: {fmt(key, value)}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {hints.length === 0 ? null : (
                <div>
                  <h4 className={HEAD}>Block notes</h4>
                  <p className="text-xs">
                    {hints
                      .map(
                        ({ label, note, fact }) =>
                          `${label}: ${fmt(fact.label, fact.value)} (${note})`,
                      )
                      .join(' · ')}
                  </p>
                </div>
              )}
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Vintage timeline">
        {vintages.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>No year or vintage records yet.</p>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-xs tabular-nums">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-1 font-medium">
                    Year
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Status
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Yield
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Price
                  </th>
                </tr>
              </thead>
              <tbody>
                {vintages.slice(-5).map((row, index) => (
                  <tr
                    key={`${row.year}-${index}`}
                    className="border-b border-border/50"
                  >
                    <th scope="row" className="py-1 text-left font-normal">
                      {row.year}
                    </th>
                    <td className="py-1">{titleCase(row.status)}</td>
                    <td className="py-1 text-right">
                      {row.yield === undefined ? '—' : row.yield}
                    </td>
                    <td className="py-1 text-right">
                      {row.price === undefined
                        ? '—'
                        : row.priceCents === true
                          ? money(row.price)
                          : row.price}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="Window alerts">
        {careWindows.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>
            No prune, thin or harvest windows ahead.
          </p>
        ) : (
          <ul className="space-y-1 text-xs">
            {careWindows.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-baseline gap-2 rounded border px-2 py-1"
              >
                <Badge
                  variant={entry.daysLeft <= 7 ? 'destructive' : 'secondary'}
                >
                  {entry.daysLeft} day(s) left
                </Badge>
                <span>{entry.label}</span>
                <span className={MUTED}>due day {entry.dueDay}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Fruit lots">
        {lots.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>No fruit lots in the records.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {lots.map((lot) => (
              <div key={lot.id} className="rounded border p-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-xs">{lot.id}</span>
                  {lot.grade === undefined ? null : (
                    <Badge variant="outline">{lot.grade}</Badge>
                  )}
                </div>
                <dl className="mt-1 flex flex-wrap gap-x-3 text-[11px]">
                  <Meta label="Product" value={lot.productId ?? '—'} />
                  <Meta
                    label="Quantity"
                    value={
                      lot.quantity === undefined
                        ? '—'
                        : `${lot.quantity}${lot.unit === undefined ? '' : ` ${lot.unit}`}`
                    }
                  />
                  <Meta
                    label="Value"
                    value={
                      lot.valueCents === undefined ? '—' : money(lot.valueCents)
                    }
                  />
                </dl>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="Not bearing yet">
        {notBearing.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>
            No block is reported as not bearing.
          </p>
        ) : (
          <ul className="space-y-1 text-xs">
            {notBearing.map(({ block, key, plan }) => (
              <li key={key} className="rounded border p-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{block.kind}</Badge>
                  <span className="font-mono">{block.id}</span>
                  {block.label === undefined ? null : (
                    <span className={MUTED}>{block.label}</span>
                  )}
                </div>
                <p className="mt-0.5 text-warning">
                  {plan.lines.find((line) => line.label === 'Bearing')?.value ??
                    'Not bearing'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Phenology strip">
        {windows.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>No bloom or harvest windows yet.</p>
        ) : (
          <ol
            className="flex flex-wrap gap-1.5"
            aria-label="Bloom and harvest windows in calendar order"
          >
            {windows.map((entry) => (
              <li
                key={`${entry.id}:${entry.label}`}
                className="rounded border px-2 py-1 text-xs"
              >
                <span className="tabular-nums">
                  Day {entry.start}
                  {entry.end === undefined ? '' : `–${entry.end}`}
                </span>{' '}
                <span className="font-mono">{entry.id}</span>{' '}
                <span className={MUTED}>{entry.label}</span>
              </li>
            ))}
          </ol>
        )}
      </Panel>

      <Panel title="Quick actions">
        <div className="flex flex-wrap gap-1.5">
          {quick.map((action) => (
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
          {quick.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>No perennial actions now.</p>
          ) : null}
        </div>
      </Panel>
    </div>
  );
}
