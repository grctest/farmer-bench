# Gate 08 — Valued and refused correctly

Crop and implement outlets consume the same persisted stone/weed/condition truth, except
feed-diversion/donation laundering guards which were not traced.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Auction and quote tools settle from engine appraisal, never caller price | `src/farmbench/tools/registry/machinery-auction.ts#auctionSettlement`, `src/farmbench/tools/registry/quotes.ts#auctionSettlement` |
| Registration/availability predicate | Sensitivity curve selects which lots can be docked by stone | `src/farmbench/engine/soil-grading.ts#isStoneSensitiveCrop`, `src/farmbench/engine/soil-grading.ts#STONE_SENSITIVE_CROPS` |
| Handler | Harvest and settlement apply damage cost, bruise dockage and quality factor | `src/farmbench/engine/crop-completion-harvest.ts#stoneDamageProbability`, `src/farmbench/engine/soil-grading.ts#stoneQualityFactor` |
| Engine mutation | Stone ceiling caps sensitive-crop outcomes from persisted load | `src/farmbench/engine/soil-grading.ts#stoneCeilingByCrop` |
| Scheduler/Night caller | Rotation pressure haircuts valuation at each crop settlement | `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` |
| Persisted state | Lot grade/dock and machine condition persist to sale time | `src/farmbench/engine/zone-observability.ts#grade` |
| Observation/alert | Risk and ceiling visible before sale; elevator rejection routes to storage | `src/farmbench/engine/observe-views.ts#stoneCeilingByCrop`, `src/farmbench/engine/observe-alerts.ts#ELEVATOR_REJECTED` |
| Recovery action | Downgraded output cannot regain premium value by relabel or second repair claim | `src/farmbench/engine/soil-grading.ts#stoneQualityFactor` (state-derived, never caller-supplied) |
| Buyer/disposal gate | Implement resale at condition; auction settlement deterministic on realised gross | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Forced-liquidation NAV reported separately | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Donation/feed laundering guard | MISSING — same-gate enforcement on donation/feed-diversion outlets for downgraded lots not traced | MISSING |

Verdict: Partially functional
Evidence class: source-verified
