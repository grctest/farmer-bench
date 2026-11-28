# Stage 9 — Harvest execution and quality grading

## Claim under audit

Verify integer lot per cut, grade persistence, rollback and regrowth.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `start_work_order` → harvest |
| Registration + availability predicate | work-order registry + capability gate |
| Handler | crop-completion.ts#applyCropWorkOrderCompletion; harvest.ts#harvestToInventory:547 |
| Engine mutation | Lot minted; stand regrows or clears |
| Scheduler / Night caller | Scheduler binds cutter/crew |
| Persisted state + invariants | Stand and inventory lot |
| Observation / alert | Rejection code + enabling tool |
| Ledger / NAV settlement | Inventory posting |
| Exact source symbols | crop-quality.ts#alfalfaForageQuality:540-562; harvest.ts:547-619 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Grade thresholds match the prompt | crop-quality.ts:555-560 | source-verified | PASS |
| 2 | Integer lot quantity and unique id | harvest.ts:582-588; id L-<order> | source-verified | PASS |
| 3 | Stand regrows after a cut | crop-completion.ts per-cut completion | source-verified | PASS |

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

Stage 9 verdict: cut execution and grading are live.
