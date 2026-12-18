# Stage 3 — Receivable posting

**Question:** does a deferred payment post a receivable without disturbing cash, then settle it into cash at Night?

**Docs:** `lat.md/finance.md#Ledger`, `lat.md/finance-night.md#Night finance internals`, `lat.md/marketing-channels.md#Forward contracts and collections`.

## What works

- **Deferred-pay contracts.** `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts`, line 437) reaches `src/farmbench/engine/marketing-contracts.ts#signForwardContract`, which requires `paymentDay` for `type: 'deferred_pay'` (lines 435–438) and derives `paymentYearIndex`, rolling to the next year when payment precedes delivery (lines 520–531).
- **Delivery posts the receivable.** `settleDueForwardContracts` delivers the crop through `sellSpotLot` with `settlementAccount: 'receivables'` (line 1291), accumulates `receivableCents` from the sale revenue (lines 1313–1315) and persists it on the contract with status `pending_payment` (lines 1462–1475). `sellSpotLot` posts a `receivables` debit and leaves `finance.cashCents` unchanged for this case (`markets.ts` lines 1048–1054).
- **Night settles it.** The market system calls `settleDueForwardContracts(next, clock, grainHandling)` at `src/farmbench/engine/market-system.ts` line 548. Due deferred payments are selected when `postingClock.phase === 'evening'` and the payment date has arrived (`marketing-contracts.ts` lines 863–875). Settlement posts `cash` debit / `receivables` credit, applies the buyer-default haircut to `marketing`, and re-derives `finance.cashCents` from the ledger (lines 885–935).
- **Other receivable producers follow the same model.** Processor deliveries post to `receivables` and schedule a `processing` item (`src/farmbench/tools/livestock/registry-livestock-depth.ts` lines 817–839; `src/farmbench/tools/registry/markets.ts` lines 1902–1925); `settleDueProcessing` pays it into cash at Night and mirrors cash (`market-system.ts` lines 1124–1173). Disaster aid posts a receivable and a scheduled `grant_payment` (`src/farmbench/tools/registry/disaster-aid.ts` lines 257–307); `grantReceiptsNight` pays cash against the receivable and mirrors cash (`src/farmbench/engine/finance/transfers-night.ts` lines 259–326).

## What is broken or missing

- **No receivable-to-ledger invariant.** Nothing checks that the `receivables` account equals the sum of outstanding contract receivables, processing payouts and aid payments. A missed settlement would leave a permanent receivable asset (counted at par in NAV) while cash and the ledger stay equal, so the cash-equality hub cannot see it. The only backstop is the individual settlement key.
- **The deferred-pay settlement lives in the market system, not the finance composer.** `settleDueForwardContracts` runs at the evening close (`market-system.ts` line 548), so it is absent from the documented Night finance order in `lat.md/finance-night.md`. Agents reading the docs would plan for a settlement the docs do not place.
- **Buyer nonpayment is not reachable end-to-end.** `buyerDefaultKey` is read by deferred-pay settlement, but `lat.md/marketing-channels.md#Forward contracts and collections` states no public workflow writes the marker.
- `grantReceiptsNight` removes every due `grant_payment` from `scheduled` even when its once-key short-circuits the posting (`transfers-night.ts` line 280 `continue`, removal at 319–323). In committed-state play the key can only exist if the same item already paid, so this is a robustness edge rather than a live loss.

## Evidence

- source-verified: `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`; `src/farmbench/engine/markets.ts#sellSpotLot`; `src/farmbench/engine/market-system.ts#createMarketSystem` line 548 and `#settleDueProcessing`; `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight`; `src/farmbench/tools/registry/disaster-aid.ts`.
- static-chain (deferred pay): `sign_marketing_contract` → `signForwardContract` → `settleDueForwardContracts` delivery → `sellSpotLot('receivables')` → Night `settleDueForwardContracts` → `postLedgerEntry(cash/receivables)` → `finance.cashCents = accountBalanceCents(ledger, 'cash')`.
- static-chain (processing): `send_to_processing` → receivable post + `processing` schedule → Night `settleDueProcessing` → cash mirror.
