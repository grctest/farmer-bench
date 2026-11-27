# Stage 8 — Products and quality grading (broiler)

Intent: meat-chicken valued only at live/processing sale; grade from persisted weight/health; no daily unrealized NAV gain.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| 130¢/lb reference | source-verified | `products/livestock.json` `meat-chicken` 130 cents/lb. |
| No daily accrual | source-verified | `enterpriseDailyOutput` returns `live_sale_only, unitsPerDay:0` (`livestock-depth.ts:458-463`) — observation helper; `advanceHerdForTick:663` changes weight, not cash. |
| Grade from state | source-verified | `processorDeliveryAcceptance:738` called by `registry-livestock-depth.ts:563` and `tools/registry/markets.ts:1294`; uses persisted weight/health. |
| Uniform outlet gates | source-verified | sale gate `livestockSaleGate:274+` applied in both sale handlers; withdrawal/quarantine block. |

## Works / gaps
No daily cash credit for a growing batch; grade is state-derived. Full proof of "no daily NAV gain" needs a dispatcher probe — **not re-probed**.

## Fix / regression
Add a seeded assertion that NAV is unchanged by growth alone and jumps only at sale. +: sale posts cash once; −: heat-stressed/withdrawn batch cannot ship premium.
