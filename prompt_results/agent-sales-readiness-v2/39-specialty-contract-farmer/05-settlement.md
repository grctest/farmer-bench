# Stage 5 - Settlement

Does `identityPreservedSettlementCents` post the programme premium to cash or a
receivable?

## What works

- `identityPreservedSettlementCents`
  (`src/farmbench/engine/specialty-contracts.ts:358-377`) is called by
  `settle_specialty_contract` (`markets-specialty.ts:1384-1389`) and its result
  is the payable base when persisted gates are in play (`:1413-1417`).
- `postSpecialtySettlement` (`markets-specialty.ts:1754-1917`) posts the
  payable to `cash` (debit) and `crop_sales` (credit) through
  `postLedgerEntry` and re-derives `finance.cashCents` (`:1800-1822`). It is
  **cash, not receivable**; there is no receivable leg in this path.
- The lot is consumed with `consumeInventoryQuantity` before posting
  (`:1613-1619`), and the certification premium (same gate as spot) is applied
  to the payable (`:1773-1792`).
- The malting branch settles `maltingBarleySettlementCents` with feed fallback
  (`markets-specialty.ts:1555-1561`), and shortfall/oversupply are subtracted
  from the payable (`:1392-1417`).

## What is broken or missing

- **Malting receipt mismatch.** The cash posted is `maltingSettlementCents`
  (`markets-specialty.ts:1562-1573`), but the response's `settlementCents` is
  `amount` - the commodity-based `contractSettlementCents`
  (`:1352-1356`, `:1575`) - and `ipSettlementCents` is also reported
  (`:1585`). An agent reconciling the receipt to cash sees the wrong number.
- **No receivable path.** The prompt asks whether the premium lands in cash or
  a receivable; only cash exists. A deferred specialty payment (common in
  specialty contracts) cannot be represented.
- **Premium is not tied to a buyer quote.** `ipPremiumCentsPerBu` is the engine
  table constant capped at `MAX_IP_PREMIUM_CENTS_PER_BU`
  (`markets-specialty.ts:1363-1368`), not a catalog/buyer quote.
- **Settlement without a contract can still pay a premium.** With a sampled
  persisted identity and no `contractId`, `usesPersistedGates` is true
  (`:1157-1161`) and the premium is paid without a signed contract or filed
  documents (`:1079-1085`).
- **`quantity: lot.quantity` is passed to `settledLotPriceCents`** even when a
  smaller `quantity` is sold (`:1275-1276`), so per-unit delivery-miss penalties
  are diluted on partial sales.

## How to fix

1. Report the actually posted figure (`settlementCents: maltingSettlementCents`
   and `payableCents` already set by `postSpecialtySettlement`) and label
   `commoditySettlementCents` separately.
2. Add an optional receivable settlement mode with a due day, mirroring the
   forward-contract receivable.
3. Require a signed contract for any programme premium, or add a published
   no-contract price band.
4. Pass the sold `quantity`, not `lot.quantity`, to `settledLotPriceCents`.
