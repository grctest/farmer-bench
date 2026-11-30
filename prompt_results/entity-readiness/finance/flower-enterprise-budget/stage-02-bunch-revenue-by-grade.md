# Stage 2 — Bunch revenue by grade — flower budget

Verdict: **Partial**. Grades and settlement haircuts are live, but no integrated per-cut bunch revenue result is exposed; the budget helper infers revenue from ledger memo suffixes. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Grade ladder with cull | source-verified | `flower-contract.ts:29-37` | present |
| Grade/lot settlement live | source-verified | `market-sale-paths.ts#settledLotPriceCents` | present |
| Revenue inferred from memo suffix | source-verified | `flower-enterprise.ts#cropRevenueCents:33-48` | FBE-02 |
| No bunch-revenue tool | source-verified | registry grep | FBE-02 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `sell_direct`, `sell_spot`, florist channels |
| Exact schema | no caller price admitted at florist outlets |
| Registration / availability | markets channels domain |
| Handler | settles persisted graded lot |
| Engine mutation | cash/receivable posting |
| Scheduler/Night caller | sale handler (synchronous) |
| Persisted state / invariants | lot grade, `crop_sales` credit |
| Observation / alert | settlement ticket |
| Ledger / NAV settlement | one posting per sale |
| Exact source symbols | `settledLotPriceCents`, `buildSettlementTicket`, `cropRevenueCents` |
| Evidence class | source-verified |

## Findings raised here
FBE-02 recurs: grade settlement is live but there is no per-cut bunch revenue budget result reachable by the agent.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. FBE-02/FBE-04 helpers have no live caller and the cost stack is incomplete; FBE-03 margin invisible; FBE-06 no demand gate. Post-remediation context: FBE-05 — cooler counted once in `scoring.ts#computeNav`; floods via `infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`. Current authoritative symbols: `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/infrastructure-service.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
