# Stage 4 — Collection

**Question:** can the agent settle due collections and receivables against delivery, and are buyer defaults punished with a haircut and recoverable collection?

## Intended behavior (design docs)

`lat.md/marketing-channels.md#Forward contracts and collections`: `settleDueCollections` collects receivables, with `BUYER_DEFAULT_HAIRCUT_PCT` pricing default and `buyerDefaultKey`/`clearBuyerDefaultMarkers` tracking/clearing markers. `lat.md/finance.md#Ledger` requires every movement to be a balanced posting; `lat.md/scoring.md#NAV and outcomes` discounts deferred receivables in NAV.

## What works now (seed 1, probe c)

| Mechanic | Current source | Probe verdict |
|---|---|---|
| Deferred delivery creates receivable | `settleDueForwardContracts` `src/farmbench/engine/marketing-contracts.ts:473-655` (delivery at contract slot, `sellSpotLot(..., 'receivables', ...)` `:781-792`) | OK; 100 bu deferred contract → status `pending_payment`, `receivableCents:46,000`, `settlementCents:46,000`, `deliveredQuantity:100`, cash unchanged (receivable, not cash) |
| Payment collection | `marketing-contracts.ts:483-555` (evening only) | OK; at day 30 evening → status `settled`, `receivableCents:0`, cash +46,000 (10,000,000 → 10,046,000) |
| Buyer-default haircut | `marketing-contracts.ts:496-645`, `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` `:46` | OK; with `buyerDefaultKey` in `programsState.applications`: receivable 46,000 → cash +23,000 (50% haircut), `marketing` debit 23,000, `receivables` credit 46,000, balanced |
| Delayed collection of haircut | `marketing-contracts.ts:561-642` + `settleDueCollections` `:76-124` | OK; a `collection` scheduled item for 23,000 due day 60 is created; at day 60 evening cash +23,000 and no collections remain |
| Default markers | `marketing-contracts.ts:587-608`, `recordDefaultReputation` `:644` | OK; standing 70→45, `blacklistedBuyers:['elevator_b']`, notices `BUYER_DEFAULT` + `COLLECTION_PENDING`, reputation hit |
| Appeal restores both sides | `appeal_contract_default` `src/farmbench/tools/registry/market-channels.ts:48`, `clearBuyerDefaultMarkers` `marketing-contracts.ts:61` | Wired; a granted appeal clears the blacklist and the buyer's `buyer_default:` applications (`:117-128`). Code-verified (CDM-08, Medium FIXED) |
| Invariants | `assertStateInvariants` | OK after delivery, payment, default and collection |

## What is broken or missing now

- No functional break in the collection path was found; all postings are balanced and state-valid. The residual concerns are the solver-fee/calibration ones already recorded in stage 2: the deferred-pay storage fee helper (`deferredPayStorageFeeCents`, `calibrated-finance.ts:96`) is never charged on this path, so the published 5¢/bu/month deferred-pay storage term is cosmetic (part of CDM-12).
- The haircut half is booked as a 30-day-later collection rather than a write-off (`marketing-contracts.ts:561-563`), so a "default" costs the agent only a 30-day cash-timing lag, not a permanent loss. This is a deliberate published mechanic, not a bug; document it in `lat.md/marketing-channels.md#Forward contracts and collections` if a permanent loss is intended.
- `appeal_contract_default` rebuilds `programsState` as `{ applications, funds }` (`market-channels.ts:137-140`), dropping any other `programsState` keys; no current caller depends on such keys, but it is a latent state-loss seam.

## Exact fixes

1. Charge `deferredPayStorageFeeCents()` in the deferred-pay payment settlement (`marketing-contracts.ts:496-532`) so the published storage term reaches cash (CDM-12).
2. Preserve all `programsState` keys in the appeal write (`market-channels.ts:137-140`) by spreading the prior object instead of reconstructing it.
3. Keep `settleDueCollections`' evening-only gate and the balanced `cash`/`marketing`/`receivables` posting (`marketing-contracts.ts:76-124`, `:505-532`) — they are the load-bearing correctness of this stage. Add a regression that a buyer default loses 50% now and recovers it exactly 30 days later, with `assertLedgerBalanced` at both points.
