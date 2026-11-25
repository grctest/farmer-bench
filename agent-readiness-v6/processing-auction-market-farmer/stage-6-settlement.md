# Stage 6 — Settlement

## Stage verdict

Partially functional. Auction/cull cash, processor receivables, inventory lots and Night pickup settlement post through balanced ledger entries, but `settleDueProcessing` handles same-year dues only when no cross-year item is due, so a same-year pickup can wait a night (source-verified; runtime not re-probed).

## Scope

Follow auction/cull cash, processor receivables and `process_livestock` lots through `sell_product`: fees post once, pickups clear once, cash matches ledger, inventory/head/value change consistently, and NAV includes herds/inventory/receivables without double counting.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Auction/processor handlers M/A/E; `sell_product` via `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`. | source-verified |
| Provider schema / fallback / aliases | Sale admits `product`, `qty`/`quantity`, `channel`, `pickupDay`; price keys rejected by `PRODUCT_PRICE_ARGS`. | source-verified |
| Dispatcher validation | `validateToolArgs`; safe-integer quantities and gate checks. | source-verified |
| Handler | Auction posts `netCents` once (:418-430); processor books a `kind:'processing'` scheduled item; `sellLivestockProduct` removes lots by book value and posts cash (:763-817+). | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`, `#cullSettlementCents`; `src/farmbench/engine/market-system.ts#settleDueProcessing` (:713-733), `#settleProcessingItems` (:736-773). | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts:248-256` calls `settleDueProcessing` on Night only. | source-verified |
| Persisted state / invariants | Scheduled ids `PROC-{year}-{day}-{n+1}`, `processorDeliveryUsage` keys, inventory lots; `assertStateInvariants` checks scheduled, inventory and cash/ledger. | source-verified |
| Observation | `get_observation` due dates, `get_processor_queue` pickup risk, `buildObservation` cash flow. | source-verified |
| Ledger / NAV / scoring | Cash/receivables/inventory via `postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#deferredSaleClawbackCents`, `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`. | source-verified |

## Positive path

A processor receivable with `dueYearIndex = current year` and `dueDay <= today` is collected on Night, removed from `scheduled` once and credited to cash.

## Negative / guard path

Already-settled items are removed so no second credit; zero/negative amounts are skipped; a cross-year due item takes priority in the current branch (PA-04).

## Citations

`src/farmbench/engine/market-system.ts#settleDueProcessing` (:713-733), `#settleProcessingItems` (:736-773), `:248-256`; `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`; `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## Stage findings

- **PA-04 — Medium:** when any cross-year `kind:'processing'` item is due, `settleDueProcessing` settles only that set and skips same-year items until a later Night; the two due sets should be unioned.
