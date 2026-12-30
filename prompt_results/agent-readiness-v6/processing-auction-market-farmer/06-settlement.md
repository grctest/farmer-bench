# Stage 6 — Settlement

**Stage verdict: Functional.** Auction cash posts immediately; processor receivables post at send and collect once at Night; processed lots move into inventory and settle through `sell_product`; fees post once; NAV includes herds, inventory and receivables without double counting.

## Ledger and one-time posting

- `postLedgerEntry` (`src/farmbench/engine/ledger.ts`) and `postOnceKeyedLedgerEntry` are the only posting seams. Every cash mirror is recomputed with `accountBalanceCents(ledger, 'cash')` after posting.
- **Auction**: `livestockSaleBookValueEntries` (`src/farmbench/engine/livestock-value.ts:369`) debits `cash` for `netCents`, credits `livestock` for the book value removed, and books the margin to `livestock_sales` (or `losses` when negative). Balanced by construction (the helper throws if debits/credits disagree). Evidence: **source-verified**.
- **Processor (send_to_processing)**: the full claim (`fullCertifiedPayoutCents`) is debited to `receivables` at send; the scheduled row carries `amountCents` = collectible amount and optional `missedPickupCents`. At Night, `settleDueProcessing` → `settleProcessingItems` (`market-system.ts:1159`) posts:
  - missed-pickup write-off: debit `losses`, credit `receivables`, once-keyed `PROCESSING-MISSED-PICKUP:<id>:<missCount>`;
  - cash collection: debit `cash`, credit `receivables`, once-keyed `PROCESSING-PAYMENT:<id>`;
  - then removes the scheduled row.
  Evidence: **source-verified**.
- **processor_delivery**: same pattern, using `proceedsAccountId: 'receivables'` and a scheduled row; cash collects at Night via the same `settleProcessingItems`.
- **process_livestock → sell_product**: `process_livestock` mints an inventory lot priced from state-derived grade/weight; `sell_product` prices the lot via `settledLotPriceCents` (`market-sale-paths.ts#qualityAdjustedPriceCents` / `settledLotPriceCents`), ignoring caller price marks (`INVALID_SALE` on a price arg), and posts through `recordSale`/ledger.
- Fees: auction commission/yardage/shrink are applied once inside `cullSettlementCents`; processor standing/certification/late-sale multipliers are applied once in the payout computation. No second posting path exists.
- Head/value consistency: `removeHeadAndValue` (`livestock-value.ts`) enforces `valueRemoved + remaining === startingValue`, caps the write-down at book value, and re-apportions cohorts/poultry batches deterministically; `processedLotProvenance`/`headAlreadyRemovedFromLot` prevent removing the same head twice.

## Cross-year and scheduled durability

- `settleDueProcessing` compares `(item.dueYearIndex ?? clock.yearIndex) * 365 + item.dueDay <= now`, so next-year pickups settle after the year boundary. `send_to_processing` sets `dueYearIndex = yearIndex + 1` when `slot.slotDay > 365`; `processorPickupFromSale` does the same via `Math.floor((requested - 1) / 365)`. Evidence: **source-verified**.
- `settleDueProcessing` is private to `market-system.ts` and called from `createMarketSystem` under `if (clock.phase === 'night')` (`market-system.ts:571`) — a live Night caller. Evidence: **source-verified**.
- Scheduled row removal is unconditional after processing; a replay with the same clock finds no row (and would be blocked by the once keys anyway).
- No `processing`-kind scheduled-item invariant exists in `assertScheduledItems` (`invariants-extra.ts:807` only validates `contractor_booking`, `grant_payment`, `input_delivery`); `assertNonNegative` checks `dueDay >= 0`. With current bounds (`pickupDay` ≤ 730, `dueDay` normalised to 1..365) this does not fail. Evidence: **source-verified**.

## NAV

- `computeNav` / `computeDetailedNav` (`src/farmbench/engine/scoring.ts`) include:
  - `livestock` from `livestockNavValueCents` (`src/farmbench/engine/zone-observability.ts:397`) — scales the opening herd value by bounded head/health/condition ratios; a bought herd with no opening record is priced from live state rather than raw book value;
  - `inventory` at the lot-mark basis (with refused/unsellable haircuts);
  - `receivables` from `pricers.accountBalance(state, 'receivables')` (`scoring.ts:909`), settling at par.
- No double counting: a receivable is created when head is removed from `livestock` and the livestock book value is credited; on Night collection the receivable is credited to cash. `scoreFarmRun` returns both holding and forced bases.
- `lat.md/scoring.md` confirms single-authority valuation (`livestockNavValueCents` owns herd value; `FORCED_LIQUIDATION_HAIRCUTS` owns the 0.85 livestock haircut).

## Stage gates

- Settled/durable: yes — once-keyed ledger, cash mirrored, rows removed, NAV includes surviving herd + inventory + receivables.
- Invariants: no processing-specific invariant exists, but current accepted inputs stay inside the generic non-negative checks; PA-01 does not create a corrupting state, only wrong capacity accounting.
