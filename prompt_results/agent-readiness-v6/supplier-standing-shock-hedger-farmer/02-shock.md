# Stage 2 - Shock

Active shocks cap delivered quantity and raise (never lower) the quote; both quote and order read the same state functions and the same persisted stock cap.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Shock source | `get_input_market`, `order_input` | `marketInputToolEntries` | `activeSupplyShocks(state.supplyShocks.records, clock)` | - | `createSupplyShockSystem` tick advances the lottery and expiry | `supplyShocks.records`, `lastUpdateYearIndex` | Quote lists applicable `shockIds` | - | `src/farmbench/engine/supply-shocks.ts#activeSupplyShocks`, `#advanceSupplyShocks`, `#createSupplyShockSystem` | source-verified |
| Quantity cap | Same | Same | `supplyShockRationingPct` -> `rationedSupplyQuantity` | `available = desired x min(1, tightestRationing/100 + substituteRecovery/100)`; order uses `floor(available)` | - | Tightest cap across active records | Result `rationingPct`, `substituteUsed`, `fulfilledQuantity` | - | `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity`, `#supplyShockRationingPct`; `src/farmbench/engine/input-market.ts:727-749` | source-verified |
| Price | Same | Same | `supplyShockPriceMultiplier` | Active multipliers multiply, floored at 1 (a shock raises, never discounts); product-level filtering by `affectedProductIds` | - | - | Quote `priceMultiplier` | - | `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier`, `#supplyShockAffectsProduct` | source-verified |
| Same inputs in read and order | Same | Same | Both paths | Both resolve the persisted stock cap (`INPUT_STOCK_CAPS` vs `extendedSystems.inputMarket.stock`) and the standing factor | - | - | - | - | `src/farmbench/engine/input-market.ts:675-693`; `src/farmbench/tools/registry/market-input-quote.ts:139-157` | source-verified |
| Caller quantity | `order_input` | Same | Same | Quantity is the caller's requested amount, but delivered quantity is capped; the charge uses the delivered quantity | - | - | - | - | `src/farmbench/engine/input-market.ts:734-739,812` | source-verified |

## Walk decision

- `rationedSupplyQuantity` caps delivered amount and `supplyShockPriceMultiplier`
  prices it from active shock state: **present**.
- Fully functional: **yes**.
