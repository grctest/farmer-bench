# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

Runtime status: **not re-probed** (see `07-probe.md`, `verification.md`).

## What the source shows

- Cash: `postSpecialtySettlement` posts `cash` debit / `crop_sales` credit for
  any payable > 0 (`markets-specialty.ts:1800-1822`); malting, IP and canola
  diversion all pass through it (`:1192`, `:1562`, `:1611`).
- Inventory: the sold quantity is consumed before posting
  (`markets-specialty.ts:1195-1199`, `1565-1569`, `1614-1618`).
- NAV: no direct write; NAV reads cash and lot values, so settlement moves it
  only through those.
- Receivables: none in this path.
- Buyer standing: no specialty buyer standing is written by settlement; only
  the processor-slot counters in `marketSalePaths.directSales` are touched
  (`markets-specialty.ts:1681-1710`, `1835-1857`). The terms trap text promises
  "chip away at counterparty standing" for missed windows
  (`specialty-contracts.ts:887`), but no code implements it.

## What is broken or missing

- **Document evidence is a string list.** `SignedSpecialtyContract.documents`
  holds ids (`markets-specialty.ts:603-606`); settlement checks membership
  only (`:1022-1038`). No content, no hash, no link to a persisted record - the
  "filed documents" requirement is self-certified.
- **Standing consequence is prose-only.** The ethanol programme trap
  (`specialty-contracts.ts:887`) has no settlement effect; no standing is
  changed on a missed specialty delivery.
- **Deadlines are not enforced at settlement.** `settle_specialty_contract`
  never checks `contract.deliveryDay`/`deliveryYearIndex` against the clock;
  a late settlement pays the same premium, and the shortfall charge only
  applies to `committedQuantity` on recurring contracts
  (`markets-specialty.ts:1401-1408`).
- **Contract settlement is not once-keyed.** `settledLotIds` prevents the same
  lot twice (`:1039-1045`, `:1884-1903`), but a second different lot against
  the same contract is allowed until the contract's committed quantity (if
  any) is exhausted - there is no quantity accounting for non-recurring
  programmes.

## How to fix

1. Persist evidence rows per document and gate settlement on them.
2. Apply a standing consequence for late or missed specialty deliveries
   through `recordBuyerSale`/`getBuyerStanding`.
3. Enforce the delivery window (or a published late fee) at settlement.
4. Track delivered quantity per contract and close the contract when the
   committed quantity is met.
