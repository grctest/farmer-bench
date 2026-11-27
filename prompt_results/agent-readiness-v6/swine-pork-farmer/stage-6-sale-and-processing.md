# Stage 6 — Sale and processing

Stage verdict: **Fully functional by source**.

## Scope

`manage_livestock sell/auction/collect product=pork unit=kg`, `send_to_processing`, `sell_product product=pork`, curing via `process_livestock` → `build_processing_line` → `process_value_added_batch`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `manage_livestock sell/auction/collect product=pork unit=kg`, `send_to_processing`, `sell_product product=pork`, curing via `process_livestock` → `build_processing_line` → `process_value_added_batch`. | source-verified |
| Reachable | `sell_product` (markets.ts:654), `send_to_processing` (markets.ts:1057), raw-meat collect (registry-livestock.ts:313-322), value-added tools (value-added-processing.ts registry). | source-verified |
| Executed | Registered once each; `NON_ANIMAL_LIVESTOCK_PRODUCTS`/`WEANED_LIVESTOCK_PRODUCTS` avoid double write-off. | source-verified |
| Effective | A single `livestockSaleGate` enforces arrival/quarantine/withdrawal/certificate across all outlets; `PROCESSING_LINES.curing` accepts `pork` alias; `processValueAddedBatch` consumes raw kg. | source-verified |
| Observable/recoverable | Processor queue, weight class, withdrawal and hold reasons are observable. | source-verified |
| Settled/durable | Cash/receivable and finished-good inventory post once; caller price keys are ignored. | source-verified |
| Repeatable/economical | Send market-weight hogs to processing, collect the receivable, then cure a pork lot and sell the finished good with one cash posting each. / Sell a hog under withdrawal or without a movement certificate; assert the shared gate rejects every outlet and no lot/value changes. | source-verified |

## Complete trace

- **Public tool / action and schema:** `manage_livestock sell/auction/collect product=pork unit=kg`, `send_to_processing`, `sell_product product=pork`, curing via `process_livestock` → `build_processing_line` → `process_value_added_batch`.
- **Registration and availability predicate:** `sell_product` (markets.ts:654), `send_to_processing` (markets.ts:1057), raw-meat collect (registry-livestock.ts:313-322), value-added tools (value-added-processing.ts registry).
- **Handler:** Registered once each; `NON_ANIMAL_LIVESTOCK_PRODUCTS`/`WEANED_LIVESTOCK_PRODUCTS` avoid double write-off.
- **Engine mutation:** A single `livestockSaleGate` enforces arrival/quarantine/withdrawal/certificate across all outlets; `PROCESSING_LINES.curing` accepts `pork` alias; `processValueAddedBatch` consumes raw kg.
- **Scheduler / Night caller:** Processor receivable settles on pickup day; `advanceProcessingNight` advances shelf life.
- **Persisted state and invariants:** Integer kg/head lots; `consumeInventoryQuantity` and `removeHeadAndValue` preserve value identity.
- **Observation / alert:** Processor queue, weight class, withdrawal and hold reasons are observable.
- **Ledger / NAV / settlement:** Cash/receivable and finished-good inventory post once; caller price keys are ignored.

Exact source symbols: src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate; src/farmbench/engine/livestock-processing.ts#processorDeliverySlots; src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES; src/farmbench/engine/value-added-processing.ts#processValueAddedBatch; src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents.

## Positive path

Send market-weight hogs to processing, collect the receivable, then cure a pork lot and sell the finished good with one cash posting each.

## Negative / guard path

Sell a hog under withdrawal or without a movement certificate; assert the shared gate rejects every outlet and no lot/value changes.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
