import { useState } from 'react';
import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
} from 'react-window';
import type {
  EntityRecordView,
  MarketPriceView,
  TurnContext,
} from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { salesDesk } from '@/game/desk-views';
import { asRecord } from '@/game/format.ts';
import { GLOSSARY } from '@/game/glossary';
import { inputPriceSplitRows } from '@/game/input-price-split';
import {
  closeTrend,
  curveShape,
  type FuturesCurve,
  impliedCarry,
  type MarketClose,
  type PriceDirection,
  pricePosition,
  seasonalBand,
  seasonalBaseline,
  storeOrSell,
} from '@/game/market-teach';
import { liveMetricsFor } from '@/game/record-context';
import { grainMoistureGates } from '@/game/sale-estimate';
import { toolLabel } from '@/game/tool-labels';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import { receivablesByBuyer } from './buyer-card';
import { ContractBook } from './contract-book';
import type { DeskProps } from './desk-types';
import { GrainSaleWizard } from './grain-sale-wizard';
import {
  BuyerBoard,
  CustomHireBoard,
  EngineSlice,
  FuturesCurveBoard,
  MarketEventBoard,
  MarketingSignals,
  OptionChainBoard,
  PositionBook,
  SaleableLots,
  SettlementReceiptBoard,
  TypedReadout,
  useRowFocusScroll,
} from './market-depth';

// @lat: [[web-client#Web client#Components#Market desk]]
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
/** One dead-stock row, exactly as the sales desk projects it. */
type DisposalRow = NonNullable<
  NonNullable<ReturnType<typeof salesDesk>>['disposal']
>[number];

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

/** Catalog categories sold through the input market. */
const INPUT_CATEGORY =
  /seed|fertil|fuel|crop_protection|soil_amendment|feed|bedding|bee_supply|utility/i;

interface InputPriceRow {
  productId: string;
  name?: string;
  supplierId?: string;
  basePriceCents?: number;
  priceCents?: number;
  changeCents?: number;
  quantity?: number;
  unit?: string;
  valueCents?: number;
}

function numberOf(...values: unknown[]): number | undefined {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

/**
 * Input-market rows: the catalog's input products and their published list
 * prices, overlaid with a live market quote or record price when one exists
 * and with the farm's own stock. Nothing is re-quoted client-side.
 */
function inputPrices(context: TurnContext): InputPriceRow[] {
  const rows = new Map<string, InputPriceRow>();
  for (const raw of context.products) {
    const product = asRecord(raw);
    const idValue =
      product['productId'] ?? product['product_id'] ?? product['id'];
    const category = product['category'];
    if (typeof idValue !== 'string') continue;
    if (typeof category !== 'string' || !INPUT_CATEGORY.test(category)) {
      continue;
    }
    const row: InputPriceRow = { productId: idValue };
    if (typeof product['name'] === 'string') row.name = product['name'];
    if (typeof product['unit'] === 'string') row.unit = product['unit'];
    if (typeof product['supplierId'] === 'string') {
      row.supplierId = product['supplierId'];
    }
    const basePriceCents = numberOf(product['basePriceCents']);
    if (basePriceCents !== undefined) {
      row.basePriceCents = basePriceCents;
      row.priceCents = basePriceCents;
    }
    rows.set(idValue, row);
  }
  const ensure = (productId: string): InputPriceRow => {
    const prev = rows.get(productId);
    if (prev !== undefined) return prev;
    const row: InputPriceRow = { productId };
    rows.set(productId, row);
    return row;
  };
  for (const raw of context.marketPrices ?? []) {
    const price = asRecord(raw);
    const idValue = price['productId'] ?? price['product_id'] ?? price['id'];
    if (typeof idValue !== 'string' || !rows.has(idValue)) continue;
    const row = ensure(idValue);
    const priceCents = numberOf(
      price['priceCents'],
      price['price'],
      price['cents'],
    );
    if (priceCents !== undefined) row.priceCents = priceCents;
    const changeCents = numberOf(
      price['changeCents'],
      price['change'],
      price['deltaCents'],
    );
    if (changeCents !== undefined) row.changeCents = changeCents;
  }
  for (const raw of context.records) {
    const fields = asRecord(raw.fields);
    const idValue = fields['productId'] ?? fields['product_id'];
    if (typeof idValue !== 'string' || !rows.has(idValue)) continue;
    const row = ensure(idValue);
    if (row.priceCents === undefined) {
      const priceCents = numberOf(fields['priceCents'], fields['price']);
      if (priceCents !== undefined) row.priceCents = priceCents;
    }
    if (row.changeCents === undefined) {
      const changeCents = numberOf(fields['changeCents'], fields['change']);
      if (changeCents !== undefined) row.changeCents = changeCents;
    }
  }
  for (const raw of context.inventory) {
    const lot = asRecord(raw);
    const idValue = lot['productId'] ?? lot['product_id'];
    if (typeof idValue !== 'string') continue;
    const row = rows.get(idValue);
    if (row === undefined) continue;
    const quantity = numberOf(lot['quantity']);
    if (quantity !== undefined) row.quantity = (row.quantity ?? 0) + quantity;
    if (typeof lot['unit'] === 'string') row.unit = lot['unit'];
    const valueCents = numberOf(lot['valueCents']);
    if (valueCents !== undefined) {
      row.valueCents = (row.valueCents ?? 0) + valueCents;
    }
  }
  return [...rows.values()];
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
  if (cents === undefined) {
    return <span className={`text-[10px] ${MUTED}`}>no comparison</span>;
  }
  if (cents === 0) {
    return <span className={`text-[10px] ${MUTED}`}>flat vs base</span>;
  }
  const tone = cents > 0 ? 'text-success' : 'text-destructive';
  return (
    <span title="Change vs base price" className={tone}>
      {`${cents > 0 ? '▲ up' : '▼ down'} ${cents > 0 ? '+' : ''}${money(cents)} vs base`}
    </span>
  );
}

function directionTone(direction: PriceDirection): string {
  if (direction === 'up') return 'text-success';
  if (direction === 'down') return 'text-destructive';
  return MUTED;
}

function signedPercent(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return `${rounded >= 0 ? '+' : ''}${rounded}%`;
}

function CloseSparkline({
  points,
}: {
  points: readonly { readonly priceCents: number }[];
}) {
  if (points.length < 2) return null;
  const width = 120;
  const height = 24;
  const values = points.map((point) => point.priceCents);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const coords = points
    .map((point, index) => {
      const x = (index / (points.length - 1)) * width;
      const y = height - ((point.priceCents - min) / span) * (height - 2) - 1;
      return `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`;
    })
    .join(' ');
  const latest = points[points.length - 1]?.priceCents ?? 0;
  return (
    <svg
      role="img"
      aria-label={`Close history: ${points.length} points, ${money(min)} to ${money(max)}, latest ${money(latest)}`}
      width={width}
      height={height}
      className="shrink-0 text-muted-foreground"
    >
      <polyline
        points={coords}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
    </svg>
  );
}

type SeasonPriceRowProps = {
  prices: readonly MarketPriceView[];
  closes: readonly MarketClose[];
  productNames: ReadonlyMap<string, string>;
  currentYearIndex?: number;
};

function seasonPriceRowKey(index: number, data: SeasonPriceRowProps): string {
  return data.prices[index]?.productId ?? String(index);
}

function SeasonPriceRow({
  index,
  prices,
  closes,
  productNames,
  currentYearIndex,
  style,
  ariaAttributes,
}: RowComponentProps<SeasonPriceRowProps>) {
  const price = prices[index];
  if (price === undefined) return null;
  const position = pricePosition(
    price.priceCents,
    price.changeCents,
    price.basePriceCents,
  );
  const trend = closeTrend(closes, price.productId);
  const seasonal =
    price.day === undefined
      ? undefined
      : seasonalBaseline(
          closes,
          price.productId,
          price.day,
          currentYearIndex,
          price.priceCents,
        );
  const band =
    price.day === undefined
      ? undefined
      : seasonalBand(closes, price.productId, price.day, currentYearIndex);
  return (
    <li
      {...ariaAttributes}
      style={style}
      className="rounded border border-border/50 p-1.5"
    >
      <div className={ROW}>
        <span className="font-medium" title={price.productId}>
          {productNames.get(price.productId) ??
            titleCase(price.productId.replace(/_/g, ' '))}
        </span>
        <span className="tabular-nums">
          {money(price.priceCents)}
          {price.unit === undefined ? '' : `/${price.unit}`}
        </span>
        {price.day === undefined ? null : (
          <span className={`text-[10px] ${MUTED}`}>day {price.day}</span>
        )}
        <span className={`ml-auto ${directionTone(position.direction)}`}>
          {position.label}
        </span>
      </div>
      <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-[10px]">
        {seasonal === undefined ? (
          <span className={MUTED}>
            Seasonal comparison not published (no earlier close on day{' '}
            {price.day ?? '?'})
          </span>
        ) : (
          <span className="tabular-nums">
            vs seasonal{' '}
            {seasonal.deltaPct === undefined
              ? 'unknown'
              : signedPercent(seasonal.deltaPct)}
            {' · '}
            {seasonal.samples}-yr avg {money(seasonal.averageCents)}
          </span>
        )}
      </p>
      {trend === undefined ? (
        <p className={`text-[10px] ${MUTED}`}>
          No recent closes for this product.
        </p>
      ) : (
        <details className="text-[10px]">
          <summary className="cursor-pointer tabular-nums text-muted-foreground">
            Closes: latest {money(trend.latestCents)} (
            {trend.changeCents >= 0 ? '+' : ''}
            {money(trend.changeCents)} from {money(trend.firstCents)}) · range{' '}
            {money(trend.minCents)}–{money(trend.maxCents)} ·{' '}
            {trend.points.length} points
          </summary>
          <div className="mt-1 flex items-center gap-2">
            <CloseSparkline points={trend.points} />
            <span className="tabular-nums text-muted-foreground">
              {money(trend.minCents)}–{money(trend.maxCents)}
            </span>
          </div>
          <ul className="mt-1 max-h-40 overflow-auto tabular-nums">
            {[...trend.points].reverse().map((point) => (
              <li
                key={`${point.yearIndex}-${point.day}`}
                className="flex justify-between gap-2"
              >
                <span className="text-muted-foreground">
                  Y{point.yearIndex} day {point.day}
                </span>
                <span>{money(point.priceCents)}</span>
              </li>
            ))}
          </ul>
          {band === undefined ? null : (
            <p className="mt-1 tabular-nums text-muted-foreground">
              Seasonal band (p10–p90): {money(band.p10Cents)}–
              {money(band.p90Cents)} · median {money(band.medianCents)} ·{' '}
              {band.samples} yr · the middle 80% of past closes for this day,
              not a forecast
            </p>
          )}
        </details>
      )}
    </li>
  );
}

function SeasonPositionCard({
  prices,
  closes,
  productNames,
  currentYearIndex,
}: {
  prices: readonly MarketPriceView[];
  closes: readonly MarketClose[];
  productNames: ReadonlyMap<string, string>;
  currentYearIndex?: number;
}) {
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: 92,
    key: prices.length,
  });
  const { listRef, onRowFocus } = useRowFocusScroll();
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-medium">Commodity prices</h2>
          {prices[0]?.day === undefined ? null : (
            <span className={`text-[10px] ${MUTED}`}>
              as of day {prices[0].day}
            </span>
          )}
        </div>
        {prices.length === 0 ? (
          <p className={`text-xs ${MUTED}`}>No commodity prices reported.</p>
        ) : (
          <List
            tagName="ul"
            aria-label="Commodity prices"
            className="pr-1 text-xs"
            style={{ maxHeight: 320 }}
            rowCount={prices.length}
            rowHeight={rowHeight}
            rowComponent={SeasonPriceRow}
            rowProps={{
              prices,
              closes,
              productNames,
              ...(currentYearIndex === undefined ? {} : { currentYearIndex }),
            }}
            rowKey={seasonPriceRowKey}
            defaultHeight={320}
            overscanCount={2}
            listRef={listRef}
            onFocus={onRowFocus}
          />
        )}
        {closes.length === 0 ? (
          <p className={`text-[10px] ${MUTED}`}>
            No market closes published yet.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

function StoreOrSellCard({ curves }: { curves: readonly FuturesCurve[] }) {
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <h2 className="text-sm font-medium">Store or sell?</h2>
        {curves.length === 0 ? (
          <p className={`text-xs ${MUTED}`}>No futures quotes published.</p>
        ) : (
          <div className="max-h-96 space-y-3 overflow-auto pr-1">
            {curves.map((curve) => {
              const shape = curveShape(curve);
              const carry = impliedCarry(curve);
              const advice = storeOrSell(curve);
              return (
                <section
                  key={curve.cropId}
                  aria-label={`Store or sell ${curve.cropId}`}
                  className="space-y-1 rounded border border-border/50 p-1.5"
                >
                  <div className={ROW}>
                    <span className="font-mono">{curve.cropId}</span>
                    <span className="tabular-nums">
                      spot {money(curve.spotCents)}
                    </span>
                    <Badge variant="outline" className="ml-auto">
                      {shape.shape}
                    </Badge>
                  </div>
                  <p className="text-xs">{shape.explanation}</p>
                  {carry.length === 0 ? (
                    <p className={`text-[10px] ${MUTED}`}>
                      No deferred quotes to imply carry from.
                    </p>
                  ) : (
                    <table className="w-full text-xs">
                      <thead>
                        <tr className={`text-left ${MUTED}`}>
                          <th scope="col">Horizon</th>
                          <th scope="col" className="text-right">
                            Carry
                          </th>
                          <th scope="col" className="text-right">
                            % of spot
                          </th>
                          <th scope="col" className="text-right">
                            Annualized
                          </th>
                        </tr>
                      </thead>
                      <tbody className="tabular-nums">
                        {carry.map((point) => (
                          <tr key={point.daysAhead} className={TABLE_ROW}>
                            <td>+{point.daysAhead}d</td>
                            <td className="text-right">
                              {point.carryCents > 0 ? '+' : ''}
                              {money(point.carryCents)}
                            </td>
                            <td className="text-right">
                              {signedPercent(point.carryPctOfSpot)}
                            </td>
                            <td className="text-right">
                              {signedPercent(point.annualizedPct)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  <p className="text-[10px]">
                    Implied from engine quotes, not a promise. This is the
                    carry read from the published curve, not the paid marketing
                    advice.{' '}
                    <span
                      className={
                        advice.recommendation === 'store'
                          ? 'text-success'
                          : advice.recommendation === 'sell'
                            ? 'text-destructive'
                            : MUTED
                      }
                    >
                      {advice.recommendation === 'store'
                        ? 'Store'
                        : advice.recommendation === 'sell'
                          ? 'Sell'
                          : 'Unclear'}
                      :
                    </span>{' '}
                    {advice.reason}
                  </p>
                  <p className={`text-[10px] ${MUTED}`}>
                    A cover has no price of its own: terminating a contract is
                    the harvest, not a sale.
                  </p>
                </section>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

type PriceBoardRowProps = {
  prices: readonly MarketPriceView[];
  stock: ReadonlyMap<string, Stock>;
  productNames: ReadonlyMap<string, string>;
  currentDay?: number;
  onSell?: (productId: string) => void;
};

function priceBoardRowKey(index: number, data: PriceBoardRowProps): string {
  return data.prices[index]?.productId ?? String(index);
}

function PriceBoardRow({
  index,
  prices,
  stock,
  productNames,
  currentDay,
  onSell,
  style,
  ariaAttributes,
}: RowComponentProps<PriceBoardRowProps>) {
  const price = prices[index];
  if (price === undefined) return null;
  const lot = stock.get(price.productId);
  const name = productNames.get(price.productId);
  const displayName = name ?? titleCase(price.productId.replace(/_/g, ' '));
  const stale =
    price.day !== undefined &&
    currentDay !== undefined &&
    price.day < currentDay;
  return (
    <li {...ariaAttributes} style={style} className={ROW}>
      <span className="font-medium" title={price.productId}>
        {displayName}
      </span>
      {price.sourceId === undefined ? null : (
        <Badge
          variant="outline"
          className="text-[10px]"
          title={
            price.citation === undefined
              ? price.sourceId
              : `${price.sourceId} · ${price.citation}`
          }
        >
          {price.sourceLabel ?? 'Market source'}
          {price.confidence === undefined ? '' : ` · ${price.confidence}`}
        </Badge>
      )}
      {price.citation === undefined ? null : (
        <span className={`text-[10px] ${MUTED}`} title="Source citation">
          {price.citation} · catalog reference, not a forecast
        </span>
      )}
      <span className="tabular-nums">
        {money(price.priceCents)}
        {price.unit === undefined ? (
          <span className={`ml-1 text-[10px] ${MUTED}`}>unit not published</span>
        ) : (
          `/${price.unit}`
        )}
      </span>
      <Change cents={price.changeCents} />
      {price.basePriceCents === undefined ||
      price.basePriceCents === price.priceCents ? null : (
        <span className={`text-[10px] ${MUTED}`} title="Unshocked engine close">
          pre-spike {money(price.basePriceCents)}
        </span>
      )}
      {price.day === undefined ? (
        <Badge
          variant="outline"
          className="text-[10px]"
          title="This quote did not carry an observation day; it cannot be aged against the farm clock."
        >
          date not published
        </Badge>
      ) : stale ? (
        <Badge
          variant="destructive"
          className="text-[10px]"
          title={`Quoted on day ${price.day}; the farm clock is day ${currentDay}.`}
        >
          stale · day {price.day}
          {price.quoteAgeDays === undefined || price.quoteAgeDays <= 0
            ? ''
            : ` (${price.quoteAgeDays}d)`}
        </Badge>
      ) : (
        <span className={`text-[10px] ${MUTED}`}>day {price.day}</span>
      )}
      {lot === undefined ? null : (
        <span className={MUTED}>
          {lot.quantity} {lot.unit} · {money(lot.valueCents)}
        </span>
      )}
      {lot === undefined || onSell === undefined ? null : (
        <Button
          size="xs"
          className="ml-auto"
          aria-label={`Sell ${displayName}`}
          onClick={() => onSell(price.productId)}
        >
          Sell
        </Button>
      )}
    </li>
  );
}

const INVENTORY_COLUMNS =
  'grid grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,0.8fr))] gap-2';

type InventoryRowProps = {
  entries: readonly (readonly [string, Stock])[];
  productNames: ReadonlyMap<string, string>;
};

function inventoryRowKey(index: number, data: InventoryRowProps): string {
  return data.entries[index]?.[0] ?? String(index);
}

function InventoryRow({
  index,
  entries,
  productNames,
  style,
  ariaAttributes,
}: RowComponentProps<InventoryRowProps>) {
  const entry = entries[index];
  if (entry === undefined) return null;
  const [productId, lot] = entry;
  return (
    <li
      {...ariaAttributes}
      style={style}
      className={`${INVENTORY_COLUMNS} border-t border-border/50 py-1 tabular-nums`}
    >
      <span className="font-medium" title={productId}>
        {productNames.get(productId) ??
          titleCase(productId.replace(/_/g, ' '))}
      </span>
      <span className="text-right">{lot.quantity}</span>
      <span className={MUTED}>{lot.unit}</span>
      <span className="text-right">{money(lot.valueCents)}</span>
    </li>
  );
}

function DisposalBoard({
  rows,
  onOpenTool,
}: {
  rows: readonly DisposalRow[];
  onOpenTool: (tool: string) => void;
}) {
  if (rows.length === 0) return null;
  const openRows = rows.filter((row) => row.disposed !== true);
  return (
    <section
      aria-label="Dead-stock disposal"
      className="space-y-1 border-t pt-2"
    >
      <h3 className={HEADING}>
        Disposal ({openRows.length} open of {rows.length})
      </h3>
      <ul className="space-y-0.5 text-xs">
        {rows.map((row, index) => (
          <li
            key={`${row.herdId}:${row.deathDay ?? index}`}
            className="flex flex-wrap items-baseline gap-2"
          >
            <span className="font-medium">Dead stock {index + 1}</span>
            {row.disposed === true ? (
              <Badge variant="outline">disposed</Badge>
            ) : (
              <Badge variant="destructive">awaiting disposal</Badge>
            )}
            {row.deathDay === undefined ? null : (
              <span className={MUTED}>died day {row.deathDay}</span>
            )}
            {row.daysSinceDeath === undefined ? null : (
              <span className={MUTED}>{row.daysSinceDeath} d since death</span>
            )}
            {row.deadlineHours === undefined ? (
              <span className={MUTED}>deadline not published</span>
            ) : (
              <span className="tabular-nums">{row.deadlineHours} h deadline</span>
            )}
            {row.enablingTool === undefined ? null : (
              <Button
                size="sm"
                variant="outline"
                className="ml-auto"
                onClick={() => onOpenTool(row.enablingTool ?? '')}
              >
                {toolLabel(row.enablingTool)}
              </Button>
            )}
            <details className="w-full text-[10px] text-muted-foreground">
              <summary className="cursor-pointer">Record id</summary>
              <span className="break-all font-mono">{row.herdId}</span>
            </details>
          </li>
        ))}
      </ul>
      <p className={`text-[10px] ${MUTED}`}>
        Deadline is the engine&apos;s disposal window, not a fine estimate.
      </p>
    </section>
  );
}

type MarketRecordRow =
  | {
      readonly kind: 'heading';
      readonly key: string;
      readonly label: string;
      readonly count: number;
    }
  | {
      readonly kind: 'record';
      readonly key: string;
      readonly record: EntityRecordView;
    };

type MarketRecordRowProps = {
  rows: readonly MarketRecordRow[];
  selected: Selection | undefined;
  onSelect: (record: EntityRecordView) => void;
};

function marketRecordRowKey(index: number, data: MarketRecordRowProps): string {
  return data.rows[index]?.key ?? String(index);
}

function MarketRecordRowView({
  index,
  rows,
  selected,
  onSelect,
  style,
  ariaAttributes,
}: RowComponentProps<MarketRecordRowProps>) {
  const row = rows[index];
  if (row === undefined) return null;
  if (row.kind === 'heading') {
    return (
      <li
        {...ariaAttributes}
        style={style}
        className="pb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
      >
        {row.label} ({row.count})
      </li>
    );
  }
  const record = row.record;
  const active = selected?.kind === record.kind && selected.id === record.id;
  return (
    <li {...ariaAttributes} style={style}>
      <button
        type="button"
        aria-pressed={active}
        onClick={() => onSelect(record)}
        className={`${ROW} w-full rounded px-2 py-1 text-left text-xs hover:bg-muted ${active ? 'bg-muted' : ''}`}
      >
        <span className="font-mono">{record.id}</span>
        {record.label === undefined ? null : (
          <span className={MUTED}>{record.label}</span>
        )}
      </button>
    </li>
  );
}

export function MarketDesk({
  context,
  detail,
  actions,
  onOpenAction,
}: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Selection>();
  const [saleOpen, setSaleOpen] = useState(false);
  const [comparisonLotId, setComparisonLotId] = useState<string>();
  const stock = stockByProduct(context);
  const productNames = new Map<string, string>();
  for (const raw of context.products) {
    const product = asRecord(raw);
    const id = product['productId'] ?? product['product_id'] ?? product['id'];
    if (typeof id === 'string' && typeof product['name'] === 'string') {
      productNames.set(id, product['name']);
    }
  }
  const prices = context.marketPrices ?? [];
  const spotByCrop = new Map(
    prices.map((price) => [price.productId, price.priceCents]),
  );
  const recentCloses = context.desks?.market?.recentCloses ?? [];
  const seasonalCloses =
    context.desks?.market?.seasonalCloses ?? recentCloses;
  const curves = context.desks?.market?.futuresCurve ?? [];
  const spikeMultiplier = context.desks?.market?.spikeMultiplier;
  const supplyShocks = context.desks?.market?.supplyShocks ?? [];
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
  const sales = salesDesk(context);
  const fuelTiers = [...(context.desks?.fuel?.bulkTiers ?? [])].sort(
    (left, right) => right.minLitres - left.minLitres,
  );
  const fuelQuoteCentsPerL = context.desks?.fuel?.quoteCentsPerL;
  const quotedIds = new Set(prices.map((price) => price.productId));
  const unquotedStockIds = [...stock.keys()].filter(
    (id) => !quotedIds.has(id),
  );
  const saleableLots = sales?.saleableLots ?? [];
  const suspendedBuyerIds = [
    ...new Set([
      ...(sales?.buyerTerms?.blacklisted ?? []),
      ...(sales?.contracts?.blacklistedBuyers ?? []),
    ]),
  ];
  const receivableByBuyer = receivablesByBuyer(sales?.contracts);
  const comparisonLot =
    saleableLots.find((lot) => lot.lotId === comparisonLotId) ??
    saleableLots[0];
  const daysHeld = new Map<string, number>();
  const storageLots = new Map<
    string,
    {
      storageStructureId?: string;
      holdingWindowExceeded?: boolean;
      siloHeatingRisk?: boolean;
    }
  >();
  for (const lot of context.desks?.storage?.lots ?? []) {
    if (lot.elapsedHoldingDays !== undefined) {
      daysHeld.set(lot.lotId, lot.elapsedHoldingDays);
    }
    storageLots.set(lot.lotId, {
      ...(lot.storageStructureId === undefined
        ? {}
        : { storageStructureId: lot.storageStructureId }),
      ...(lot.holdingWindowExceeded === true
        ? { holdingWindowExceeded: true }
        : {}),
      ...(lot.siloHeatingRisk === true ? { siloHeatingRisk: true } : {}),
    });
  }
  const spotAction = actions.find((action) =>
    /sell_spot|sell_direct|sell_product/i.test(action.toolName),
  );
  const sellLot =
    spotAction === undefined
      ? undefined
      : (lot: { lotId: string; cropId: string }) => {
          const lotKey = spotAction.propertyKeys.find((key) =>
            /^(lot_id|lotId|inventory_lot_id)$/.test(key),
          );
          if (lotKey !== undefined) {
            onOpenAction(spotAction.id, { [lotKey]: lot.lotId });
            return;
          }
          const cropKey = spotAction.propertyKeys.find((key) =>
            /^(crop|crop_id|cropId|product_id|productId)$/.test(key),
          );
          if (cropKey !== undefined) {
            onOpenAction(spotAction.id, { [cropKey]: lot.cropId });
          }
        };
  const openTool = (
    tool: string,
    prefill: Record<string, unknown> = {},
  ): void => {
    const name = tool.split(/\s+/)[0] ?? tool;
    const action =
      actions.find((entry) => entry.toolName === name) ??
      actions.find((entry) => entry.toolName.startsWith(name));
    if (action !== undefined) onOpenAction(action.id, prefill);
  };
  const auctionAction = actions.find(
    (action) => action.available && /auction/i.test(action.toolName),
  );
  const inputRows = inputPrices(context);
  const splitRows = inputPriceSplitRows(
    inputRows.map((row) => ({
      productId: row.productId,
      ...(row.name === undefined ? {} : { name: row.name }),
      ...(row.unit === undefined ? {} : { unit: row.unit }),
      ...(row.basePriceCents === undefined
        ? {}
        : { basePriceCents: row.basePriceCents }),
    })),
    detail?.inbox,
  );
  const hasToolReadout = splitRows.some((row) => row.source === 'tool readout');
  const chips = [
    ['Commodities', String(prices.length)],
    ['Inventory value', money(inventoryValueCents)],
    ['Saleable lots', String(saleableLots.length)],
    ['Open contracts', String(unsettled(records, /contract/i))],
    ['Positions / options', String(countKind(/position|option/i))],
    ['Tickets awaiting settlement', String(unsettled(records, /ticket/i))],
  ];
  const priceRowHeight = useDynamicRowHeight({
    defaultRowHeight: 26,
    key: prices.length,
  });
  const { listRef: priceListRef, onRowFocus: onPriceRowFocus } =
    useRowFocusScroll();
  const recordRowHeight = useDynamicRowHeight({
    defaultRowHeight: 28,
    key: needle,
  });
  const { listRef: recordListRef, onRowFocus: onRecordRowFocus } =
    useRowFocusScroll();
  const recordRows: MarketRecordRow[] = groups.flatMap(([kind, entries]) => [
    {
      kind: 'heading' as const,
      key: `heading:${kind}`,
      label: titleCase(kind),
      count: entries.length,
    },
    ...entries.map((record) => ({
      kind: 'record' as const,
      key: `${record.kind}:${record.id}`,
      record,
    })),
  ]);
  const stockEntries = [...stock.entries()];
  const inventoryRowHeight = useDynamicRowHeight({
    defaultRowHeight: 32,
    key: stock.size,
  });
  const marketTerms = [
    'basis',
    'futures',
    'options',
    'hedge',
    'hta',
    'warehouse-receipt',
    'elevator',
  ]
    .map((id) => GLOSSARY.find((term) => term.id === id))
    .filter((term): term is (typeof GLOSSARY)[number] => term !== undefined);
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

      {marketTerms.length === 0 ? null : (
        <p className="flex flex-wrap items-baseline gap-1.5 text-[10px] text-muted-foreground">
          <span className="uppercase tracking-wide">Glossary</span>
          {marketTerms.map((term) => (
            <span
              key={term.id}
              className="rounded bg-muted px-1.5 py-0.5"
              title={term.definition}
            >
              {term.term}
            </span>
          ))}
        </p>
      )}

      <Card size="sm">
        <CardContent className="space-y-1.5">
          <h2 className="text-sm font-medium">Input prices</h2>
          {inputRows.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>
              No input products are in the catalog.
            </p>
          ) : (
            <>
              <ul
                aria-label="Input prices"
                className="flex max-h-48 flex-wrap gap-x-4 gap-y-1 overflow-auto text-xs"
              >
                {inputRows.slice(0, 24).map((row) => (
                  <li
                    key={row.productId}
                    className="flex flex-wrap items-baseline gap-1.5"
                  >
                    <span className="font-medium" title={row.productId}>
                      {row.name ?? titleCase(row.productId.replace(/_/g, ' '))}
                    </span>
                    {row.priceCents === undefined ? null : (
                      <span className="tabular-nums">
                        {money(row.priceCents)}
                        {row.unit === undefined ? '' : `/${row.unit}`}
                      </span>
                    )}
                    {row.priceCents === undefined ? null : (
                      <Change cents={row.changeCents} />
                    )}
                    {row.supplierId === undefined ? null : (
                      <span className={`text-[10px] ${MUTED}`}>
                        {row.supplierId}
                      </span>
                    )}
                    {row.valueCents === undefined ? null : (
                      <span className={`tabular-nums ${MUTED}`}>
                        {row.quantity === undefined
                          ? ''
                          : `${row.quantity} ${row.unit ?? ''} · `}
                        {money(row.valueCents)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p className={`text-[10px] ${MUTED}`}>
                Catalog list price
                {inputRows.length > 24
                  ? ` (24 of ${inputRows.length} products)`
                  : ''}
                . Live quotes, discounts and stock come from the input market
                tool.
              </p>
            </>
          )}
          {inputRows.length === 0 ? null : (
            <div className="space-y-1 border-t border-border/50 pt-1.5">
              <h3 className={HEADING}>Input price split</h3>
              <ul
                aria-label="Input price split"
                className="max-h-40 space-y-0.5 overflow-auto text-xs"
              >
                {splitRows.slice(0, 12).map((row) => (
                  <li
                    key={row.productId}
                    className="flex flex-wrap items-baseline gap-1.5"
                  >
                    <span className="font-medium" title={row.productId}>
                      {row.name ?? titleCase(row.productId.replace(/_/g, ' '))}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {row.source}
                    </Badge>
                    {row.basePriceCents === undefined ? null : (
                      <span className="tabular-nums">
                        base {money(row.basePriceCents)}
                        {row.unit === undefined ? '' : `/${row.unit}`}
                      </span>
                    )}
                    {row.quoteCents === undefined ? null : (
                      <>
                        <span className="tabular-nums">
                          → {money(row.quoteCents)}
                        </span>
                        {row.marketMovePct === undefined ? null : (
                          <span className="tabular-nums">
                            market {signedPercent(row.marketMovePct)}
                          </span>
                        )}
                        {row.betaCommodity === undefined ? (
                          <span className={`text-[10px] ${MUTED}`}>
                            not linked to a commodity
                          </span>
                        ) : (
                          <span className="tabular-nums">
                            moves {row.betaCommodity}% per 1% market
                          </span>
                        )}
                        {row.betaEnergy === undefined ? (
                          <span className={`text-[10px] ${MUTED}`}>
                            not linked to energy
                          </span>
                        ) : (
                          <span className="tabular-nums">
                            energy β {row.betaEnergy}
                            {row.energyMovePct === undefined
                              ? ''
                              : ` · move ${row.energyMovePct}%`}
                          </span>
                        )}
                        {row.supplyFactor === undefined ? null : (
                          <span className="tabular-nums">
                            supply ×{row.supplyFactor}
                          </span>
                        )}
                        {row.supplierFactor === undefined ? null : (
                          <span className="tabular-nums">
                            standing ×{row.supplierFactor}
                          </span>
                        )}
                      </>
                    )}
                  </li>
                ))}
              </ul>
              <p className={`text-[10px] ${MUTED}`}>
                {hasToolReadout
                  ? 'From your input market readout; the catalog base stays beside each quote.'
                  : 'Beta and adjusted quote: not published - read it with the input market tool.'}
              </p>
            </div>
          )}
          {supplyShocks.length === 0 ? null : (
            <div className="space-y-1 border-t border-border/50 pt-1.5">
              <h3 className={HEADING}>Input-market shocks</h3>
              <ul className="space-y-0.5 text-xs">
                {supplyShocks.map((shock) => (
                  <li
                    key={shock.id}
                    className="flex flex-wrap items-baseline gap-2"
                  >
                    <Badge variant="outline">{shock.category}</Badge>
                    <span title={shock.shockId}>
                      {titleCase(shock.shockId.replace(/_/g, ' '))}
                    </span>
                    <span className="tabular-nums">
                      severity {Math.round(shock.severity * 100)}%
                    </span>
                    {shock.priceMultiplier === undefined ? null : (
                      <span className="tabular-nums">
                        price ×{shock.priceMultiplier}
                      </span>
                    )}
                    {shock.rationingPct === undefined ? null : (
                      <span className="tabular-nums">
                        {shock.rationingPct}% supply
                      </span>
                    )}
                    {(shock.affectedProductCategories ?? []).length ===
                    0 ? null : (
                      <span className={`text-[10px] ${MUTED}`}>
                        {(shock.affectedProductCategories ?? []).join(', ')}
                      </span>
                    )}
                    <span className={`ml-auto text-[10px] ${MUTED}`}>
                      ends Y{shock.expiresYearIndex} day {shock.expiresDay}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
      {fuelTiers.length === 0 ? null : (
        <Card size="sm">
          <CardContent className="space-y-1.5">
            <h2 className="text-sm font-medium">Fuel tier ladder</h2>
            <ul aria-label="Fuel bulk discount tiers" className="space-y-0.5 text-xs">
              {fuelTiers.map((tier) => (
                <li
                  key={`${tier.minLitres}:${tier.discountRate}`}
                  className="flex flex-wrap items-baseline gap-2"
                >
                  <span className="tabular-nums">
                    {tier.minLitres.toLocaleString()} L and up
                  </span>
                  <Badge variant="outline">
                    {Math.round(tier.discountRate * 100)}% off
                  </Badge>
                  {fuelQuoteCentsPerL === undefined ? null : (
                    <span className="tabular-nums">
                      {money(
                        Math.round(
                          fuelQuoteCentsPerL * (1 - tier.discountRate),
                        ),
                      )}
                      /L
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <p className={`text-[10px] ${MUTED}`}>
              Tier breaks apply to yard diesel deliveries; the two larger tiers
              fall in $/L as the order grows.
            </p>
          </CardContent>
        </Card>
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        <Card size="sm">
          <CardContent className="space-y-2">
            <h2 className="text-sm font-medium">Price board</h2>
            {spikeMultiplier === undefined || spikeMultiplier <= 1 ? null : (
              <p className={`text-[10px] ${MUTED}`}>
                A market-wide spike multiplies every crop price by ×
                {spikeMultiplier}; each row also shows its unshocked close.
              </p>
            )}
            <List
              tagName="ul"
              aria-label="Price board by product"
              className="pr-1 text-xs"
              style={{ maxHeight: 320 }}
              rowCount={prices.length}
              rowHeight={priceRowHeight}
              rowComponent={PriceBoardRow}
              rowProps={{
                prices,
                stock,
                productNames,
                currentDay: context.session.day,
                ...(onSell === undefined ? {} : { onSell }),
              }}
              rowKey={priceBoardRowKey}
              defaultHeight={320}
              overscanCount={4}
              listRef={priceListRef}
              onFocus={onPriceRowFocus}
            />
            {new Set(prices.map((price) => price.unit).filter(Boolean)).size >
            1 ? (
              <p className={`text-[10px] ${MUTED}`}>
                Quotes carry different units (for example per pound and per
                bunch); only prices with the same unit can be compared.
              </p>
            ) : null}
            {prices.some((price) => /bunch/i.test(price.unit ?? '')) ? (
              <p className={`text-[10px] ${MUTED}`}>
                A bunch lot is a count: it never settles by bushel weight, only
                in its own unit.
              </p>
            ) : null}
            {unquotedStockIds.length === 0 ? null : (
              <p className={`text-[10px] ${MUTED}`}>
                No quote published for{' '}
                {unquotedStockIds
                  .map(
                    (id) =>
                      productNames.get(id) ?? titleCase(id.replace(/_/g, ' ')),
                  )
                  .join(', ')}
                ; the rows above are not a $0 price.
              </p>
            )}
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="space-y-2">
            <h2 className="text-sm font-medium">Inventory</h2>
            <div className="text-xs">
              <div
                className={`${INVENTORY_COLUMNS} border-b pb-1 text-muted-foreground`}
              >
                <span>Product</span>
                <span className="text-right">Quantity</span>
                <span>Unit</span>
                <span className="text-right">Value</span>
              </div>
              <List
                tagName="ul"
                aria-label="Inventory"
                style={{ maxHeight: 288 }}
                rowCount={stockEntries.length}
                rowHeight={inventoryRowHeight}
                rowComponent={InventoryRow}
                rowProps={{ entries: stockEntries, productNames }}
                rowKey={inventoryRowKey}
                defaultHeight={288}
                overscanCount={4}
              />
            </div>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <SeasonPositionCard
          prices={prices}
          closes={seasonalCloses}
          productNames={productNames}
          currentYearIndex={context.session.yearIndex}
        />
        <StoreOrSellCard curves={curves} />
      </div>
      {suspendedBuyerIds.length === 0 ? null : (
        <p
          role="status"
          className="rounded border border-destructive/40 p-1.5 text-[11px] text-destructive"
        >
          Suspended buyers: {suspendedBuyerIds
            .map((id) => titleCase(id.replaceAll('_', ' ')))
            .join(', ')}. The sale path refuses them until the default is
          cleared or appealed.
        </p>
      )}
      {saleOpen ? (
        <GrainSaleWizard
          lots={saleableLots}
          actions={actions}
          counterparties={sales?.buyerStanding?.counterparties ?? []}
          moistureGates={grainMoistureGates(context.crops)}
          onOpenAction={onOpenAction}
          onClose={() => setSaleOpen(false)}
        />
      ) : (
        <div>
          <Button size="sm" onClick={() => setSaleOpen(true)}>
            Guided sale
          </Button>
        </div>
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        <Card size="sm">
          <CardContent className="space-y-2">
            <SaleableLots
              lots={saleableLots}
              onSell={sellLot}
              currentDay={context.session.day}
              daysHeld={daysHeld}
              storageLots={storageLots}
              {...(sales?.gradeDiscountLadder === undefined
                ? {}
                : { gradeLadder: sales.gradeDiscountLadder })}
              {...(sales?.outletMatrix === undefined
                ? {}
                : { outletMatrix: sales.outletMatrix })}
            />
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="space-y-2">
            {saleableLots.length === 0 ? null : (
              <label className="block text-[10px] uppercase tracking-wide text-muted-foreground">
                Compare buyers for lot
                <select
                  aria-label="Compare buyers for lot"
                  className="mt-0.5 w-full rounded border bg-background px-2 py-1 text-xs normal-case tracking-normal"
                  value={comparisonLot?.lotId ?? ''}
                  onChange={(event) => setComparisonLotId(event.target.value)}
                >
                  {saleableLots.map((lot) => (
                    <option key={lot.lotId} value={lot.lotId}>
                      {titleCase(lot.cropId)} · {lot.quantity} {lot.unit}
                      {lot.grade === null ? '' : ` · grade ${lot.grade}`}
                      {` · net ${money(lot.netQuoteCentsPerUnit)}/${lot.unit}`}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <BuyerBoard
              standing={sales?.buyerStanding}
              elevator={sales?.elevator}
              suspended={suspendedBuyerIds}
              {...(comparisonLot === undefined ? {} : { lot: comparisonLot })}
              receivableByBuyer={receivableByBuyer}
            />
            <PositionBook
              positions={sales?.marketPositions}
              onOpenAction={onOpenAction}
            />
            <OptionChainBoard
              contracts={context.desks?.catalogues?.optionsContracts}
              spotByCrop={spotByCrop}
              positions={sales?.marketPositions}
              onOpenAction={onOpenAction}
            />
            <MarketingSignals
              marketing={sales?.marketing}
              buyerTerms={sales?.buyerTerms}
              currentDay={context.session.day}
              currentYearIndex={context.calendar?.yearIndex}
              onOpenAction={onOpenAction}
              {...(selectedRecord === undefined
                ? {}
                : { settlementDetails: selectedRecord.fields })}
            />
            <ContractBook book={sales?.contracts} onOpenTool={openTool} />
            <SettlementReceiptBoard board={sales?.settlementReceipts} />
            <MarketEventBoard
              events={context.desks?.market?.events ?? []}
              spikeMultiplier={context.desks?.market?.spikeMultiplier}
            />
            <FuturesCurveBoard
              curves={context.desks?.market?.futuresCurve ?? []}
            />
            <EngineSlice
              title="Market report"
              value={context.desks?.marketReport}
              onOpenTool={openTool}
            />
            {context.desks?.marketReport === undefined ? (
              <p className={`text-[10px] ${MUTED}`}>
                Market reports are off. Enable report days with the market tool
                when you want the board to update.
              </p>
            ) : null}
            <EngineSlice
              title="Parked orders"
              value={sales?.parkedOrders}
              onOpenTool={openTool}
            />
            <TypedReadout title="Credentials" value={sales?.credentials} />
            {sales?.auctions === undefined ? (
              <div>
                <h4 className={HEADING}>Auctions</h4>
                <p className={`text-xs ${MUTED}`}>
                  No auction listing is published yet. An auction only appears
                  here once you list a machine or herd; the observation builds
                  this slice from the active listing.
                </p>
                {auctionAction === undefined ? null : (
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-1 h-6"
                    onClick={() => onOpenAction(auctionAction.id)}
                  >
                    {auctionAction.label}
                  </Button>
                )}
              </div>
            ) : (
              <EngineSlice
                title="Auctions"
                value={sales.auctions}
                onOpenTool={openTool}
              />
            )}
            <EngineSlice
              title="Culls"
              value={sales?.culls}
              onOpenTool={openTool}
            />
            <DisposalBoard
              rows={sales?.disposal ?? []}
              onOpenTool={openTool}
            />
            <TypedReadout title="Program hints" value={sales?.programHints} />
            <CustomHireBoard
              customHire={sales?.customHire}
              onOpenTool={openTool}
            />
            <EngineSlice
              title="Asset sales"
              value={sales?.assetSales}
              onOpenTool={openTool}
            />
            <EngineSlice
              title="Energy export"
              value={sales?.energyExport}
              onOpenTool={openTool}
            />
            <EngineSlice
              title="Ecosystem credits"
              value={sales?.ecosystem}
              onOpenTool={openTool}
            />
            <EngineSlice
              title="Co-op patronage"
              value={sales?.coopPatronage}
              onOpenTool={openTool}
            />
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
            <List
              tagName="ul"
              className="pr-1"
              style={{ maxHeight: 384 }}
              rowCount={recordRows.length}
              rowHeight={recordRowHeight}
              rowComponent={MarketRecordRowView}
              rowProps={{
                rows: recordRows,
                selected,
                onSelect: (record) =>
                  setSelected({ kind: record.kind, id: record.id }),
              }}
              rowKey={marketRecordRowKey}
              defaultHeight={384}
              overscanCount={4}
              listRef={recordListRef}
              onFocus={onRecordRowFocus}
            />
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
