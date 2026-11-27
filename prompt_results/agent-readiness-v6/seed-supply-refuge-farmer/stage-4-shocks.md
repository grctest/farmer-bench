# Stage 4 — Shocks

## Stage verdict: Not functional

Supply-shock math exists and is referenced by ordering, but the shock system is never created in the default `standard` ruleset, and no seed-category shock, strike flag, price index or substitute is shipped.

## Scope

Trace supplier price shocks, strikes, rationing, alternate-supplier/substitute behavior, revised ETAs and retry without duplicate orders.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `get_supply_shocks` read group; `order_input` inputs (market/input registry) | source-verified |
| Provider schema/fallback/aliases | `supplier`, `product`, `quantity` admitted | source-verified |
| Dispatcher validation | standard | source-verified |
| Handler | `placeInputOrder` rolls seeded strike on `markets` stream (input-market.ts:588-607), active shocks via `activeSupplyShocks` (609-620), rationing and price multiplier (633-656) | source-verified |
| Engine | `supplyShockPriceMultiplier`, `rationedSupplyQuantity`, `activeRationingShock`, `createSupplyShockSystem` (supply-shocks.ts:109,180,147,330) | source-verified |
| Night/system caller | `catalogSystemOptions` creates `supplyShocks` only when `rulesetId === 'realism_v1'` (systems.ts:81-94, 95-107) | source-verified |
| Catalog | `shocks.json` rows: fuel, fertilizer, parts, grid, bridge, broadband — no seed; seed supplier has no strike/shock flags; seed SKUs have `price_index:null`; `MACRO_COUPLING_BETAS` has no seed row | committed-artifact/source-verified |
| Observation | `activeShocks` returned by `get_input_market` and `get_supply_shocks` (markets.ts:1262) | source-verified |
| Ledger/NAV/scoring | partial fills charge only the filled quantity; no duplicate order id | source-verified |

## Positive path

In `realism_v1`, a fertilizer/fuel shock raises quotes and rations quantity; a seeded strike returns `STOCK_OUT`; a substitute SKU can be rerouted if the shock defines one.

## Negative/guard path

Neutral `supplyShockRationingPct = 100` means no rationing; the spurious ETA notice guard was fixed to `rationingPct < 100` (inputs.ts:306-310). In standard runs no shock activates at all.

## Findings

- **SS-02 (High):** add a seed-category shock with multiplier/rationing/substitutes in `src/farmbench/catalog/data/supply-shocks/shocks.json`, set strike/price-shock flags on the seed supplier in `src/farmbench/catalog/data/products/manifest.json`, add a seed `price_index` plus a seed row to `src/farmbench/engine/input-market.ts#MACRO_COUPLING_BETAS`, and create `supplyShocks` for standard runs in `src/farmbench/engine/systems.ts#catalogSystemOptions` behind a reviewed run-config knob.

Source label: source-verified except catalog JSON (**committed-artifact**). No runtime probe was run.
