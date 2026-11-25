# Stage 2 — Macro pricing

## Stage verdict: Partially functional

Catalog base prices, commodity-index coupling and supplier tiers produce one honest quote for reads and mutations, but the energy leg of the coupling table is never applied.

## Scope

Verify catalog base prices, commodity-index coupling, supplier tiers and shocks produce one honest quote shared by reads and mutations.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `get_input_market` markets `*`, `order_input` inputs `*`, `refuel` machinery `M/A/E` | source-verified |
| Provider schema/fallback/aliases | quotes ignore caller prices; rejected price keys filtered in `fallbackArgKeysFor` (input-schema-fallbacks.ts:520-532) | source-verified |
| Dispatcher validation | caller `unitPriceCents`/`priceCents` rejected by `REJECTED_PRICE_ARG_KEYS` | source-verified |
| Handler | both `get_input_market` and `placeInputOrder` derive from catalog product/supplier + commodity move (markets.ts:1240-1248; input-market.ts:641-656) | source-verified |
| Engine | `macroAdjustedUnitPriceCents` (input-market.ts:87-110), `MACRO_COUPLING_BETAS` (44-51), `commodityReferenceMovePct` (67-80) | source-verified |
| Scheduler/Night caller | market prices advance nightly through `stepMarketPrices` | source-verified |
| Persisted state/invariants | `state.market.pricesCents`, `priceProfiles` | source-verified |
| Observation | macro move and quotes in `get_input_market` data | source-verified |
| Ledger/NAV/scoring | all settlement uses engine-derived unit price | source-verified |

## Positive path

A fertilizer quote scales with the corn price deviation by beta 0.35 commodity; the same helper result is used for ordering and the read tool.

## Negative/guard path

Products with `price_index:null` pass through unchanged; non-finite moves throw `RangeError` at the helper boundary.

## Findings

- **IB-04 (Medium):** `macroAdjustedUnitPriceCents` is called with only `commodityMove` in `placeInputOrder` (input-market.ts:652-656) and `dieselQuoteCentsPerL` (machinery.ts:869-873), so the `energy` weights in `MACRO_COUPLING_BETAS` never apply. Fix: add a priced energy index to state/catalog and pass `energyMovePct` at both callers, or remove the dead betas and correct `lat.md/machinery-labor.md#Inputs and upkeep`.

Source label: source-verified throughout. No runtime probe was run.
