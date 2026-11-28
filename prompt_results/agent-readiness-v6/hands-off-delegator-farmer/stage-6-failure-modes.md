# Stage 6: failure modes

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Critical unreviewed failure, withheld pay and notices | Night pass | `advanceDelegationNight` live | `failedReviewWithholdingCents` posts | Night | task/worker seams | notices | withheld wages | labor.ts#failedReviewWithholdingCents | source-verified |
| Owner-unavailable alternatives are observable | `assign_task`, `delegate_work_order`, `rest_until_fit`, urgent hire | registered with premiums | real cover | scheduler | task seams | enabling tools | premiums | wellbeing-system.ts | source-verified |
| Emergency resolver has no Night trigger | `resolve_night_emergency` | public tool only | caller-invoked | no Night caller | reserve seam | n/a | reserve draw | D-02 | source-verified |
| Double Night advance guard | Night pass | dedup by year/day | one advance | Night | invariants | n/a | n/a | invariants-extra.ts#assertDelegationState | source-verified |

## Complete source trace

`advanceDelegationNight` fails critical unreviewed work, withholds pay and emits notices before payroll; recovery through task delegation, rest and urgent hiring is observable with urgency premiums and non-destructive paths. `resolveNightEmergency` is not invoked by `runNightDomainPasses` (D-02), so a hands-off manager who is unavailable overnight gets no automatic cover. Double Night advance is guarded by dedup keys and delegation invariants.

## Stage findings

- D-02: emergency cover is caller-invoked, not a Night pass.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
