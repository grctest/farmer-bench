import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import type { ContractTermsView } from '@/game/desk-views';
import { money } from '@/lib/format';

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
                  <Badge variant="outline">{row.variant}</Badge>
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

function ContractsTab({
  book,
  onOpenTool,
}: {
  book: ContractTermsView;
  onOpenTool?: (tool: string) => void;
}) {
  const contracts = book.contracts ?? [];
  return (
    <div className="space-y-2">
      <VariantComparison book={book} />
      {contracts.length === 0 ? (
        <p className={EMPTY}>No forward, basis, HTA or min-price contracts.</p>
      ) : (
        <ul className="space-y-1">
          {contracts.map((contract) => (
            <li
              key={contract.id}
              className="rounded border border-border/50 p-1.5 text-xs"
            >
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-mono">{contract.id}</span>
                <Badge variant="outline">{contract.variant}</Badge>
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
                  {contract.deliveredQuantity}/{contract.quantity}{' '}
                  {contract.unit} delivered ·{' '}
                  {Math.round(contract.remainingQuantity * 100) / 100} left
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
                    <dd className="text-right">
                      {contract.htaPriced ? 'yes' : 'no'}
                    </dd>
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
          ))}
        </ul>
      )}
      <div className="space-y-0.5 border-t border-border/50 pt-1 text-[11px]">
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
        </p>
      </div>
    </div>
  );
}

function ReceivablesTab({ book }: { book: ContractTermsView }) {
  const receivables = book.receivables ?? [];
  const total = receivables.reduce((sum, row) => sum + row.amountCents, 0);
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-baseline gap-2 text-xs">
        <span>Outstanding</span>
        <span className="ml-auto font-medium tabular-nums">{money(total)}</span>
      </div>
      {receivables.length === 0 ? (
        <p className={EMPTY}>No outstanding buyer receivables.</p>
      ) : (
        <table className="w-full text-xs">
          <thead>
            <tr className={`text-left ${MUTED}`}>
              <th scope="col">Contract</th>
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
              <tr key={row.contractId} className={TABLE_ROW}>
                <td className="font-mono">{row.contractId}</td>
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
        A receivable is cash the buyer still owes; a buyer default haircuts it.
      </p>
    </div>
  );
}

function NegotiationTab({ book }: { book: ContractTermsView }) {
  const sessions = book.negotiations ?? [];
  if (sessions.length === 0) {
    return <p className={EMPTY}>No negotiation sessions on file.</p>;
  }
  return (
    <ul className="space-y-1 text-xs">
      {sessions.map((session) => (
        <li key={session.id} className="rounded border border-border/50 p-1.5">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-mono">{session.id}</span>
            <Badge variant="outline">{session.status}</Badge>
            <span className={MUTED}>
              {session.counterpartyId} · {session.counterpartyKind}
            </span>
            <span className="ml-auto tabular-nums">
              {session.offers.length === 0
                ? 'no offers'
                : `round ${Math.max(...session.offers.map((offer) => offer.round))}/${session.maxRounds}`}
            </span>
          </div>
          <p className={`mt-0.5 ${MUTED}`}>
            {session.subjectKind}
            {session.subjectId === undefined ? '' : ` · ${session.subjectId}`} ·
            opened {cropDay(session.openedYearIndex, session.openedDay)}
            {session.expiresDay === undefined
              ? ''
              : ` · expires ${cropDay(session.expiresYearIndex ?? 0, session.expiresDay)}`}
            {session.relationshipScore === undefined
              ? ''
              : ` · relationship ${session.relationshipScore}/100`}
          </p>
          {session.offers.length === 0 ? null : (
            <ul className="mt-1 space-y-0.5">
              {session.offers.map((offer, index) => (
                <li
                  key={`${offer.round}-${offer.by}-${index}`}
                  className="flex flex-wrap items-baseline gap-2"
                >
                  <span className={MUTED}>R{offer.round}</span>
                  <span>{offer.by === 'farmer' ? 'You' : 'Them'}</span>
                  <span className="tabular-nums">
                    {money(offer.priceCents)}
                  </span>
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
          )}
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <span className={MUTED}>Agreed price</span>
            <span className="tabular-nums">
              {session.agreedPriceCents === null
                ? 'none yet'
                : money(session.agreedPriceCents)}
            </span>
            <span className={`ml-auto ${MUTED}`}>
              Walk-away price: hidden by the engine
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Contract book, receivables ledger and negotiation room in one tabbed card. */
export function ContractBook({
  book,
  onOpenTool,
}: {
  book: ContractTermsView | undefined;
  onOpenTool?: (tool: string) => void;
}) {
  const [tab, setTab] = useState<BookTab>('contracts');
  if (book === undefined) return null;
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
      <div
        role="tablist"
        aria-label="Contract book sections"
        className="flex flex-wrap gap-1"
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
          <NegotiationTab book={book} />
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
