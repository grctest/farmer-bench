# Stage 9 — Harvest execution, stem/bunch units and quality

## Claim under audit

Verify handler, rollback and no oilseed conversion.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `start_work_order` → harvest |
| Registration + availability predicate | work-order registry + capability gate |
| Handler | crop-completion.ts#applyFlowerHarvestCompletion:1250-1422; harvest.ts#harvestToInventory:547 |
| Engine mutation | Bunch lot minted; soil debited; stand counter increments |
| Scheduler / Night caller | Scheduler binds cutter/crew |
| Persisted state + invariants | Inventory lot; field soil |
| Observation / alert | Rejection codes + enablingTool |
| Ledger / NAV settlement | Inventory posting |
| Exact source symbols | crop-completion.ts:1347-1385; flower-contract.ts:25,87; market-sale-paths.ts:38-71 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Integer bunch lot | harvest.ts:582-588 | source-verified | PASS |
| 2 | Florist grade persisted | crop-completion.ts:1375; grade-discounts.ts:61-64 | source-verified | PASS |
| 3 | No bushel conversion | market-sale-paths.ts:38-71 | source-verified | PASS |
| 4 | Rejected work rolls back | crop-completion.ts:1272-1282 | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 9 verdict: stem-cut execution is live and distinct from oilseed.
