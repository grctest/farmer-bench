# Stage 4 - Substitution

When an active shock lists substitutes, the rationing helper recovers a provisional 50% of the shortfall. The recovery is a quantity adjustment on the same order, not a second product, so it cannot mint inventory beyond the requested amount.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Substitute list | `get_input_market`, `order_input` | `marketInputToolEntries` | `supplyShockSubstitutes(activeShocks, category)` | Union of published substitute names across active shocks | - | - | Quote exposes substitutes | - | `src/farmbench/engine/supply-shocks.ts#supplyShockSubstitutes` | source-verified |
| Recovery | Same | Same | `rationedSupplyQuantity` | `recovery = substitutes.length > 0 ? (substituteRecoveryPct ?? 50) : 0`; `available = desired x min(1, ration/100 + recovery/100)` | - | Rounded to thousandths, then floored for fulfilable units | `substituteUsed` flag | Charged at the original product's price for the recovered quantity | `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity:221-233` | source-verified |
| No mint | Same | Same | Same | `available <= desiredQuantity` because the inner term is `min(1, ...)`; delivered quantity never exceeds the requested amount | - | - | - | - | Same | source-verified |
| Once | Same | Same | Same | The recovery applies to each order evaluation; the order itself is the persisted delivery item | - | One scheduled `input_delivery` per order id | - | - | `src/farmbench/engine/input-market.ts:906-919` | source-verified |

## Walk decision

- An alternate product restores the capped shortfall once and cannot mint
  extra inventory: **present in the no-mint sense**; the "alternate product" is
  a provisional quantity recovery, not an actual substitute SKU (documented as
  provisional 50%).
- Fully functional: **yes**, with that modelling caveat.
