# Stage 5 — Sale gate and price authority

Verdict: **Partial** — price and gate are engine-authoritative at every canning outlet, but `sell_product` offers no finished-lot selector (Medium F-04) and one outlet gives a weaker recovery hint (Low F-07). All current claims **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Result | Evidence class | Exact source symbol |
|---|---|---|---|
| Exposed | `sell_direct` and `sell_product` registered once each, markets domain, M/A/E | source-verified | `registry/market-channels.ts:463-472`; `registry/markets.ts:909-917`; `registry.ts:169`, `:172` |
| Reachable | Both become callable with a `processed_canning` lot (and `sell_product` is exposed when value-added stock/lines/batches exist) | source-verified | `registry.ts#availableToolsForState :1058-1088` |
| Executed | Both route through `finishedGoodSaleGate` and the shared settlement `sellSpotLot` | source-verified | `market-channels.ts:515`, `:876-894`, `:1204-1244`; `markets.ts#sellFinishedGoodLot :154-288` |
| Effective | `finishedGoodPriceCentsPerKg('processed_canning') = 1,200` is the sole register price; consumer prices echo in `ignoredArgs` | source-verified | `value-added-processing.ts#finishedGoodPriceCentsPerKg :206-214`; `PROCESSING_LINES.canning.salePriceCentsPerKg :104` |
| Gate parity | `sell_direct`, `sell_product`, specialty delivery, market-system processing settlement and food-bank donation all call `finishedGoodSaleGate` | source-verified | `market-channels.ts:877`, `markets.ts:185`/`:239`, `markets-specialty.ts:963`, `market-system.ts:1612`, `community.ts:429` |
| Lien | Both outlets use the resolved **lot id** for the lien guard | source-verified | `markets.ts:208-211`; `market-channels.ts#lienSaleStatusForLot :58`, `:766-768`, `:818-820` |
| Observable | Result carries price, revenue, lot, quantity and `ignoredArgs`; blocked sales return a code + enabling tool | source-verified | `markets.ts:948-959`; `market-channels.ts:876-894`, `:1126-1147` |
| Recoverable | `sell_product` cannot target a specific finished lot; a supplied `lotId` is not read by the finished-good branch | source-verified | `markets.ts:927-960`, `#sellFinishedGoodLot :180-191` (F-04) |
| Settled | `sellSpotLot` reduces inventory and posts cash/crop-sales ledger once; no caller price enters | source-verified | `markets.ts:251-287`; `engine/markets.ts#sellSpotLot :932` |

## Complete trace

- **Public tool/action and exact schema.** `sell_direct` (markets, M/A/E, action `sell_direct`) accepts `channel`/`buyer`/`buyerId`, `crop`/`cropId`, `quantity`/`qty`, `lotId`/`lot_id` and echoes price/grade keys (`market-channels.ts:472-593`, `:924-932`). `sell_product` (markets, M/A/E, action `sell_product`) accepts `product`/`productId`/`crop`/`product_id`, `quantity`/`qty`, plus the shared id keys; its finished-good branch reads only `product` and `quantity` (`markets.ts:918-938`). Price aliases are filtered from provider schemas (`input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS :752-762`).
- **Registration / availability predicate.** One entry each (`registry.ts#TOOL_BY_NAME :908-917`); `sell_product` is in `LIVESTOCK_ONLY_TOOLS` but explicitly re-admitted when processed inventory, a value-added line or a batch exists (`registry.ts:1041-1078`). `sell_direct` has no extra prerequisite.
- **Handler.** `sell_direct`: resolves channel and finished price (`:515`), checks buyer standing, contract review, channel type/crop acceptance and certification (`:490-579`), resolves a named lot or first eligible lot (`:592-683`), enforces the graded and finished-good gates (`:851-894`), computes standing-scaled `channelPrice` from the engine base price `finishedPrice ?? marketPrice` (`:1149-1170`, `:1192-1196`), applies `settledLotPriceCents` (`:1204-1244`), and posts settlement (`:1250+`). `sell_product`: if `finishedGoodPriceCentsPerKg(product)` resolves, calls `sellFinishedGoodLot` (`:927-960`); otherwise it handles livestock products and redirects crops to sale tools (`:962-1040`).
- **Engine mutation.** `sellFinishedGoodLot` (`markets.ts:154-288`) requires a positive quantity, buyer standing and contract review, picks a saleable `processed_canning` lot — `find(quantity ≥ requested) ?? saleableLots[0] ?? lots[0]` (`:180-193`) — applies `finishedGoodSaleGate` and `gradedLotSaleGate` (`:183-186`, `:212-215`, `:239-250`), verifies batch/lineage (`:216-238`), enforces lien guard on the resolved `lot.id` (`:208-211`), and calls `sellSpotLot` with the register price as the engine-owned reference (`:251-267`). Caller `price`/`grade` keys are never read.
- **Scheduler/Night caller.** Sales are synchronous tool calls; Night market-system settlement (`engine/market-system.ts#settleDueProcessing` vicinity, `:1612`) applies the same gate.
- **Persisted state and invariants.** `state.inventory` lot quantity falls; `state.ledger` and `finance.cashCents` update via `sellSpotLot`; `marketSalePaths` counters and buyer standing persist. The invariant hub checks cash/ledger equality and lot uniqueness (`invariants.ts#assertUniqueIds :1374-1377`, finance sweep).
- **Observation/alert.** Engine price and expected revenue are published by `get_value_added_status` (`registry/value-added-processing.ts:242-300`), `valueAddedObservation` (`observe-alerts.ts#valueAddedObservation :2336-2341`) and sales observation slices (`engine/observe-views.ts:1280`); pending expiry alerts name `sell_direct` (`observe-alerts.ts:2289`).
- **Ledger/NAV settlement.** `sellSpotLot` credits cash and debits inventory for the settled quantity/price; `recordBuyerSale` updates standing (`markets.ts:268-273`). For finished goods the register price is not capped by booked value for non-flower goods: `settledLotPriceCents` is called without `valueCents` and without `grade` for a non-flower finished good (`market-channels.ts:1204-1211`), consistent with the resolved CL-01/CL-02 cost-basis-only behavior.

## Failure paths (source-verified)

| Condition | Outlet | Code / behavior |
|---|---|---|
| Spoiled / past shelf life | both | `EXPIRED_PRODUCT`, enabling tool `dispose_expired_finished_good` in `sell_product`/status; `sell_direct` names `get_food_safety_status` (F-07) |
| Treatment withdrawal / traceability | both | `WITHDRAWAL_ACTIVE` / `TRACEABILITY_INCOMPLETE` / `RESIDUE_REJECTED` via `finishedGoodSaleGate` (`value-added-processing.ts:625-666`) |
| Pledged lot | both | `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` |
| Bad channel or crop | `sell_direct` | `UNKNOWN_CHANNEL`, `NOT_SELLABLE`, `VALIDATION_ERROR` (`market-channels.ts:476-555`) |
| Caller price/grade | both | echoed in `ignoredArgs`; price aliases absent from provider schema |

## Resulting findings

- **F-04 (Medium)** `sell_product` has no finished-lot selector; a supplied `lotId` is silently unused (`markets.ts:927-960`).
- **F-07 (Low)** `sell_direct` maps an expired finished good to `get_food_safety_status` instead of `dispose_expired_finished_good` (`market-channels.ts:886-889`).

## Limits

- No fixed-seed dispatcher probe was run; settlement and price authority are traced statically only.
