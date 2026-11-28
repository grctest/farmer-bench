# Stage 3: autonomy policy

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `set_autonomy_policy` binds 0..1 threshold and autoVerify | `set_autonomy_policy` | registered in delegation registry | policy persisted on foreman | Night auto-verify | policy seam | n/a | n/a | worker-performance.ts#setAutonomyPolicy | source-verified |
| Review score combines performance and prior quality | `taskReviewScore` | live | used by Night auto-verify | `advanceDelegationNight` | worker seam | n/a | n/a | worker-performance.ts#taskReviewScore | source-verified |
| Auto-verification is critical-only and one-time | Night pass | `advanceDelegationNight` live | one-time scoring before payroll | Night | task seam | notices | withheld pay on failure | delegation.ts#advanceDelegationNight | source-verified |
| Rankability does not consume delegated review score | n/a | telemetry producer is verify checks | n/a | n/a | verification seam | n/a | no rank effect | rankability.ts | source-verified |

## Complete source trace

`setAutonomyPolicy` persists a bounded review threshold and autoVerify flag on an employed foreman; `taskReviewScore` combines worker performance, prior delegation quality, criticality and owner supervision, and `advanceDelegationNight` applies one-time auto-verification before payroll. The scoring consequence is conduct-only, not rankability (D-01); a clean autonomy policy earns no ranking benefit.

## Stage findings

- D-01: delegated review score not consumed by rankability.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
