# Stage 05 — Sale gate and price authority

## Stage verdict

**Partially pass.** The expiry/withdrawal gate is enforced at every outlet and at engine settlement. Caller-supplied prices are ignored. The `gradedLotPriceCentsPerKg` register price, however, is only used by `sell_direct`; `sell_spot` and `settle_elevator` book the graded lot's value as a *ceiling* over the market quote, so the advertised packhouse premium can be forfeited at those outlets.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Exposed | Outlet registrations | `sell_direct` (`market-channels.ts:499`), `sell_product` (`markets.ts:1372`), `sell_spot` (`markets-tool-sell-spot.ts:123`), `settle_elevator` (`logistics.ts:1486`), `donate` (`community.ts:1415`) | source-verified |
| Exposed | `sell_direct` and `sell_product` accept `processed_*` | `sell_direct` resolves `finishedPrice = finishedGoodPriceCentsPerKg(crop)` (`market-channels.ts:547`) and prices finished goods from the register; `sell_product` routes finished goods to `sellFinishedGoodLot` (`markets.ts:1387-1400, 185-300`) | source-verified |
| Exposed | Caller prices/grade ignored | `sell_direct` collects `FINISHED_GOOD_PRICE_ARGS`, `IGNORED_SALE_PRICE_ARGS`, `grade`, `gradeId` into `ignoredArgs` (`market-channels.ts:983-992`); `sell_product` echoes `ignoredArgs` for finished goods (`markets.ts:1395-1406`); `sellSpotLot` ignores caller price unless `priceIsStateDerived` (`markets.ts:1041-1052`) | source-verified |
| Reachable | Every outlet resolves the persisted lot and grade | `sell_direct` resolves the lot by requested id or eligible lot (`market-channels.ts:600-705`); `sell_spot` resolves by lot or crop (`markets-tool-sell-spot.ts:400-425`); `settle_elevator` by lot id (`logistics.ts:1545-1552`); `sell_product` selects saleable lots (`markets.ts:197-210`) | source-verified |
| Executed | Gate is enforced at every outlet | `sell_direct` explicit `gradedLotSaleGate` (`market-channels.ts:890-909`) plus `lotSettlementGuard` (`964`); `sell_spot` via `lotSettlementGuard` (`markets-tool-sell-spot.ts:447`) and `sellSpotLot` (`markets.ts:1004`); `settle_elevator` `gradedLotSettlementBlock` (`logistics.ts:1612-1625`) plus guard (`1631`); `sell_product` `gradedLotSaleGate` (`markets.ts:228`) and `lotSettlementGuard` (`270`); community `deliver_to_coop`/`donate` guards (`community.ts:617, 1514`) and neighbor `neighbourSaleBlock` (`engine/community.ts:417-426`) | source-verified |
| Effective | Gate blocks expired/withdrawal lots at engine level | `sellSpotLot` invokes `gradedLotSettlementBlock` before any mutation (`markets.ts:1004-1009`; `value-added-processing.ts:532-556`) | source-verified |
| Effective | Price authority is caller-proof | `finishedGoodPriceCentsPerKg` derives from `PROCESSING_LINES` (`value-added-processing.ts:211-218`); `gradedLotPriceCentsPerKg` derives from `lot.valueCents / lot.quantity` (`:467-480`); neither reads caller input | source-verified |
| Effective | Price authority is *consistent* across outlets | **No.** `gradedLotPriceCentsPerKg` has exactly one caller, `market-channels.ts:891` (`sell_direct`), which sets `marketPriceCentsPerUnit = max(channelPrice, gradedRegisterPrice)` (`:1322`) with `bookValueIsCostBasisOnly: true`. `sell_spot` passes only the market quote and `valueCents` (`markets-tool-sell-spot.ts:636-676`), so `settledLotPriceCents` pays `min(bookValuePerUnit, gradeAdjustedMarketPrice)` (`market-sale-paths.ts:882-905`); `settle_elevator` does the same. | source-verified |
| Effective | Finished-good gate is still the same at all outlets | **No.** `finishedGoodSaleGate` is called by `sell_direct`, `sell_product` and community paths, but `sell_spot` has no call; the engine-level `sellSpotLot` only calls `gradedLotSettlementBlock` (graded-only). A `processed_*` lot cannot currently get a `sell_spot` crop quote, so this is a defence-in-depth gap rather than an open exploit (F-11). | source-verified |
| Observable | Grade/price readouts disclose the authority | `sell_direct` echoes `gradedRegisterPriceCentsPerKg` (`market-channels.ts:1461-1466`); `get_value_added_status` publishes line profiles and batch shelf life (`registry/value-added-processing.ts:226-320`) | source-verified |
| Settled / durable | Sales post once and update inventory | `sellSpotLot` consumes inventory, credits `crop_sales`, debits cash (`markets.ts:1074-1120`); `sell_direct` adds channel labour and standing updates; `sell_product` routes `sellFinishedGoodLot` to the same engine | source-verified |

## End-to-end trace

| Trace point | Exact source |
|---|---|
| Public tools | `sell_direct` (`market-channels.ts:499`), `sell_product` (`markets.ts:1372`), `sell_spot` (`markets-tool-sell-spot.ts:123`), `settle_elevator` (`logistics.ts:1486`), `dispose_expired_finished_good` (`registry/value-added-processing.ts:326`) |
| Schema | `sell_direct` accepts `crop`, `channel`, `quantity`, optional `lotId`, and price/grade args that are ignored; `sell_product` accepts `product`/`quantity` and ignores finance price aliases; `sell_spot` requires `crop`/`cropId`; `settle_elevator` accepts `lot_id` or legacy preview fields. |
| Registration / availability | `sell_direct` in `markets` domain, `M/A/E`; `sell_product` is livestock-gated but stays visible for processed inventory/lines (`registry.ts:1116-1140`); `sell_spot`/`settle_elevator` in `markets`/`logistics`, `M/A/E`. |
| Handler | `market-channels.ts:499-1500`; `markets.ts:1372-...`; `markets-tool-sell-spot.ts:123-990`; `logistics.ts:1486-...` |
| Engine mutation | `sellSpotLot` (`markets.ts:951-1130`) via all outlets; `consumeInventoryQuantity`; ledger post. |
| Scheduler / Night | Synchronous sale; no work order. `advancePostharvestNight` writes down expired lots (`labor-system.ts:567`). |
| Persisted state | `inventory` lot consumed, `finance.cashCents`, `ledger`, `extendedSystems.marketSalePaths` counters/standing. |
| Invariants | `assertStateInvariants` after dispatch (`runner/dispatcher.ts:1660`); cash safe-integer checks in `sellSpotLot` (`markets.ts:1062-1065`). |
| Observation / alert | `postharvestAlerts` names `sell_direct` / `dispose_expired_finished_good`; `get_postharvest_status.gradedLots` names the same; `get_value_added_status` reports batch shelf life. |
| Ledger / NAV | Sale debits cash/receivables and credits `crop_sales`; inventory is removed from the `inventory` NAV bucket by `consumeInventoryQuantity`. |
| Exact symbols | `gradedLotSaleGate` (`value-added-processing.ts:486`), `gradedLotPriceCentsPerKg` (`:467`), `gradedLotExpiryDay` (`:433`), `finishedGoodSaleGate` (`:667`), `finishedGoodPriceCentsPerKg` (`:211`), `sellSpotLot` (`markets.ts:951`), `sellFinishedGoodLot` (`markets.ts:176`) |

## Findings attached to this stage

- **F-02 (Medium):** price authority is not uniform. `sell_direct` treats `gradedLotPriceCentsPerKg` as a floor (`max(channelPrice, register)`, `bookValueIsCostBasisOnly: true`), while `sell_spot` and `settle_elevator` pass `lot.valueCents` as a cost basis that caps the market quote (`min(book, quote)`). A graded lot whose booked packhouse premium exceeds the harvest-grade quote loses that premium if sold through spot/elevator. Fix: route every graded-lot outlet through one helper that accepts the register price as a floor (or return the same `gradedRegisterPriceCentsPerKg` in every outlet's settled price), and add positive/negative regression cases.
- **F-10 (Low):** `gradedLotPriceCentsPerKg` returns `lot.valueCents / lot.quantity`, i.e. cents per lot *unit*, not per kilogram. The `sell_direct` payload labels it `gradedRegisterPriceCentsPerKg` (`market-channels.ts:1461-1466`). Rename the helper/payload to a unit-neutral name and document the sale unit.
- **F-11 (Low):** `sell_spot` never calls `finishedGoodSaleGate`; a `processed_*` lot cannot currently reach a spot quote (no crop market quote), so this is a defence-in-depth gap rather than an open exploit.
- **Prompt caveat reconciliation:** the remediation note said `gradedLotSaleGate` runs only at `sell_direct` and community. Current source contradicts that: `sell_spot`, `settle_elevator`, `sell_product` and `sellSpotLot` all enforce it now (see matrix). The residual gap is price register authority, not the gate.

