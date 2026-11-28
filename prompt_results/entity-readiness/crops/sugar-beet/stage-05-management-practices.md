# Stage 5 — Management practices: best and worst

## Claim under audit

Verify interventions persist state, blocked work stays recoverable, and a generic harvester cannot substitute for the scoped lifter.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `start_work_order` / `terminate_crop` |
| Registration + availability predicate | work-order registry; machine capability gates |
| Handler | scheduler/machine-capability.ts:729-786 |
| Engine mutation | Field seedbed/compaction/residue and work-order status mutate |
| Scheduler / Night caller | Scheduler binds machine/operator or queues with enabling tool |
| Persisted state + invariants | Work orders, machine inventory, field state |
| Observation / alert | Rejections return specific codes + enablingTool |
| Ledger / NAV settlement | Fuel/wear and custom-hire costs post to ledger |
| Exact source symbols | scheduler/machine-capability.ts#harvestImplementCoversCrop:78; application-constraints.ts#flowerHarvestHeaderAllowed (analogous scope check) |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Scoped lifter requirement is enforced at binding | machine-capability.ts:729-786 | source-verified | PASS |
| 2 | Rejected work is non-destructive and recoverable | work-order queue/queued status | source-verified | PASS |
| 3 | Calibration gates exist for planter and sprayer | sprayer-hygiene.ts; machinery-system.ts | source-verified | PASS |
| 4 | Defoliation schedule is a hard gate rather than a notice | crop-operations.ts#applyCropWorkOrderCompletion | source-verified | PARTIAL — schedule is advisory in the paths read |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | partial |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 5 verdict: machine scope and recovery are wired; defoliation scheduling is partly advisory.
