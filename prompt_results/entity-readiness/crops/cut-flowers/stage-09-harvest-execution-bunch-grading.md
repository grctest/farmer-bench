# Stage 9 — Harvest execution, bunch units and quality grading

## Claim under audit

Verify bunch lot mint, unique id, grade persistence and rollback.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `start_work_order` → harvest |
| Registration + availability predicate | work-order registry + capability gate |
| Handler | crop-completion.ts#applyFlowerHarvestCompletion:1250-1422; harvest.ts#harvestToInventory:547 |
| Engine mutation | Bunch lot minted; soil debited; stand regrows |
| Scheduler / Night caller | Scheduler binds cutter/crew |
| Persisted state + invariants | Inventory lot L-<order>; field soil/residue |
| Observation / alert | Rejection codes + enablingTool |
| Ledger / NAV settlement | Inventory posting; no cash until sale |
| Exact source symbols | crop-completion.ts:1347-1385; flower-contract.ts:25,87; harvest.ts:582-619 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Integer bunch count persisted | harvest.ts:582-588 | source-verified | PASS |
| 2 | Florist grade persisted on lot | crop-completion.ts:1326-1375; grade-discounts.ts:61-64 | source-verified | PASS |
| 3 | No bushel conversion at harvest | flower-contract.ts:25-26; harvest.ts unit bunch | source-verified | PASS |
| 4 | Rejected work rolls back | crop-completion.ts:1272-1282 throws before mutation | source-verified | PASS |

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

Stage 9 verdict: bunch execution and grading are live.
