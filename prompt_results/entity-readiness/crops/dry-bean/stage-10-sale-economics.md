# Stage 10 — Sale economics by quality grade

**Result: fully functional.** Evidence class: source-verified (static).

## Gate assessment

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | `sell_spot`, co-op, `direct_csa`, food-hub and channel/quote tools visible. |
| Reachable | pass | Graded lot + buyer/contract state gates are satisfiable. |
| Executed | pass | Every outlet routes through `settledLotPriceCents` / `buildSettlementTicket`. |
| Effective | pass | Grade, moisture, splits/FM and mycotoxin lower cash; no caller price override. |
| Observable/recoverable | pass | Refusal codes and disposal paths specific and non-destructive. |
| Settled/durable | pass | Cash/receivables posted once; NAV includes both. |
| Repeatable/economical | pass (source) | Second sale works; double-sale guarded by stamps. |

## Complete trace

| Attribute | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `sell_spot`, market channels, specialty/CSA/food-hub, co-op, logistics | `tools/registry/markets-tool-sell-spot.ts`, `market-channels.ts`, `markets-specialty.ts`, `logistics.ts`, `community.ts` | source-verified |
| Registration/availability | domain `markets`; buyer/contract/inventory predicates | `tools/registry.ts:1054–1088` | source-verified |
| Handler | `settledLotPriceCents` with engine quote + persisted lot quality, then `buildSettlementTicket` | `markets-tool-sell-spot.ts:632–674`; `elevator.ts:922` | source-verified |
| Engine mutation | cash/receivable posting, lot removal/transfer, income-posted stamp | `ledger.ts#postLedgerEntry:150`; `market-sale-paths.ts#strawIncomeOnceKey:249` | source-verified |
| Scheduler/Night caller | Night settlement/receivables in `market-system.ts` | `market-system.ts:248,528` | source-verified |
| Persisted state/invariants | lot/ledger/receivable persist; invariants assert no double posting | `invariants.ts:127`; `tick.ts:117` | source-verified |
| Observation/alert | `GRADE_DISCOUNTS`, `CONTRACT_FALLBACK_FACTOR`, quote/lot-grade inputs, refusal codes | `tools/registry/quotes.ts:390–395`; `observability.ts:1974–1978` | source-verified |
| Ledger/NAV settlement | ticket lines sum exactly to net; NAV buckets include inventory + receivables | `elevator.ts:941–1019`; `scoring.ts:811,840` | source-verified |
| Exact symbols | `settledLotPriceCents`, `GRADE_DISCOUNTS`, `buildSettlementTicket`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR` | `market-sale-paths.ts:476,367`; `elevator.ts:922`; `timing-curves.ts:1102,1111` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Spot 35¢/lb; channels spot_elevator/co-op/direct_csa/food_hub | `dry_bean.json:64–68`; `engine/markets.ts:390`; `specialty-contracts.ts:791–815` (`food_grade_dry_bean`) | source-verified | pass |
| `GRADE_DISCOUNTS` applied by every outlet | `grade-discounts.ts:15,84` (canonical alias); consumers `market-sale-paths.ts:367`, `elevator.ts:5`, `flower-enterprise.ts`, `crop-zones.ts:1354` | source-verified | pass |
| Buyer cannot use caller-supplied price/grade | `market-sale-paths.ts#settledLotPriceCents:471–475,479–551`; `markets-tool-sell-spot.ts:669` engine quote | source-verified | pass (prompt-resolved) |
| Freight, shrink, moisture dock charged by every outlet | `elevator.ts#buildSettlementTicket:941–960`; `market-sale-paths.ts:665–680` (`dryBeanDockCentsPerLb`) | source-verified | pass |
| Lower grade / wetter lot earns less cash | `market-sale-paths.ts#qualityAdjustedPriceCents:397`, `#dryBeanDockCentsPerLb` via `:669`; `crop-quality.ts:2247` | source-verified | pass |
| Unsigned buyer → 0.8 fallback without minting money | `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS.dry_bean:1062`, `#contractSaleMode:1082`, `#CONTRACT_FALLBACK_FACTOR:1111` | source-verified | pass |

## Findings / resolved
No open findings. The earlier caller-controlled-pricing lead is resolved (prompt notes + `settledLotPriceCents` choke point).
