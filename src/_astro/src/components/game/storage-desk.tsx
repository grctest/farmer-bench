import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { storageDesk } from '@/game/desk-views';
import { asRecord } from '@/game/format.ts';
import {
  lotQualityToneClass,
  type StorageClass,
  storageGuidance,
  storageLotPassport,
} from '@/game/lot-quality';
import { liveMetricsFor } from '@/game/record-context';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

const STORAGE_KIND = /lot|bin|structure|receipt|dryer|inventory|warehouse/i;
const STORAGE_TOOL =
  /storage|store|bin|silo|lot|warehouse|dry|grain|haul|logistics/i;
const SAFE_MOISTURE_PCT = 15.5;
const HOT_TEMPERATURE_C = 30;
const LABEL =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

type Fact = string | number | boolean;
type FactMap = Readonly<Record<string, Fact>>;
type HintRow = { readonly label: string; readonly value: Fact };
const copyId = (id: string) => void navigator.clipboard?.writeText(id);

function formatValue(key: string, value: Fact): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  if (/pct|percent|moisture/i.test(key)) return `${value}%`;
  if (/temp/i.test(key)) return `${value} °C`;
  return String(value);
}

function factValue(facts: FactMap, keys: readonly string[]) {
  for (const key of keys) {
    const value = facts[key];
    if (value !== undefined) return value;
  }
  return undefined;
}

function numeric(value: Fact | undefined): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [`${base}_id`, `${base}Id`, 'lot_id', 'structure_id'];
  const key = action.propertyKeys.find((entry) => candidates.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function FieldList({ entries }: { entries: readonly HintRow[] }) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry) => (
        <div key={entry.label} className="contents">
          <dt className={MUTED}>{titleCase(entry.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function LotPassportPanel({
  lots,
}: {
  lots: NonNullable<ReturnType<typeof storageDesk>>['lots'];
}) {
  const [openLot, setOpenLot] = useState<string>();
  if (lots.length === 0) {
    return <p className={`text-sm ${MUTED}`}>No grain lots are in storage.</p>;
  }
  return (
    <div className="space-y-1">
      <ul className="max-h-64 space-y-1 overflow-auto pr-1">
        {lots.map((lot) => {
          const passport = storageLotPassport(lot);
          const open = openLot === lot.lotId;
          return (
            <li key={lot.lotId} className="rounded border text-xs">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenLot(open ? undefined : lot.lotId)}
                className="flex w-full flex-wrap items-baseline gap-2 px-2 py-1 text-left hover:bg-muted"
              >
                <span className="font-mono">{lot.lotId}</span>
                <span className={MUTED}>{lot.productId}</span>
                {passport.flags.length === 0 ? null : (
                  <Badge variant="secondary" className="ml-auto">
                    {passport.flags.length} flag
                    {passport.flags.length === 1 ? '' : 's'}
                  </Badge>
                )}
              </button>
              {open ? (
                <div className="space-y-1 border-t px-2 py-1">
                  <dl className="grid grid-cols-2 gap-x-3">
                    {passport.rows.map((row) => (
                      <div key={row.label} className="contents">
                        <dt className={MUTED}>{row.label}</dt>
                        <dd
                          className={`text-right tabular-nums ${lotQualityToneClass(row.tone)}`}
                        >
                          {row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  {passport.flags.map((flag) => (
                    <p key={flag} className="text-destructive">
                      {flag}
                    </p>
                  ))}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const STORAGE_CLASS_LABEL: Readonly<Record<StorageClass, string>> = {
  grain: 'grain',
  forage: 'forage / hay',
  root: 'root crop',
  flower: 'cut flowers',
  'livestock-product': 'livestock product',
  other: 'general lot',
};

function StorageHints({ facts }: { facts: FactMap }) {
  const product = factValue(facts, ['productId', 'product']);
  const quantity = factValue(facts, ['quantity']);
  const unit = factValue(facts, ['unit']);
  const valueCents = factValue(facts, ['valueCents']);
  const moisture = factValue(facts, ['moisturePct', 'moisture']);
  const temperature = factValue(facts, ['grainTemperatureC', 'temperature']);
  const grade = factValue(facts, ['grade']);
  const structure = factValue(facts, ['storageStructureId', 'structureId']);
  const hours = numeric(factValue(facts, ['wetHoldingHours']));
  const limit = numeric(factValue(facts, ['wetHoldingLimitHours']));
  const hold = factValue(facts, ['hold', 'onHold', 'held', 'holdReason']);
  const guidance = storageGuidance({
    lotId: typeof facts['lotId'] === 'string' ? facts['lotId'] : 'lot',
    productId: typeof product === 'string' ? product : 'unknown',
    unit: typeof unit === 'string' ? unit : undefined,
    moisturePct: numeric(moisture) ?? null,
    holdingTempC: numeric(temperature) ?? null,
    storability: numeric(factValue(facts, ['storability'])) ?? null,
    grade: typeof grade === 'string' ? grade : null,
  });

  const rows: HintRow[] = [];
  const add = (label: string, value: Fact | undefined) => {
    if (value !== undefined) rows.push({ label, value });
  };
  add('Product', product);
  add('Quantity', quantity);
  add('Unit', unit);
  add('Value', typeof valueCents === 'number' ? money(valueCents) : valueCents);
  add('Moisture', moisture);
  add('Temperature', temperature);
  add('Grade', grade);
  add('Structure', structure);

  const moisturePct = numeric(moisture);
  const temperatureC = numeric(temperature);
  const heating =
    (moisturePct ?? 0) > 20 && (temperatureC ?? 0) > 20 && (hours ?? 0) > 24;
  const flags: { alert: boolean; text: string }[] = [];
  const flag = (alert: boolean, text: string) => flags.push({ alert, text });
  const wet = moisturePct !== undefined && moisturePct > SAFE_MOISTURE_PCT;
  const hot = temperatureC !== undefined && temperatureC > HOT_TEMPERATURE_C;
  const over = hours !== undefined && limit !== undefined && hours >= limit;
  const held = hold === true || (typeof hold === 'string' && hold.length > 0);
  const badGrade = typeof grade === 'string' && /hold|reject/i.test(grade);
  if (wet) flag(true, `Wet: ${moisturePct}% moisture; dry or aerate.`);
  if (hot) flag(true, `Hot: ${temperatureC} °C; aerate to cool.`);
  if (heating) flag(true, 'Heating risk: aerate or dry now.');
  if (over) flag(true, `Hold: ${hours}h of ${limit}h limit.`);
  if (held) flag(true, `Hold: ${typeof hold === 'string' ? hold : 'held'}.`);
  if (badGrade) flag(true, `Hold: grade "${grade}".`);
  if (flags.length === 0) flag(false, 'Wet, heat and hold checks normal.');

  return (
    <div>
      <h4 className={LABEL}>Storage hints</h4>
      <p className="text-xs">
        <span className={MUTED}>applies to: </span>
        <span className="font-medium">
          {STORAGE_CLASS_LABEL[guidance.className]}
        </span>
      </p>
      {guidance.curing === undefined ? null : (
        <p className="text-xs">
          <span className="font-medium">Curing: </span>
          {guidance.curing}
        </p>
      )}
      {guidance.drying === undefined ? null : (
        <p className="text-xs">
          <span className="font-medium">Drying: </span>
          {guidance.drying}
        </p>
      )}
      {guidance.risks.length === 0 ? null : (
        <ul className="mt-1 space-y-0.5 text-xs text-destructive">
          {guidance.risks.map((risk) => (
            <li key={risk}>{risk}</li>
          ))}
        </ul>
      )}
      {guidance.actionHint === undefined ? null : (
        <p className={`mt-1 text-xs ${MUTED}`}>{guidance.actionHint}</p>
      )}
      <FieldList entries={rows} />
      <ul className="mt-2 space-y-0.5 text-xs">
        {flags.map((entry) => (
          <li
            key={entry.text}
            className={entry.alert ? 'text-destructive' : MUTED}
          >
            {entry.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function StorageDesk({
  context,
  actions,
  onOpenAction: open,
}: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const storage = storageDesk(context);
  const storageRecords = context.records.filter((record) =>
    STORAGE_KIND.test(record.kind),
  );
  const productIds = new Set<string>();
  let totalValueCents = 0;
  for (const raw of context.inventory) {
    const entry = asRecord(raw);
    const productId = entry['productId'];
    const valueCents = entry['valueCents'];
    if (typeof productId === 'string') productIds.add(productId);
    if (typeof valueCents === 'number') totalValueCents += valueCents;
  }
  const count = (pattern: RegExp) =>
    storageRecords.filter((record) => pattern.test(record.kind)).length;
  const structureCount = count(/structure|silo|warehouse/i);
  const dryerBinCount = count(/dryer|bin/i);
  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of storageRecords) {
    const hay = `${record.kind} ${record.id} ${record.label ?? ''}`;
    if (!hay.toLowerCase().includes(needle)) continue;
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const isActive = (record: EntityRecordView) =>
    selected?.kind === record.kind && selected.id === record.id;

  const fields = Object.entries(selected?.fields ?? {}) as [string, Fact][];
  const fieldRows = fields.map(([label, value]) => ({ label, value }));
  const liveMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const facts: Record<string, Fact> = {};
  for (const { label, value } of liveMetrics) facts[label] = value;
  for (const [key, value] of fields) facts[key] ??= value;
  const isLot = selected !== undefined && /lot|inventory/i.test(selected.kind);
  const quickActions = actions
    .filter((action) =>
      STORAGE_TOOL.test(`${action.toolName} ${action.description}`),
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
        <Badge variant="secondary">Products: {productIds.size}</Badge>
        <Badge variant="secondary">Value: {money(totalValueCents)}</Badge>
        <Badge variant="secondary">Structures: {structureCount}</Badge>
        <Badge variant="secondary">Dryers / bins: {dryerBinCount}</Badge>
      </div>
      {storage === undefined ? null : (
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Storage status</CardTitle>
            {storage.note === undefined ? null : (
              <p className={`text-xs ${MUTED}`}>{storage.note}</p>
            )}
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {storage.structures.slice(0, 6).map((structure) => {
                const usedPct =
                  structure.capacity <= 0
                    ? 0
                    : Math.min(
                        100,
                        Math.round((structure.used / structure.capacity) * 100),
                      );
                return (
                  <div
                    key={structure.id}
                    className="space-y-1 rounded border p-2 text-xs"
                  >
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-mono">{structure.id}</span>
                      <span className={MUTED}>{structure.name}</span>
                      <span className="ml-auto tabular-nums">
                        {structure.free} {structure.capacityUnit} free
                      </span>
                    </div>
                    <MetricGauge
                      label="Capacity used"
                      value={usedPct}
                      tone={usedPct >= 90 ? 'warning' : 'default'}
                    />
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className={MUTED}>
                        Condition {structure.condition}
                      </span>
                      {structure.riskSummary?.heating === true ? (
                        <Badge variant="destructive">heating</Badge>
                      ) : null}
                      {structure.riskSummary?.wetHolding === true ? (
                        <Badge variant="secondary">wet holding</Badge>
                      ) : null}
                      {structure.riskSummary?.sampleGradeSuspected === true ? (
                        <Badge variant="outline">sample grade?</Badge>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
            <div>
              <h4 className={LABEL}>Lot passport</h4>
              <LotPassportPanel lots={storage.lots} />
            </div>
            {(storage.alerts ?? []).length === 0 ? null : (
              <ul className="space-y-0.5 text-xs text-destructive">
                {storage.alerts?.map((alert) => (
                  <li key={alert.id}>
                    {alert.code}: {alert.message}
                  </li>
                ))}
              </ul>
            )}
            {storage.lots.filter(
              (lot) =>
                lot.holdingWindowExceeded === true ||
                lot.siloHeatingRisk === true ||
                lot.sampleGradeSuspected === true ||
                (lot.wetHoldingHours ?? 0) > 0,
            ).length === 0 ? null : (
              <div className="overflow-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className={`text-left ${MUTED}`}>
                      <th scope="col">Lot</th>
                      <th scope="col">Product</th>
                      <th scope="col" className="text-right">
                        Qty
                      </th>
                      <th scope="col" className="text-right">
                        Moisture
                      </th>
                      <th scope="col" className="text-right">
                        Held
                      </th>
                      <th scope="col">Risk</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {storage.lots
                      .filter(
                        (lot) =>
                          lot.holdingWindowExceeded === true ||
                          lot.siloHeatingRisk === true ||
                          lot.sampleGradeSuspected === true ||
                          (lot.wetHoldingHours ?? 0) > 0,
                      )
                      .slice(0, 20)
                      .map((lot) => (
                        <tr key={lot.lotId} className="border-t">
                          <td className="font-mono">{lot.lotId}</td>
                          <td>{lot.productId}</td>
                          <td className="text-right">
                            {lot.quantity} {lot.unit}
                          </td>
                          <td className="text-right">
                            {lot.moisturePct === undefined ||
                            lot.moisturePct === null
                              ? '—'
                              : `${lot.moisturePct}%`}
                          </td>
                          <td className="text-right">
                            {lot.elapsedHoldingDays ?? 0}d
                            {lot.holdingWindowDays === undefined
                              ? ''
                              : ` / ${lot.holdingWindowDays}d`}
                          </td>
                          <td>
                            {lot.holdingWindowExceeded === true
                              ? 'window exceeded '
                              : ''}
                            {lot.siloHeatingRisk === true ? 'heating ' : ''}
                            {lot.sampleGradeSuspected === true
                              ? 'sample grade '
                              : ''}
                            {(lot.wetHoldingHours ?? 0) > 0
                              ? `${lot.wetHoldingHours}h wet`
                              : ''}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Storage records</CardTitle>
            <Input
              aria-label="Search storage records"
              placeholder="Search lots, bins, dryers…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${MUTED}`}>
                No storage records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <div key={kind}>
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
                            className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                          >
                            <span className="font-mono">{record.id}</span>
                            <span className={MUTED}>{record.label}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <CardTitle>Record details</CardTitle>
            {selected === undefined ? (
              <p className={`text-sm ${MUTED}`}>Select a record on the left.</p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{selected.kind}</Badge>
                  <span className="font-mono text-sm">{selected.id}</span>
                  <Button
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
                {liveMetrics.length === 0 ? null : (
                  <div>
                    <h4 className={LABEL}>Live status</h4>
                    <FieldList entries={liveMetrics} />
                  </div>
                )}
                {isLot ? <StorageHints facts={facts} /> : null}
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
              No storage actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
