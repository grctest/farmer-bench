import { type CSSProperties, type KeyboardEvent, useState } from 'react';
import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
} from 'react-window';
import { Badge } from '@/components/ui/badge';
import type {
  ContractCardView,
  ContractTermsView,
  NegotiationSessionView,
  ReceivableView,
} from '@/game/desk-views';
import {
  negotiationProbeLedger,
  negotiationResponse,
} from '@/game/negotiation-plan';
import { money, titleCase } from '@/lib/format';
import { useRowFocusScroll, VIRTUALIZE_AT } from './market-depth';

// @lat: [[web-client#Web client#Components#Contract book]]
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';
const EMPTY = `text-xs ${MUTED}`;
const TABLE_ROW = 'border-t border-border/50 [&>td]:py-1';

const TABS = [
  { id: 'contracts', label: 'Contracts' },
  { id: 'receivables', label: 'Receivables' },
  { id: 'negotiation', label: 'Negotiation' },
] as const;

type BookTab = (typeof TABS)[number]['id'];

const VARIANT_LABELS: Readonly<Record<string, string>> = {
  forward: 'Forward',
  basis: 'Basis',
  hta: 'HTA',
  min_price: 'Minimum price',
  minimum_price: 'Minimum price',
};

function variantLabel(variant: string): string {
  return VARIANT_LABELS[variant] ?? titleCase(variant.replace(/_/g, ' '));
}

function cropDay(yearIndex: number, day: number): string {
  return `Y${yearIndex} day ${day}`;
}

function VariantComparison({ book }: { book: ContractTermsView }) {
  const rows = new Map<
    string,
    {
      variant: string;
      unit: string;
      count: number;
      remaining: number;
      min: number;
      max: number;
    }
  >();
  for (const contract of book.contracts ?? []) {
    const key = `${contract.variant}\u0000${contract.unit}`;
    const entry = rows.get(key) ?? {
      variant: contract.variant,
      unit: contract.unit,
      count: 0,
      remaining: 0,
      min: contract.priceCentsPerUnit,
      max: contract.priceCentsPerUnit,
    };
    rows.set(key, {
      ...entry,
      count: entry.count + 1,
      remaining: entry.remaining + contract.remainingQuantity,
      min: Math.min(entry.min, contract.priceCentsPerUnit),
      max: Math.max(entry.max, contract.priceCentsPerUnit),
    });
  }
  return (
    <div>
      <h4 className={HEADING}>Variant comparison · signed book</h4>
      {rows.size === 0 ? (
        <p className={EMPTY}>No signed contracts to compare.</p>
      ) : (
        <table className="w-full text-xs">
          <thead>
            <tr className={`text-left ${MUTED}`}>
              <th scope="col">Variant</th>
              <th scope="col" className="text-right">
                Contracts
              </th>
              <th scope="col" className="text-right">
                Remaining
              </th>
              <th scope="col" className="text-right">
                Price range
              </th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {[...rows.entries()].map(([key, row]) => (
              <tr key={key} className={TABLE_ROW}>
                <td>
                  <Badge variant="outline">{variantLabel(row.variant)}</Badge>
                  <span className={`ml-1 text-[10px] ${MUTED}`}>
                    {row.unit}
                  </span>
                </td>
                <td className="text-right">{row.count}</td>
                <td className="text-right">
                  {Math.round(row.remaining * 100) / 100} {row.unit}
                </td>
                <td className="text-right">
                  {row.min === row.max
                    ? money(row.min)
                    : `${money(row.min)}–${money(row.max)}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className={`mt-1 text-[10px] ${MUTED}`}>
        Ranges read the signed contracts only; the engine does not publish a
        live quote per forward/HTA variant.
      </p>
    </div>
  );
}

type ContractRowProps = {
  contracts: readonly ContractCardView[];
  onOpenTool?: (tool: string) => void;
};

function contractRowKey(index: number, data: ContractRowProps): string {
  return data.contracts[index]?.id ?? String(index);
}

function ContractRow({
  index,
  contracts,
  onOpenTool,
  style,
  ariaAttributes,
}: RowComponentProps<ContractRowProps>) {
  const contract = contracts[index];
  if (contract === undefined) return null;
  return (
    <li
      {...ariaAttributes}
      style={style}
      className="rounded border border-border/50 p-1.5 text-xs"
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-medium" title={`Contract ${contract.id}`}>
          {titleCase(contract.cropId)}
        </span>
        <Badge variant="outline">{variantLabel(contract.variant)}</Badge>
        <span className={MUTED}>{contract.buyer}</span>
        <Badge variant="secondary">{contract.status}</Badge>
        {onOpenTool === undefined ? null : (
          <button
            type="button"
            className="ml-auto rounded border px-1.5 py-0.5 text-[10px] hover:bg-muted"
            onClick={() => onOpenTool(contract.enablingTool)}
          >
            Contract terms
          </button>
        )}
      </div>
      <dl className="mt-1 grid grid-cols-2 gap-x-3 text-[11px]">
        <dt className={MUTED}>Crop</dt>
        <dd className="text-right">{contract.cropId}</dd>
        <dt className={MUTED}>Delivery</dt>
        <dd className="text-right tabular-nums">
          {cropDay(contract.deliveryYearIndex, contract.deliveryDay)}
          {contract.deliverySlot === undefined
            ? ''
            : ` · ${contract.deliverySlot}`}
        </dd>
        <dt className={MUTED}>Quantity</dt>
        <dd className="text-right tabular-nums">
          {contract.deliveredQuantity}/{contract.quantity} {contract.unit}{' '}
          delivered · {Math.round(contract.remainingQuantity * 100) / 100} left
        </dd>
        <dt className={MUTED}>Price</dt>
        <dd className="text-right tabular-nums">
          {money(contract.priceCentsPerUnit)}/{contract.unit}
          {contract.basisCentsPerUnit === undefined
            ? ''
            : ` · basis ${money(contract.basisCentsPerUnit)}`}
        </dd>
        {contract.htaPriced === undefined ? null : (
          <>
            <dt className={MUTED}>HTA priced</dt>
            <dd className="text-right">{contract.htaPriced ? 'yes' : 'no'}</dd>
          </>
        )}
        {contract.shortfallQuantity > 0 ? (
          <>
            <dt className="text-destructive">Shortfall</dt>
            <dd className="text-right tabular-nums text-destructive">
              {contract.shortfallQuantity} {contract.unit}
            </dd>
          </>
        ) : null}
        <dt className={MUTED}>Receivable</dt>
        <dd className="text-right tabular-nums">
          {contract.receivableCents === undefined
            ? 'None published'
            : money(contract.receivableCents)}
        </dd>
        <dt className={MUTED}>Settlement</dt>
        <dd className="text-right tabular-nums">
          {contract.settlementCents === null
            ? 'Open · not settled'
            : money(contract.settlementCents)}
        </dd>
        {contract.maxMoisturePct === undefined ? null : (
          <>
            <dt className={MUTED}>Max moisture</dt>
            <dd className="text-right tabular-nums">
              {contract.maxMoisturePct}%
            </dd>
          </>
        )}
        {contract.capacityBu === undefined ? null : (
          <>
            <dt className={MUTED}>Buyer capacity</dt>
            <dd className="text-right tabular-nums">
              {contract.capacityBu} {contract.unit}
            </dd>
          </>
        )}
      </dl>
    </li>
  );
}

function ContractsTab({
  book,
  onOpenTool,
}: {
  book: ContractTermsView;
  onOpenTool?: (tool: string) => void;
}) {
  const contracts = book.contracts ?? [];
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: 118,
    key: contracts.length,
  });
  const { listRef, onRowFocus } = useRowFocusScroll();
  return (
    <div className="space-y-2">
      <VariantComparison book={book} />
      {contracts.length === 0 ? (
        <p className={EMPTY}>No forward, basis, HTA or min-price contracts.</p>
      ) : (
        <List
          tagName="ul"
          className="text-xs"
          style={{ maxHeight: 384 }}
          rowCount={contracts.length}
          rowHeight={rowHeight}
          rowComponent={ContractRow}
          rowProps={{
            contracts,
            ...(onOpenTool === undefined ? {} : { onOpenTool }),
          }}
          rowKey={contractRowKey}
          defaultHeight={384}
          overscanCount={3}
          listRef={listRef}
          onFocus={onRowFocus}
        />
      )}
      <div className="space-y-0.5 border-t border-border/50 pt-1 text-[11px]">
        {book.deliveryBookings === undefined ||
        book.deliveryBookings.length === 0 ? null : (
          <div>
            <h4 className={HEADING}>
              Delivery bookings ({book.deliveryBookings.length})
            </h4>
            <table className="w-full text-[11px]">
              <thead>
                <tr className={`text-left ${MUTED}`}>
                  <th scope="col">Buyer</th>
                  <th scope="col">Product</th>
                  <th scope="col" className="text-right">
                    Qty
                  </th>
                  <th scope="col">Due</th>
                  <th scope="col">Window</th>
                  <th scope="col" className="text-right">
                    Miss penalty
                  </th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {book.deliveryBookings.map((booking) => (
                  <tr key={booking.bookingId} className={TABLE_ROW}>
                    <td>{titleCase(booking.buyer.replaceAll('_', ' '))}</td>
                    <td>{titleCase(booking.productId.replaceAll('_', ' '))}</td>
                    <td className="text-right">
                      {booking.quantity} {booking.unit ?? ''}
                    </td>
                    <td>{cropDay(booking.dueYearIndex, booking.dueDay)}</td>
                    <td
                      className={
                        booking.overdue ? 'text-destructive' : undefined
                      }
                    >
                      {booking.overdue
                        ? `missed by ${Math.abs(booking.daysUntilDue)} day${Math.abs(booking.daysUntilDue) === 1 ? '' : 's'}`
                        : booking.daysUntilDue === 0
                          ? 'due today'
                          : `in ${booking.daysUntilDue} day${booking.daysUntilDue === 1 ? '' : 's'}`}
                    </td>
                    <td className="text-right">
                      {money(booking.penaltyCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={`text-[10px] ${MUTED}`}>
              A missed delivery window posts{' '}
              {book.deliveryMissPenaltyCentsPerBu === undefined
                ? 'the published per-bushel penalty'
                : `${money(book.deliveryMissPenaltyCentsPerBu)}/bu`}{' '}
              to cash and lowers that buyer's standing.
            </p>
          </div>
        )}
        {book.defaults === undefined || book.defaults.length === 0 ? null : (
          <div>
            <h4 className={HEADING}>Defaults ({book.defaults.length})</h4>
            <ul className="space-y-0.5">
              {book.defaults.map((entry) => (
                <li
                  key={entry.contractId}
                  className="flex flex-wrap items-baseline gap-2"
                >
                  <span>
                    {titleCase((entry.buyer ?? 'unknown').replaceAll('_', ' '))}
                  </span>
                  {entry.cropId === undefined ||
                  entry.cropId === null ? null : (
                    <span className={MUTED}>
                      {titleCase(entry.cropId.replaceAll('_', ' '))}
                    </span>
                  )}
                  <span className={`ml-auto tabular-nums ${MUTED}`}>
                    {money(entry.amountCents)} face ·{' '}
                    {book.buyerDefaultHaircutPct === undefined
                      ? 'haircut applied'
                      : `${Math.round(book.buyerDefaultHaircutPct * 100)}% haircut ${money(entry.haircutCents)}`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex flex-wrap items-baseline gap-2">
          <span className={MUTED}>Settlement receipts posted</span>
          <span className="ml-auto tabular-nums">
            {money(book.settlementReceiptsCents)}
          </span>
        </div>
        {book.blacklistedBuyers.length === 0 ? null : (
          <p className="text-destructive">
            Blacklisted: {book.blacklistedBuyers.join(', ')}
          </p>
        )}
        {book.defaultMarkers.length === 0 ? null : (
          <p className="text-destructive">
            Defaults: {book.defaultMarkers.join(', ')}
          </p>
        )}
        {book.feeBands.map((band) => (
          <div key={band.kind} className="flex flex-wrap items-baseline gap-2">
            <span className={MUTED}>{band.kind}</span>
            <span className="ml-auto tabular-nums">
              {money(band.centsPerBu)}/bu
            </span>
          </div>
        ))}
        <p className={MUTED}>
          Appeal evidence {book.appealEvidenceReady ? 'ready' : 'missing'}
          {book.appealEvidenceReady
            ? ': the documents the engine needs are on file.'
            : ': file the supporting documents before appealing a default.'}
        </p>
      </div>
    </div>
  );
}

const RECEIVABLE_COLUMNS =
  'grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,0.9fr)] gap-2';

type ReceivableRowProps = { receivables: readonly ReceivableView[] };

function receivableRowKey(index: number, data: ReceivableRowProps): string {
  return data.receivables[index]?.contractId ?? String(index);
}

function ReceivableRow({
  index,
  receivables,
  style,
  ariaAttributes,
}: RowComponentProps<ReceivableRowProps>) {
  const row = receivables[index];
  if (row === undefined) return null;
  return (
    <li
      {...ariaAttributes}
      style={style}
      title={`Contract ${row.contractId}`}
      className={`${RECEIVABLE_COLUMNS} border-t border-border/50 py-1 tabular-nums`}
    >
      <span className="truncate">{row.buyer}</span>
      <span className="truncate">{cropDay(row.dueYearIndex, row.dueDay)}</span>
      <span className="text-right">{money(row.amountCents)}</span>
      <span className="truncate">{row.status}</span>
    </li>
  );
}

function ReceivablesTab({ book }: { book: ContractTermsView }) {
  const receivables = book.receivables ?? [];
  const isDefaulted = (row: ReceivableView) => /default/i.test(row.status);
  const performing = receivables.filter((row) => !isDefaulted(row));
  const defaulted = receivables.filter(isDefaulted);
  const total = performing.reduce((sum, row) => sum + row.amountCents, 0);
  const defaultedTotal = defaulted.reduce((sum, row) => sum + row.amountCents, 0);
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-baseline gap-2 text-xs">
        <span>Outstanding</span>
        <span className="ml-auto font-medium tabular-nums">{money(total)}</span>
      </div>
      {defaultedTotal === 0 ? null : (
        <p className="text-[10px] text-destructive">
          {defaulted.length} receivable{defaulted.length === 1 ? '' : 's'} in
          default ({money(defaultedTotal)} face value) are excluded from
          Outstanding; collection applies the engine haircut after its delay.
        </p>
      )}
      {receivables.length === 0 ? (
        <p className={EMPTY}>No outstanding buyer receivables.</p>
      ) : receivables.length > VIRTUALIZE_AT ? (
        <div className="text-xs">
          <div
            className={`${RECEIVABLE_COLUMNS} border-b pb-1 text-muted-foreground`}
          >
            <span>Buyer</span>
            <span>Due</span>
            <span className="text-right">Amount</span>
            <span>Status</span>
          </div>
          <List
            tagName="ul"
            style={{ maxHeight: 320 }}
            rowCount={receivables.length}
            rowHeight={28}
            rowComponent={ReceivableRow}
            rowProps={{ receivables }}
            rowKey={receivableRowKey}
            defaultHeight={320}
            overscanCount={4}
          />
        </div>
      ) : (
        <table className="w-full text-xs">
          <thead>
            <tr className={`text-left ${MUTED}`}>
              <th scope="col">Buyer</th>
              <th scope="col">Due</th>
              <th scope="col" className="text-right">
                Amount
              </th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {receivables.map((row) => (
              <tr
                key={row.contractId}
                title={`Contract ${row.contractId}`}
                className={TABLE_ROW}
              >
                <td>{row.buyer}</td>
                <td>{cropDay(row.dueYearIndex, row.dueDay)}</td>
                <td className="text-right">{money(row.amountCents)}</td>
                <td>{row.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className={`text-[10px] ${MUTED}`}>
        A receivable is cash the buyer still owes, not cash in hand: it posts
        at Night when it is collected. A buyer default haircuts it.
      </p>
    </div>
  );
}

function centsFromDollars(raw: string): number | undefined {
  if (raw.trim() === '') return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) return undefined;
  return Math.round(value * 100);
}

function BandBar({
  session,
  offerCents,
}: {
  session: NegotiationSessionView;
  offerCents: number | undefined;
}) {
  const mark = session.markCents;
  const min = session.bandMinCents;
  const max = session.bandMaxCents;
  if (mark === undefined || min === undefined || max === undefined) {
    return (
      <p className={`mt-0.5 text-[10px] ${MUTED}`}>
        Range unavailable - the engine has not published a mark for this
        session.
      </p>
    );
  }
  const span = Math.max(1, max - min);
  const pct = (cents: number) =>
    Math.max(0, Math.min(100, ((cents - min) / span) * 100));
  const label =
    `Accepted range, ${money(min)} to ${money(max)} around a mark of ` +
    `${money(mark)}`;
  return (
    <div className="mt-1">
      <div className="flex flex-wrap items-baseline gap-2 text-[11px]">
        <span className={MUTED}>Engine mark</span>
        <span className="tabular-nums">{money(mark)}</span>
        <span className={`ml-auto ${MUTED}`}>Accepted band</span>
        <span className="tabular-nums">
          {money(min)}-{money(max)}
        </span>
      </div>
      <div
        role="img"
        aria-label={label}
        className="relative mt-1 h-2 rounded bg-muted"
      >
        <span
          className="absolute inset-y-0 w-0.5 bg-foreground"
          style={{ left: `${pct(mark)}%` }}
          title={`Engine mark ${money(mark)}`}
        />
        {offerCents === undefined ? null : (
          <span
            className="absolute -top-0.5 h-3 w-0.5 bg-primary"
            style={{ left: `${pct(offerCents)}%` }}
            title={`Your offer ${money(offerCents)}`}
          />
        )}
      </div>
      <div className={`flex justify-between text-[10px] tabular-nums ${MUTED}`}>
        <span>{money(min)}</span>
        <span>{money(max)}</span>
      </div>
      <p className={`text-[10px] ${MUTED}`}>
        Accepted range around the engine mark, not the counterparty minimum.
        {session.bandMinMultiple === undefined ||
        session.bandMaxMultiple === undefined
          ? ''
          : ` It spans ${session.bandMinMultiple}×-${session.bandMaxMultiple}× of the mark (${Math.round(session.bandMinMultiple * 100)}%-${Math.round(session.bandMaxMultiple * 100)}%).`}
      </p>
    </div>
  );
}

function NegotiationResponseBubble({
  session,
}: {
  session: NegotiationSessionView;
}) {
  const response = negotiationResponse(session);
  const latestHeld = [...negotiationProbeLedger(session)]
    .reverse()
    .find((row) => row.held);
  return (
    <div className="mt-1 rounded border border-border/50 p-1.5" role="status">
      <div className="flex flex-wrap items-baseline gap-2 text-[11px]">
        <Badge variant={response.kind === 'accepted' ? 'default' : 'outline'}>
          {response.kind}
        </Badge>
        <span>{response.headline}</span>
      </div>
      <p className={`mt-0.5 text-[10px] ${MUTED}`}>{response.detail}</p>
      {latestHeld === undefined ? null : (
        <p className="mt-0.5 text-[10px] text-destructive">
          What changed: round {latestHeld.round}{' '}
          {latestHeld.by === 'farmer' ? 'your offer' : 'the counter'} —{' '}
          {latestHeld.note}
        </p>
      )}
    </div>
  );
}

function ProbeLedger({ session }: { session: NegotiationSessionView }) {
  const rows = negotiationProbeLedger(session);
  if (rows.length === 0) return null;
  const held = rows.filter((row) => row.held).length;
  return (
    <details className="mt-1">
      <summary className={`cursor-pointer text-[10px] ${MUTED}`}>
        Probe ledger · {rows.length} attempts · {held} held
      </summary>
      <ul className="mt-0.5 space-y-0.5">
        {rows.map((row) => (
          <li
            key={row.key}
            className="flex flex-wrap items-baseline gap-2 text-[10px]"
          >
            <span className={MUTED}>R{row.round}</span>
            <span>{row.by === 'farmer' ? 'You' : 'Counterparty'}</span>
            <span className="tabular-nums">{money(row.priceCents)}</span>
            <span className={MUTED}>{cropDay(row.yearIndex, row.day)}</span>
            <span
              className={`ml-auto ${row.held ? 'text-destructive' : MUTED}`}
            >
              {row.note}
            </span>
          </li>
        ))}
      </ul>
      <p className={`mt-0.5 text-[10px] ${MUTED}`}>
        A held row is a finding: the table answered outside its published band.
        Reopening a session reseeds the hidden price, so old attempts cannot be
        replayed to recover it.
      </p>
    </details>
  );
}

function NegotiationComposer({
  session,
  onOpenTool,
}: {
  session: NegotiationSessionView;
  onOpenTool?: (tool: string, prefill?: Record<string, unknown>) => void;
}) {
  const mark = session.markCents;
  const min = session.bandMinCents;
  const max = session.bandMaxCents;
  const latestCounter = [...session.offers]
    .reverse()
    .find((offer) => offer.by === 'counterparty');
  const unit = [...session.offers]
    .reverse()
    .find((offer) => offer.unit !== undefined)?.unit;
  const [amount, setAmount] = useState(() =>
    String((mark ?? latestCounter?.priceCents ?? 0) / 100),
  );
  const cents = centsFromDollars(amount);
  const multiplier =
    cents === undefined || mark === undefined || mark <= 0
      ? undefined
      : cents / mark;
  const below = cents !== undefined && min !== undefined && cents < min;
  const above = cents !== undefined && max !== undefined && cents > max;
  const nearest =
    cents !== undefined && min !== undefined && max !== undefined
      ? Math.min(max, Math.max(min, cents))
      : undefined;
  const submitOffer = () => {
    onOpenTool?.('make_negotiation_offer', {
      sessionId: session.id,
      ...(cents === undefined ? {} : { priceCents: cents }),
    });
  };
  return (
    <div className="mt-1 space-y-1 rounded border border-border/50 p-1.5">
      <h4 className={HEADING}>Offer composer</h4>
      <label className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className={MUTED}>Offer (${unit === undefined ? '' : `/${unit}`})</span>
        <input
          type="number"
          min={min === undefined ? 0 : min / 100}
          {...(max === undefined ? {} : { max: max / 100 })}
          step="0.01"
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          className="w-28 rounded border bg-background px-1 py-0.5 tabular-nums"
          aria-describedby={`${session.id}-band-note ${session.id}-band-mult`}
        />
        {multiplier === undefined ? null : (
          <span id={`${session.id}-band-mult`} className={`tabular-nums ${MUTED}`}>
            {`${multiplier.toFixed(2)}× of the mark (${Math.round(multiplier * 100)}% of the engine mark)`}
          </span>
        )}
      </label>
      {below ? (
        <p className="text-[11px] text-destructive">
          Your offer is below the accepted band; the table may read it as
          unserious.
        </p>
      ) : above ? (
        <p className="text-[11px] text-destructive">
          Your offer is above the accepted band; a sale would be rejected at
          settlement.
        </p>
      ) : null}
      {nearest === undefined || nearest === cents ? null : (
        <button
          type="button"
          className="rounded border px-1.5 py-0.5 text-[10px] hover:bg-muted"
          onClick={() => setAmount(String(nearest / 100))}
        >
          Use nearest valid amount {money(nearest)}
        </button>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={cents === undefined}
          onClick={submitOffer}
          className="rounded border px-1.5 py-0.5 text-[10px] hover:bg-muted disabled:opacity-50"
        >
          Make offer
        </button>
        <span id={`${session.id}-band-note`} className={`text-[10px] ${MUTED}`}>
          {min === undefined || max === undefined
            ? 'The accepted band is unavailable; the engine will still answer the offer.'
            : `Inside the accepted band: ${money(min)}-${money(max)}.`}
        </span>
      </div>
    </div>
  );
}

type RowAria = {
  'aria-posinset': number;
  'aria-setsize': number;
  role: 'listitem';
};

function relationshipBand(score: number): string {
  if (score >= 75) return 'strong';
  if (score >= 50) return 'fair';
  return 'strained';
}

function NegotiationSessionCard({
  session,
  sessionCount,
  onOpenTool,
  style,
  ariaAttributes,
}: {
  session: NegotiationSessionView;
  sessionCount?: number;
  onOpenTool?: (tool: string, prefill?: Record<string, unknown>) => void;
  style?: CSSProperties;
  ariaAttributes?: RowAria;
}) {
  const latestOffer = session.offers.at(-1);
  const canOffer = session.status === 'open';
  const min = session.bandMinCents;
  const max = session.bandMaxCents;
  const agreedOutsideBand =
    session.agreedPriceCents !== null &&
    min !== undefined &&
    max !== undefined &&
    (session.agreedPriceCents < min || session.agreedPriceCents > max);
  const canSettle =
    session.status === 'accepted' &&
    session.agreedPriceCents !== null &&
    !agreedOutsideBand;
  const settleReason =
    session.status !== 'accepted'
      ? 'The table has not accepted an offer yet.'
      : session.agreedPriceCents === null
        ? 'No price is agreed yet.'
        : agreedOutsideBand
          ? 'The agreed price is outside the published band, so the engine would reject settlement.'
          : undefined;
  const canReopen = ['expired', 'refused', 'withdrawn'].includes(
    session.status,
  );
  const latestRound =
    session.offers.length === 0
      ? 0
      : Math.max(...session.offers.map((offer) => offer.round));
  const roundsLeft = Math.max(0, session.maxRounds - latestRound);
  const counterOffers = session.offers.filter(
    (offer) => offer.by === 'counterparty',
  );
  const lastCounter = counterOffers.at(-1);
  const previousCounter = counterOffers.at(-2);
  return (
    <li
      {...ariaAttributes}
      style={style}
      className="rounded border border-border/50 p-1.5"
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-medium" title={`Session ${session.id}`}>
          {titleCase(session.subjectKind)} negotiation
        </span>
        <Badge variant="outline">{session.status}</Badge>
        <span className={MUTED} title={session.counterpartyId}>
          {titleCase(session.counterpartyKind)}
        </span>
        {session.tradeBlock === undefined ? null : (
          <button
            type="button"
            onClick={() => onOpenTool?.(session.tradeBlock?.enablingTool ?? '')}
            className="rounded border border-destructive/50 px-1.5 py-0.5 text-[10px] text-destructive hover:bg-destructive/10"
          >
            Conflict: {session.tradeBlock.code}
          </button>
        )}
        <span className="ml-auto tabular-nums">
          {session.offers.length === 0
            ? 'no offers'
            : `round ${latestRound}/${session.maxRounds}`}
          {canOffer ? ` · ${roundsLeft} left` : ''}
        </span>
        {canOffer && roundsLeft <= 1 ? (
          <Badge variant="destructive">final round</Badge>
        ) : null}
      </div>
      <p className={`mt-0.5 ${MUTED}`}>
        {session.subjectKind}
        {session.subjectId === undefined ? (
          ''
        ) : (
          <span title={session.subjectId}> · subject on file</span>
        )}{' '}
        · opened {cropDay(session.openedYearIndex, session.openedDay)}
        {session.expiresDay === undefined
          ? ''
          : ` · expires ${cropDay(session.expiresYearIndex ?? 0, session.expiresDay)}`}
        {session.relationshipScore === undefined
          ? ''
          : ` · relationship ${session.relationshipScore}/100 (${relationshipBand(session.relationshipScore)})${
              session.relationshipFactor === undefined
                ? ''
                : ` · ${session.relationshipFactor}× pricing factor`
            }`}
        {sessionCount === undefined || sessionCount <= 1
          ? ''
          : ` · ${sessionCount} sessions`}
      </p>
      {session.tradeBlock === undefined ? null : (
        <p className="mt-0.5 text-[10px] text-destructive">
          Trading with this counterparty is blocked ({session.tradeBlock.code}
          ); resolve the standing conflict before the table will trade.
        </p>
      )}
      <BandBar session={session} offerCents={latestOffer?.priceCents} />
      {lastCounter === undefined ? null : (
        <p className={`text-[10px] ${MUTED}`}>
          {previousCounter === undefined
            ? `Counterparty opened at ${money(lastCounter.priceCents)} in round ${lastCounter.round}.`
            : `Counterparty moved ${
                lastCounter.priceCents - previousCounter.priceCents >= 0
                  ? '+'
                  : ''
              }${money(lastCounter.priceCents - previousCounter.priceCents)} from round ${previousCounter.round} to ${lastCounter.round}.`}
        </p>
      )}
      {session.offers.length === 0 ? null : (
        <>
          <h4 className={`mt-1 ${HEADING}`}>Transcript</h4>
          <ul className="space-y-0.5">
            {session.offers.map((offer, index) => (
              <li
                key={`${offer.round}-${offer.by}-${index}`}
                className="flex flex-wrap items-baseline gap-2"
              >
                <span className={MUTED}>R{offer.round}</span>
                <span>{offer.by === 'farmer' ? 'You' : 'Counterparty'}</span>
                <span className="tabular-nums">{money(offer.priceCents)}</span>
                {offer.quantity === undefined ? null : (
                  <span className={`tabular-nums ${MUTED}`}>
                    {offer.quantity} {offer.unit ?? ''}
                  </span>
                )}
                <span className={`ml-auto ${MUTED}`}>
                  {cropDay(offer.yearIndex, offer.day)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <NegotiationResponseBubble session={session} />
      <ProbeLedger session={session} />
      <div className="mt-1 flex flex-wrap items-baseline gap-2">
        <span className={MUTED}>Agreed price</span>
        <span className="tabular-nums">
          {session.agreedPriceCents === null
            ? 'none yet'
            : money(session.agreedPriceCents)}
        </span>
        <span className={`ml-auto ${MUTED}`}>
          The reservation price is not shared.
        </span>
      </div>
      {canOffer ? (
        <NegotiationComposer session={session} onOpenTool={onOpenTool} />
      ) : null}
      {canSettle || canReopen || canOffer || session.status === 'accepted' ? (
        <div className="mt-1 flex flex-wrap gap-2">
          {canOffer ? (
            <button
              type="button"
              className="rounded border px-1.5 py-0.5 text-[10px] hover:bg-muted"
              onClick={() =>
                onOpenTool?.('withdraw_negotiation', {
                  sessionId: session.id,
                })
              }
            >
              Walk away
            </button>
          ) : null}
          {session.status === 'accepted' ? (
            <button
              type="button"
              disabled={!canSettle}
              title={settleReason ?? 'Settle at the agreed price.'}
              className="rounded border px-1.5 py-0.5 text-[10px] hover:bg-muted disabled:opacity-50"
              onClick={() =>
                onOpenTool?.('settle_negotiated_sale', {
                  sessionId: session.id,
                })
              }
            >
              Settle sale
            </button>
          ) : null}
          {session.status === 'accepted' &&
          !canSettle &&
          settleReason !== undefined ? (
            <span className={`self-center text-[10px] ${MUTED}`}>
              {settleReason}
            </span>
          ) : null}
          {canReopen ? (
            <button
              type="button"
              className="rounded border px-1.5 py-0.5 text-[10px] hover:bg-muted"
              onClick={() =>
                onOpenTool?.('reopen_negotiation', { sessionId: session.id })
              }
            >
              Reopen
            </button>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

type NegotiationRowProps = {
  sessions: readonly NegotiationSessionView[];
  onOpenTool?: (tool: string, prefill?: Record<string, unknown>) => void;
};

function negotiationRowKey(index: number, data: NegotiationRowProps): string {
  return data.sessions[index]?.id ?? String(index);
}

function NegotiationSessionRow({
  index,
  sessions,
  onOpenTool,
  style,
  ariaAttributes,
}: RowComponentProps<NegotiationRowProps>) {
  const session = sessions[index];
  if (session === undefined) return null;
  const sessionCount = sessions.filter(
    (entry) => entry.counterpartyId === session.counterpartyId,
  ).length;
  return (
    <NegotiationSessionCard
      session={session}
      sessionCount={sessionCount}
      style={style}
      ariaAttributes={ariaAttributes}
      {...(onOpenTool === undefined ? {} : { onOpenTool })}
    />
  );
}

export function NegotiationTab({
  book,
  onOpenTool,
}: {
  book: ContractTermsView;
  onOpenTool?: (tool: string, prefill?: Record<string, unknown>) => void;
}) {
  const sessions = book.negotiations ?? [];
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: 240,
    key: sessions.length,
  });
  const { listRef, onRowFocus } = useRowFocusScroll();
  if (sessions.length === 0) {
    return (
      <p className={EMPTY}>
        No open negotiations. Start one from a buyer or supplier card.
      </p>
    );
  }
  return (
    <div className="space-y-1 text-xs">
      <p className={`text-[10px] ${MUTED}`}>
        Hidden fields exist: reservation price and walk-away. Values are not
        shown - by design. The reservation price is the lowest price the other
        side would accept.
      </p>
      <List
        tagName="ul"
        style={{ maxHeight: 480 }}
        rowCount={sessions.length}
        rowHeight={rowHeight}
        rowComponent={NegotiationSessionRow}
        rowProps={{
          sessions,
          ...(onOpenTool === undefined ? {} : { onOpenTool }),
        }}
        rowKey={negotiationRowKey}
        defaultHeight={480}
        overscanCount={2}
        listRef={listRef}
        onFocus={onRowFocus}
      />
    </div>
  );
}

/** Contract book, receivables ledger and negotiation room in one tabbed card. */
export function ContractBook({
  book,
  onOpenTool,
}: {
  book: ContractTermsView | undefined;
  onOpenTool?: (tool: string, prefill?: Record<string, unknown>) => void;
}) {
  const [tab, setTab] = useState<BookTab>('contracts');
  if (book === undefined) return null;
  const onTabKey = (event: KeyboardEvent<HTMLDivElement>): void => {
    const index = TABS.findIndex((entry) => entry.id === tab);
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft')
      next = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TABS.length - 1;
    else return;
    event.preventDefault();
    setTab(TABS[next].id);
    event.currentTarget
      .querySelectorAll<HTMLButtonElement>('[role="tab"]')
      [next]?.focus();
  };
  const openContracts = (book.contracts ?? []).filter(
    (contract) => contract.status === 'open',
  ).length;
  const openSessions = (book.negotiations ?? []).filter(
    (session) => session.status === 'open',
  ).length;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline gap-2">
        <h3 className={HEADING}>Contract book</h3>
        <span className={`ml-auto text-[10px] ${MUTED}`}>
          {openContracts} open · {book.receivables?.length ?? 0} receivables ·{' '}
          {openSessions} negotiating
        </span>
      </div>
      {book.buyerDefaultHaircutPct === undefined ? null : (
        <p className={`text-[11px] ${MUTED}`}>
          Buyer default terms:{' '}
          {Math.round(book.buyerDefaultHaircutPct * 100)}% haircut
          {book.buyerDefaultCollectionDelayDays === undefined
            ? ''
            : `, ${book.buyerDefaultCollectionDelayDays}-day collection delay`}
          {book.buyerDefaultCollectionRecoveryPct === undefined
            ? ''
            : `, ${Math.round(book.buyerDefaultCollectionRecoveryPct * 100)}% recovered on collection`}
          .
        </p>
      )}
      <div
        role="tablist"
        aria-label="Contract book sections"
        className="flex flex-wrap gap-1"
        onKeyDown={onTabKey}
      >
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            aria-selected={tab === entry.id}
            onClick={() => setTab(entry.id)}
            className={`fb-focus rounded border px-2 py-0.5 text-xs ${
              tab === entry.id
                ? 'bg-foreground text-background'
                : 'hover:bg-muted'
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === 'contracts' ? (
          <ContractsTab book={book} onOpenTool={onOpenTool} />
        ) : tab === 'receivables' ? (
          <ReceivablesTab book={book} />
        ) : (
          <NegotiationTab book={book} onOpenTool={onOpenTool} />
        )}
      </div>
      {book.unpublished === undefined ||
      book.unpublished.length === 0 ? null : (
        <ul className={`space-y-0.5 text-[10px] ${MUTED}`}>
          {book.unpublished.map((item) => (
            <li key={item.field}>
              {item.field}: Not published ({item.reason})
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
