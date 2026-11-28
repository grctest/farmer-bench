# Stage 9 — Harvest execution and quality grading

## Claim under audit

Verify scope rejection rolls back, nutrient export reconciles and lots carry persisted truth.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `start_work_order` → `harvest` operation |
| Registration + availability predicate | harvest operation with scoped-lifter capability gate |
| Handler | crop-completion.ts#applyCropWorkOrderCompletion; harvest.ts#harvestToInventory:547 |
| Engine mutation | Lot minted with integer quantity, grade, valueCentsPerUnit and storageQuality |
| Scheduler / Night caller | Scheduler activation binds lifter/operator else queues |
| Persisted state + invariants | Inventory lot; soil debit via settleCropNutrientsAtHarvest |
| Observation / alert | Rejection code + enabling tool; lot id L-<order> |
| Ledger / NAV settlement | Inventory posted; no cash until sale |
| Exact source symbols | harvest.ts:547-619; crop-quality.ts#sugarBeetQuality:307 / #sugarBeetValueFactorForMeasuredQuality:284 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Lot quantity is a safe integer | harvest.ts:582-588 | source-verified | PASS |
| 2 | Grade/value factor persisted on lot | crop-quality.ts:843-855; harvest.ts:611-619 | source-verified | PASS |
| 3 | Unscoped harvester rejected at binding | machine-capability.ts:729-786 | source-verified | PASS |
| 4 | Value factor > 1 cannot raise payable cash | market-sale-paths.ts:274 | source-verified | GAP — SB-01 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | SB-01 |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **SB-01 (High, open)** — Value-factor upside above the graded coop quote cannot reach cash

## Stage verdict

Stage 9 verdict: harvest execution is live; the economic consequence of high quality is capped (SB-01).
