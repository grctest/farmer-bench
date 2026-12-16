# Stage 3 — Autonomy policy

**Verdict: fully functional.** The threshold is validated, bound to a real available foreman, persisted, and consumed by Night auto-verification with the exact documented math.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `set_autonomy_policy` (foreman id, `reviewThreshold` 0..1, `autoVerify`) | source-verified |
| Reachable | pass | `UNKNOWN_WORKER`, `FOREMAN_NOT_AUTHORISED`, `MANAGER_EXHAUSTED` guards | source-verified |
| Executed | pass | `setAutonomyPolicy` (`worker-performance.ts:198`) writes the seam | source-verified |
| Effective | pass | `taskReviewScore` = `min(delegationQuality, performanceScore(hand))`; `nightAutoVerify` requires critical kind, no review state, non-owner manager, `autoVerify`, live manager, and score ≥ threshold (`delegation.ts:474-492`) | source-verified |
| Observable | pass | policy observation with pending critical and projected outcomes (`DelegationPolicyObservation`) | source-verified |
| Settled/durable | pass | seam persists; one-time scoring via `lastScoredTaskId` |

## Trace

- Tool: `set_autonomy_policy`.
- Engine: `taskReviewScore` (`worker-performance.ts:86`), `performanceScore` (53), `delegationQuality` (62), `setAutonomyPolicy` (198), `advanceWorkerPerformanceNight` (270), `nightAutoVerify` (`delegation.ts:474`), `advanceDelegationNight` (580).
- Night: `advanceDelegationNight` auto-verifies or fails closed before payroll, then records `PASS`/`ISSUE_FOUND` outcomes with source `delegation`.
- Persisted state: `reviewThreshold` rounded to 2dp, `autoVerify`.
- Ledger/NAV: failed critical review withholds pay (`failedReviewWithholdingCents`).

## Notes

The owner is excluded (`managerId === ORG_OWNER_ID` returns false), the reviewer must be employed and available, and the threshold is a floor against a [0,1] score. Duplicate scoring is prevented by the numeric task-id high-water mark.
