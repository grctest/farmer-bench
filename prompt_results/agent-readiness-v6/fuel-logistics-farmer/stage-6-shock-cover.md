# Stage 6: Shock cover — fuel-logistics farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — price multipliers are shared; rationing is not applied to the refuel path.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Fuel price multiplier | `supplyShockPriceMultiplier` `machinery.ts:1164`, `scheduler/index.ts:1698`, `input-market.ts:687` | source-verified | pass |
| Rationed supply | `rationedSupplyQuantity` `supply-shocks.ts:180`, applied in `placeInputOrder` `input-market.ts:670` and quote tool `market-input-quote.ts:83` | source-verified | pass for order_input |
| Rationing on refuel | no `rationedSupplyQuantity` call in `machinery-logistics.ts` (verified by symbol search) | source-verified | **gap (F2)** |
| Inventory bridges shock | yard lots consumed FIFO `consumeDiesel` `machinery-logistics.ts:694` | source-verified | pass |
| Rejected orders no cash | capacity/horizon/funds guards precede posting `:684-693,979-1009` | source-verified | pass |

## Complete trace
- **Observation**: `get_supply_shocks`, `get_input_market`, `get_observation` expose shock state.
