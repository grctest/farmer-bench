# Findings and fixes — Supplier-standing shock-hedger farmer

Re-derived from current source at commit `b170effb` (2026-11-28). No earlier v6 folder existed for this persona; there are no prior finding IDs to re-status. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| SUP-01 | Medium | 4 (quote/readout) | `inputMarketQuote` computes `available` from `supplierOrderFill({ quantity: capUnits })` — `availabilityPct` defaults to 100 and no `stockUnits` is passed — while `placeInputOrder` applies `inputAvailability(orderStock, quantity, reputationScore/100)` (0.8 + 0.2 × score) and the persisted stock cap. At neutral standing the quote advertises 100% of the category cap but the order fills only 90%; with a persisted stock position the gap widens. | src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote:80-88; src/farmbench/engine/input-market.ts#inputAvailability:158, :624-632; src/farmbench/engine/reputation.ts#getInputSupplierReputationScore:315 | source-verified | In `inputMarketQuote`, pass `stockUnits: state.extendedSystems?.inputMarket?.stock` and `availabilityPct: getInputSupplierReputationScore(state, supplier?.id)` to `supplierOrderFill`, mirroring `placeInputOrder`, so the published `available` equals the order-path fillable quantity. | With neutral standing (50) and no persisted stock, assert quote `available === Math.floor(cap × 0.9)` and that `order_input` fills exactly that quantity. | With high standing (100) and a tight persisted stock, assert quote `available` equals the stock-capped, standing-scaled fillable amount, never the uncapped category cap. |

## Re-statused claims

- No prior v6 deliverables existed for this persona; no claim removed as resolved. `rationedSupplyQuantity`, `supplyShockPriceMultiplier`, `withSupplierSettlementStanding`, `getInputSupplierReputationScore`, hold/clear tools and shock expiry were re-opened directly.

## Now-fixed items

- None established in this run.
