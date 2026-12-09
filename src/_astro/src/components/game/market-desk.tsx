import { useState } from 'react';
import type { EntityRecordView, TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format.ts';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

const MARKET_KIND =
  /contract|position|option|ticket|settlement|buyer|listing|market/i;
const MARKET_TOOL =
  /market|sell|buy|price|contract|futures|option|hta|elevator|delivery|auction|settle|ticket/i;
const HINT_KEY = /reputation|standing|capacity|basis/i;
const SELL_KEY = /^(product|product_id|item|productId)$/;
const CLOSED = /settled|defaulted|closed|paid/i;
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';
const ROW = 'flex flex-wrap items-baseline gap-2 tabular-nums';
const TABLE_ROW = 'border-t border-border/50 [&>td]:py-1';
type Fact = string | number | boolean;
type LabelledFact = { readonly label: string; readonly value: Fact };
type Stock = { quantity: number; unit: string; valueCents: number };
type Selection = { kind: string; id: string };

function formatValue(key: string, value: Fact): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents/i.test(key)) return money(value);
  const rounded = Math.round(value * 100) / 100;
  return /pct|percent/i.test(key) ? `${rounded}%` : String(rounded);
}

function prefillFor(
  action: GameActionView,
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const snake = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [`${record.kind}_id`, `${record.kind}Id`, `${snake}_id`];
  candidates.push(`${snake}Id`, 'contract_id', 'product_id', 'ticket_id');
  const key = action.propertyKeys.find((entry) => candidates.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function Facts({
  title,
  entries,
}: {
  title: string;
  entries: readonly LabelledFact[];
}) {
  return (
    <div>
      <h4 className={HEADING}>{title}</h4>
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
    </div>
  );
}

function stockByProduct(context: TurnContext): Map<string, Stock> {
  const stock = new Map<string, Stock>();
  for (const raw of context.inventory) {
    const record = asRecord(raw);
    const id = record['productId'];
    if (typeof id !== 'string') continue;
    const prev = stock.get(id);
    const unit = typeof record['unit'] === 'string' ? record['unit'] : 'unit';
    const qty = typeof record['quantity'] === 'number' ? record['quantity'] : 0;
    const val =
      typeof record['valueCents'] === 'number' ? record['valueCents'] : 0;
    stock.set(id, {
      quantity: (prev?.quantity ?? 0) + qty,
      unit:
        prev === undefined || prev.unit === unit
          ? unit
          : `${prev.unit}/${unit}`,
      valueCents: (prev?.valueCents ?? 0) + val,
    });
  }
  return stock;
}

function settlementEstimate(
  fields: readonly LabelledFact[],
): { quantity: number; priceCents: number } | undefined {
  const numberFor = (pattern: RegExp): number | undefined => {
    for (const entry of fields) {
      if (typeof entry.value === 'number' && pattern.test(entry.label)) {
        return entry.value;
      }
    }
    return undefined;
  };
  const quantity =
    numberFor(/^quantity$/i) ?? numberFor(/quantity|qty|bushels/i);
  const priceCents = numberFor(/(price|basis).*cents|cents.*(price|basis)/i);
  if (quantity === undefined || priceCents === undefined) return undefined;
  return { quantity, priceCents };
}

function groupByKind(
  records: readonly EntityRecordView[],
): [string, EntityRecordView[]][] {
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of records) {
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  return [...grouped.entries()].sort(([left], [right]) =>
    left.localeCompare(right),
  );
}

function unsettled(records: readonly EntityRecordView[], kind: RegExp) {
  return records.filter(
    (r) =>
      kind.test(r.kind) && !CLOSED.test(String(r.fields?.['status'] ?? '')),
  ).length;
}

function Change({ cents }: { cents: number | undefined }) {
  if (cents === undefined) return <span className={MUTED}>flat</span>;
  const tone = cents >= 0 ? 'text-success' : 'text-destructive';
  return (
    <span title="Change vs base price" className={tone}>
      {`${cents >= 0 ? '+' : ''}${money(cents)}`}
    </span>
  );
}

export function MarketDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Selection>();
  const stock = stockByProduct(context);
  const prices = context.marketPrices ?? [];
  const records = context.records.filter((record) =>
    MARKET_KIND.test(record.kind),
  );
  const selectedRecord = records.find(
    (record) => record.kind === selected?.kind && record.id === selected?.id,
  );
  const needle = query.trim().toLowerCase();
  const matches = (record: EntityRecordView) =>
    needle === '' ||
    record.id.toLowerCase().includes(needle) ||
    record.kind.toLowerCase().includes(needle) ||
    (record.label ?? '').toLowerCase().includes(needle);
  const groups = groupByKind(records.filter(matches));
  const sellAction = actions.find((action) => /sell/i.test(action.toolName));
  const sellKey = sellAction?.propertyKeys.find((key) => SELL_KEY.test(key));
  const onSell =
    sellAction === undefined || sellKey === undefined
      ? undefined
      : (productId: string) =>
          onOpenAction(sellAction.id, { [sellKey]: productId });
  const quickActions = actions
    .filter((action) =>
      MARKET_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 16);
  const inventoryValueCents = [...stock.values()].reduce(
    (t, l) => t + l.valueCents,
    0,
  );
  const fieldEntries: LabelledFact[] = Object.entries(
    selectedRecord?.fields ?? {},
  ).map(([label, value]) => ({ label, value }));
  const liveEntries: LabelledFact[] =
    selectedRecord === undefined ? [] : liveMetricsFor(selectedRecord, context);
  const hintEntries = [...fieldEntries, ...liveEntries].filter((entry) =>
    HINT_KEY.test(entry.label),
  );
  const estimate =
    selectedRecord !== undefined && /contract|ticket/i.test(selectedRecord.kind)
      ? settlementEstimate(fieldEntries)
      : undefined;
  const countKind = (pattern: RegExp) =>
    records.filter((record) => pattern.test(record.kind)).length;
  const chips = [
    ['Commodities', String(prices.length)],
    ['Inventory value', money(inventoryValueCents)],
    ['Open contracts', String(unsettled(records, /contract/i))],
    ['Positions / options', String(countKind(/position|option/i))],
    ['Tickets awaiting settlement', String(unsettled(records, /ticket/i))],
  ];
  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center gap-2">
        {chips.map(([label, value]) => (
          <Badge
            key={label}
            variant="outline"
            className="h-auto gap-1.5 px-2.5 py-1 font-normal"
          >
            <span className={MUTED}>{label}</span>
            <span className="font-medium tabular-nums">{value}</span>
          </Badge>
        ))}
      </header>
      <div className="grid gap-3 lg:grid-cols-2">
        <Card size="sm">
          <CardContent className="space-y-2">
            <h2 className="text-sm font-medium">Price board</h2>
            <ul
              aria-label="Commodity prices"
              className="max-h-80 space-y-1 overflow-auto pr-1 text-xs"
            >
              {prices.map((price) => {
                const lot = stock.get(price.productId);
                return (
                  <li key={price.productId} className={ROW}>
                    <span className="font-mono">{price.productId}</span>
                    <span>{money(price.priceCents)}</span>
                    <Change cents={price.changeCents} />
                    {lot === undefined ? null : (
                      <span className={MUTED}>
                        {lot.quantity} {lot.unit} · {money(lot.valueCents)}
                      </span>
                    )}
                    {lot === undefined || onSell === undefined ? null : (
                      <Button
                        size="xs"
                        className="ml-auto"
                        aria-label={`Sell ${price.productId}`}
                        onClick={() => onSell(price.productId)}
                      >
                        Sell
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="space-y-2">
            <h2 className="text-sm font-medium">Inventory</h2>
            <div className="max-h-80 overflow-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className={`text-left ${MUTED}`}>
                    <th scope="col">Product</th>
                    <th scope="col">Quantity</th>
                    <th scope="col">Unit</th>
                    <th scope="col">Value</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {[...stock.entries()].map(([productId, lot]) => (
                    <tr key={productId} className={TABLE_ROW}>
                      <td className="font-mono">{productId}</td>
                      <td className="text-right">{lot.quantity}</td>
                      <td className={MUTED}>{lot.unit}</td>
                      <td className="text-right">{money(lot.valueCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Card size="sm">
          <CardContent className="space-y-2">
            <h2 className="text-sm font-medium">Market records</h2>
            <Input
              aria-label="Search market records"
              placeholder="Search contracts, positions, tickets…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div className="max-h-96 space-y-3 overflow-auto pr-1">
              {groups.map(([kind, entries]) => (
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
                            onClick={() =>
                              setSelected({ kind: record.kind, id: record.id })
                            }
                            className={`${ROW} w-full rounded px-2 py-1 text-left text-xs hover:bg-muted ${active ? 'bg-muted' : ''}`}
                          >
                            <span className="font-mono">{record.id}</span>
                            {record.label === undefined ? null : (
                              <span className={MUTED}>{record.label}</span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="space-y-3">
            <h2 className="text-sm font-medium">Record details</h2>
            {selectedRecord === undefined ? (
              <p className={`text-sm ${MUTED}`}>
                Select a market record to inspect.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{selectedRecord.kind}</Badge>
                  <span className="font-mono text-sm">{selectedRecord.id}</span>
                  {selectedRecord.label === undefined ? null : (
                    <span className={MUTED}>{selectedRecord.label}</span>
                  )}
                  <Button
                    size="sm"
                    className="ml-auto"
                    aria-label={`Copy id ${selectedRecord.id}`}
                    onClick={() =>
                      void navigator.clipboard?.writeText(selectedRecord.id)
                    }
                  >
                    Copy id
                  </Button>
                </div>
                <Facts title="Record fields" entries={fieldEntries} />
                <Facts title="Live status" entries={liveEntries} />
                {estimate === undefined ? null : (
                  <div>
                    <h4 className={HEADING}>Settlement preview</h4>
                    <p className="text-xs">
                      Gross estimate:{' '}
                      <span className="font-medium tabular-nums">
                        {money(estimate.quantity * estimate.priceCents)}
                      </span>{' '}
                      ({estimate.quantity} × {money(estimate.priceCents)}).
                      Final settlement comes from the engine.
                    </p>
                  </div>
                )}
                {hintEntries.length === 0 ? null : (
                  <Facts title="Buyer & standing hints" entries={hintEntries} />
                )}
              </>
            )}
            <div className="border-t pt-3">
              <h3 className={HEADING}>Quick actions</h3>
              <div className="flex flex-wrap gap-1.5">
                {quickActions.map((action) => (
                  <Button
                    key={action.id}
                    size="sm"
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
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
