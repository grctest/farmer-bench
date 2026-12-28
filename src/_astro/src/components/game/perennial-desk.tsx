import { type ReactNode, useState } from 'react';
import type { EntityRecordView, TurnContext } from '@/api/types.ts';
import { MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format.ts';
import {
  blockChoices,
  blockPlan,
  type CareWindowReadout,
  careWindowReadout,
  fruitLots,
  vintageTimeline,
  windowAlerts,
} from '@/game/perennial-plan';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { WorkWindowStrip } from './work-window-strip';

// @lat: [[web-client#Web client#Components#Perennial desk]]
const KIND = /perennial|orchard|vineyard|block|stand|tree|vine|strawberry/i;
const TOOL = /perennial|prune|thin|harvest|orchard|vineyard|trellis|bloom/i;
const BLOCKISH = /apple|grape|peach|cherry|strawberry|perennial|orchard|vine/i;
const MUTED = 'text-muted-foreground';
const HEAD =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';

function careActionLabel(
  base: string,
  window: CareWindowReadout | undefined,
): string {
  if (window === undefined) return base;
  if (!window.open) {
    return window.due && window.nextOpenDay !== null
      ? `${base} · opens day ${window.nextOpenDay}`
      : base;
  }
  return window.due ? `${base} · window open` : `${base} · done`;
}

function careActionReason(
  window: CareWindowReadout | undefined,
  kind: 'prune' | 'thin',
  yearIndex: number | undefined,
): string | undefined {
  if (window === undefined) return undefined;
  if (!window.open) {
    const when =
      window.nextOpenDay === null
        ? 'the window is closed'
        : window.nextOpenYearIndex > (yearIndex ?? 0)
          ? `opens day ${window.nextOpenDay} next year`
          : `opens day ${window.nextOpenDay}`;
    return `Care window closed (days ${window.startDay}-${window.endDay}); ${kind} ${when}.`;
  }
  if (!window.due) {
    return kind === 'prune'
      ? 'Already pruned this dormant season.'
      : 'Already thinned this crop year.';
  }
  return undefined;
}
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
  return /pct|percent/i.test(key) ? `${n}%` : String(n);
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

/** Perennial tools take field_id, so a block card prefills its field. */
function prefillBlock(
  a: GameActionView,
  fieldId: string | undefined,
): Record<string, unknown> {
  if (fieldId === undefined) return {};
  const key = ['field_id', 'fieldId'].find((entry) =>
    a.propertyKeys.includes(entry),
  );
  return key === undefined ? {} : { [key]: fieldId };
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
  const blockPlans = blockChoices(context.records, context.fields).map(
    (block) => ({
      block,
      key: `${block.kind}:${block.id}`,
      plan: blockPlan(block, currentDay),
    }),
  );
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
  const careChips = Object.entries(selected?.fields ?? {}).filter(([key]) =>
    /prune|thin/i.test(key),
  );
  const vintages = vintageTimeline(context.records);
  const lots = fruitLots(context.records);
  const careWindows = windowAlerts(context.records, currentDay);
  const offerings = context.desks?.catalogues?.agritourismOfferings ?? [];
  const perennialProfiles = context.desks?.catalogues?.perennialCrops ?? [];
  const fastBearing = [...perennialProfiles].sort(
    (left, right) => left.bearingAgeYears - right.bearingAgeYears,
  )[0];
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
                      <span className="font-mono" title={record.id}>
                        {record.label ?? record.id}
                      </span>
                      {record.label === undefined ? null : (
                        <span className={MUTED}>{record.id}</span>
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
                <span className="font-mono text-sm" title={selected.id}>
                  {selected.label ?? selected.id}
                </span>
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
              {selected.fields['provisional'] === true ? (
                <div
                  role="note"
                  className="rounded border border-warning/50 bg-warning/10 p-1.5 text-xs"
                >
                  <p className="font-medium">Provisional estimate</p>
                  <p className={MUTED}>
                    {typeof selected.fields['provisionalLimitation'] ===
                    'string'
                      ? selected.fields['provisionalLimitation']
                      : 'Bearing year, yield and price are plan estimates, not a sourced variety trial.'}
                    {typeof selected.fields['provisionalHaircutPct'] ===
                    'number'
                      ? ` The carried value includes a ${selected.fields['provisionalHaircutPct']}% provisional haircut.`
                      : ''}
                  </p>
                </div>
              ) : null}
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
                {vintages.slice(-4).map((row, index) => (
                  <tr
                    key={`${row.year}-${index}`}
                    className="border-b border-border/50"
                  >
                    <th scope="row" className="py-1 text-left font-normal">
                      {row.year}
                    </th>
                    <td className="py-1">
                      {titleCase(row.status)}
                      {row.advisory === true ? (
                        <>
                          {' '}
                          <Badge variant="outline">Advisory</Badge>
                        </>
                      ) : null}
                    </td>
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
              <li key={entry.id} className="space-y-1 rounded border px-2 py-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <Badge
                    variant={
                      entry.open || entry.daysLeft <= 7
                        ? 'destructive'
                        : 'secondary'
                    }
                  >
                    {entry.open
                      ? `${entry.daysLeft} day(s) to close`
                      : `${entry.daysLeft} day(s) left`}
                  </Badge>
                  <span>{entry.label}</span>
                  {entry.earliest === true ? (
                    <Badge variant="destructive">next window</Badge>
                  ) : null}
                  <span className={MUTED}>due day {entry.dueDay}</span>
                  {entry.daysLate === 0 ? null : (
                    <span className="text-destructive">
                      {entry.daysLate} day(s) late
                    </span>
                  )}
                </div>
                <WorkWindowStrip
                  id={entry.id}
                  kind={entry.window}
                  label={entry.label}
                  startDay={entry.startDay ?? entry.dueDay}
                  endDay={entry.dueDay}
                  currentDay={currentDay}
                />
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
                  {lot.provisional === true ? (
                    <Badge variant="outline">provisional</Badge>
                  ) : null}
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
                  <Meta
                    label="Unhaircut"
                    value={
                      lot.unhaircutValueCents === undefined
                        ? '—'
                        : money(lot.unhaircutValueCents)
                    }
                  />
                  <Meta
                    label="Haircut"
                    value={
                      lot.haircutPct === undefined
                        ? '—'
                        : `${lot.haircutPct}%`
                    }
                  />
                </dl>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="Block hub">
        {blockPlans.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>
            No perennial block reported. Establish one to start an orchard,
            vineyard or strawberry stand.{' '}
            {fastBearing === undefined
              ? 'Each block publishes its own next harvest year.'
              : `${fastBearing.label} is fast-bearing (bears in year ${fastBearing.bearingAgeYears}), while the slower blocks bear later; each block publishes its next harvest year.`}{' '}
            Establishment is a multi-year horizon, so a short run may end
            before it pays back.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {blockPlans.map(({ block, key, plan }) => {
              const fieldId =
                typeof block.fields['fieldId'] === 'string'
                  ? block.fields['fieldId']
                  : block.kind === 'perennialBlock'
                    ? block.id
                    : undefined;
              const bearingLine = plan.lines.find(
                (line) => line.label === 'Bearing',
              );
              const bearing =
                bearingLine !== undefined &&
                bearingLine.value.startsWith('Bearing');
              const byTool = (tool: string, pattern: RegExp) =>
                actions.find((action) => action.toolName === tool) ??
                actions.find((action) =>
                  pattern.test(`${action.toolName} ${action.label}`),
                );
              const harvest = byTool(
                'harvest_perennial_block',
                /harvest/i,
              );
              const prune = byTool('prune_perennial_block', /prune/i);
              const thin = byTool('thin_perennial_fruit', /thin/i);
              const pruneWindow = careWindowReadout(block, 'prune');
              const thinWindow = careWindowReadout(block, 'thin');
              const blockAction = (
                action: GameActionView | undefined,
                label: string,
                disabledReason?: string,
              ) =>
                action === undefined ? null : (
                  <Button
                    key={action.id}
                    size="sm"
                    variant="outline"
                    disabled={!action.available || disabledReason !== undefined}
                    title={
                      disabledReason ?? action.reason ?? action.description
                    }
                    onClick={() =>
                      onOpenAction(action.id, prefillBlock(action, fieldId))
                    }
                  >
                    {label}
                  </Button>
                );
              return (
                <div key={key} className="rounded border p-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline">
                      {block.kind === 'perennialBlock'
                        ? 'block'
                        : titleCase(block.kind)}
                    </Badge>
                    <span className="font-mono font-semibold" title={block.id}>
                      {block.label ?? block.id}
                    </span>
                    {block.label === undefined ? null : (
                      <span className={MUTED}>{block.id}</span>
                    )}
                  </div>
                  <dl className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5">
                    {plan.lines
                      .filter((line) => line.label !== 'Block')
                      .map((line, index) => (
                        <div
                          key={`${line.label}-${index}`}
                          className="contents"
                        >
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
                  {plan.cropLoadPct === undefined ? null : (
                    <div className="mt-1">
                      <MetricGauge
                        label={`Crop load${
                          plan.cropLoadTargetPct === undefined
                            ? ''
                            : ` · target ${plan.cropLoadTargetPct}%`
                        }`}
                        value={plan.cropLoadPct}
                        max={Math.max(
                          plan.cropLoadPct,
                          plan.cropLoadTargetPct ?? 0,
                          100,
                        )}
                        unit="%"
                        tone={
                          plan.cropLoadTargetPct !== undefined &&
                          plan.cropLoadPct > plan.cropLoadTargetPct
                            ? 'warning'
                            : 'default'
                        }
                      />
                    </div>
                  )}
                  {plan.warnings.length === 0 ? null : (
                    <ul className="mt-1 space-y-0.5">
                      {plan.warnings.map((warning) => (
                        <li key={warning} className="text-warning">
                          • {warning}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-1 flex flex-wrap gap-1">
                    {blockAction(
                      prune,
                      careActionLabel('Prune', pruneWindow),
                      careActionReason(
                        pruneWindow,
                        'prune',
                        context.session.yearIndex,
                      ),
                    )}
                    {blockAction(
                      thin,
                      careActionLabel('Thin', thinWindow),
                      careActionReason(
                        thinWindow,
                        'thin',
                        context.session.yearIndex,
                      ),
                    )}
                    {blockAction(
                      harvest,
                      'Harvest',
                      bearing
                        ? undefined
                        : `${bearingLine?.value ?? 'Not bearing yet'} - the run may end before this block bears; the payback alert names the horizon.`,
                    )}
                  </div>
                </div>
              );
            })}
          </div>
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

      <Panel title="Agritourism offerings">
        {offerings.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>
            No agritourism offerings are published for this run.
          </p>
        ) : (
          <ul className="space-y-1 text-xs">
            {offerings.map((offering) => (
              <li key={offering.id} className="space-y-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-medium">{offering.label}</span>
                  <span className="tabular-nums">
                    {money(offering.pricePerHeadCents)}/head
                  </span>
                  <span className={`tabular-nums ${MUTED}`}>
                    max {offering.maxHeadsPerDay} heads/day
                  </span>
                  <span className={`tabular-nums ${MUTED}`}>
                    day {offering.seasonStartDay}–{offering.seasonEndDay}
                  </span>
                  <span className={`tabular-nums ${MUTED}`}>
                    {offering.labourMinutesPerHead} min/head
                  </span>
                  {offering.standingDelta === 0 ? null : (
                    <span className="tabular-nums">
                      {offering.standingDelta > 0 ? '+' : ''}
                      {offering.standingDelta} standing
                    </span>
                  )}
                </div>
                <WorkWindowStrip
                  id={`offering-${offering.id}`}
                  kind="agritourism"
                  label={offering.label}
                  startDay={offering.seasonStartDay}
                  endDay={offering.seasonEndDay}
                  currentDay={currentDay}
                />
              </li>
            ))}
          </ul>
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
