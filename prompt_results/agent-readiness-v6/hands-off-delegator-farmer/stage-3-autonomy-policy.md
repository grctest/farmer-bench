# Stage 3: autonomy policy

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| 0..1 threshold and autoVerify | set_autonomy_policy | labor-performance.ts action | `setAutonomyPolicy` (worker-performance.ts:191) | Night `advanceDelegationNight` | worker seam reviewThreshold/autoVerify | status readout | n/a | setAutonomyPolicy, setAutonomyPolicy caller | source-verified |
| Review score math | n/a (engine helper) | `taskReviewScore` published in worker-performance.ts | `min(delegationQuality excluding current task, performanceScore)` | Called by `advanceDelegationNight` | no mutation | n/a | n/a | worker-performance.ts:85, delegation.ts:379 | source-verified |
| Critical-only, owner-excluded auto-verify | Night pass | `advanceDelegationNight` in labor-system.ts | AutoVerify requires non-owner manager, autoVerify seam and score >= floor | Night domain pass | task status verified/reviewState auto | n/a | n/a | delegation.ts:379-421, labor-system.ts | source-verified |

## Complete source trace

Source confirms the exact policy math: `taskReviewScore` returns 1 for non-critical tasks and otherwise the lower of prior delegation quality and the assigned worker's rolling performance (worker-performance.ts:85-96). `advanceDelegationNight` auto-verifies only when `TASK_KIND_SPECS[kind].critical`, `task.reviewState === undefined`, `managerId !== ORG_OWNER_ID`, the manager seam has `autoVerify === true`, and score >= `reviewThreshold`; otherwise the critical task fails closed. One-time scoring is guarded by terminal-status checks.

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
