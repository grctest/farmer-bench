# Stages 3-4: Price helper and Sale tool

## Stage 3 — Price helper

Design intent: [[lat.md/marketing-channels]] and [[lat.md/crop-operations]] say finished lots are priced from the engine register, never from a caller mark.

| Field | Trace |
|---|---|
| Public tool/action & schema | `finishedGoodPriceCentsPerKg(productId)` (engine/value-added-processing.ts:206-214). Returns `PROCESSING_LINES[kind].salePriceCentsPerKg` for `processed_<kind>`, else `undefined`. |
| Registration / availability | Internal engine helper (also surfaced through `get_value_added_status` at tools/registry/value-added-processing.ts:172). |
| Handler | n/a |
| Engine mutation | None (pure). |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | Derived only from the frozen `PROCESSING_LINES` register. |
| Observation/alert | Reported as `salePriceCentsPerKg` and `expectedRevenueCents` in the status tool. |
| Ledger/NAV settlement | Feeds the sale price (stage 4). |
| Source symbol | engine/value-added-processing.ts:206 |
| Evidence class | source-verified |

Live callers found (prompt asked for the caller chain):
- tools/registry/markets.ts:159 (`sellFinishedGoodLot` sets `priceCentsPerKg`)
- tools/registry/markets.ts:853 (`sell_product` branches on the register price before dispatching)
- tools/registry/market-channels.ts:461 (`sell_direct` finished-good branch)
- tools/registry/value-added-processing.ts:172 (status readout)

It is therefore not advisory-only. (Enhancement pass: the original listed three callers and omitted markets.ts:853; corrected from current source.)

## Stage 4 — Sale tool

Design intent: [[lat.md/marketing-channels]] says `sell_product`/`sell_direct` accept `processed_*` lots, price them from the register and post cash; caller prices are ignored.

| Field | Trace |
|---|---|
| Public tool/action & schema | `sell_product` (phase `M/A/E`), tools/registry/markets.ts:838-886; args `product`/`productId`/`crop`/`product_id`, `quantity`/`qty`. `sell_direct` (market-channels.ts) also accepts finished lots. |
| Registration / availability | `sell_product` is in `LIVESTOCK_ONLY_TOOLS` (tools/registry.ts:742) and is available when the farm has livestock **or** value-added inventory/lines/batches (tools/registry.ts:751-770). So a processing-only farm unlocks it once a line exists. |
| Handler | `sell_product` invoke tools/registry/markets.ts:844; finished-good branch at :853 dispatches to module-local `sellFinishedGoodLot` (:145). |
| Engine mutation | `sellFinishedGoodLot` validates the lot, runs `finishedGoodSaleGate`, then calls `sellSpotLot` (engine/markets.ts:851) with `priceIsStateDerived=true` and `authoritativePriceCentsPerUnit=priceCentsPerKg` (:215-231). Inventory is reduced and cash posted by `sellSpotLot`; `recordBuyerSale` updates standing (:232). |
| Scheduler/Night caller | n/a (synchronous sale). |
| Persisted state & invariants | `state.inventory`, `state.ledger`, `state.finance.cashCents`, buyer standing. |
| Observation/alert | `finishedGoodSaleGate` blocks are returned as explicit codes (`EXPIRED_PRODUCT`, `WITHDRAWAL_ACTIVE`, `RESIDUE_REJECTED`) at markets.ts:203-214. |
| Ledger/NAV settlement | Cash debit / crop-sales credit via `sellSpotLot`; cash mirror refreshed from `accountBalanceCents(ledger,'cash')` at markets.ts:244. |
| Source symbol | `sell_product` tools/registry/markets.ts:838; `sellFinishedGoodLot` :145 |
| Evidence class | source-verified |

Result: the finished-good sale path is exposed, reachable, executed and effective. The prompt's premise that the register "may be advisory-only while sellFinishedGoodLot uses a caller price" is **false in current source**: the register is the price and caller price keys are ignored.
