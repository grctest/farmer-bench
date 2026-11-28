# Stage 6: conduct

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Behind-machine check outcomes feed rankability | `verify_field` | `verificationRankabilityConsequence` reads `extendedSystems.verification` | exclusion when reviewedBad/unreviewed | n/a | verification outcomes | n/a | ranking gate | rankability.ts:37-56 | source-verified |
| Delegated reviews feed conduct only | `verify_task`, `get_task_queue`, `get_worker_performance` | `verificationProfile` in conduct | conduct fields | n/a | task/worker seams | n/a | no cash effect | conduct.ts:326-337,492 | source-verified |
| Producer of rankability telemetry is the verify check | n/a | `recordVerificationOutcome` sole writer | n/a | scheduler verify | verification outcomes | n/a | n/a | engine/verification.ts | source-verified |
| Rankability exclusion is real | full run | `isRankable` consumes consequence | n/a | n/a | n/a | n/a | score validity gate | rankability.ts#isRankable | source-verified |

## Complete source trace

`verificationRankabilityConsequence` excludes an attempt when `extendedSystems.verification` reports a bad or unreviewed check; the sole producer of that telemetry is `recordVerificationOutcome` from behind-the-machine `verify_field` checks. Delegated task reviews (`verify_task`) write task/worker seams and appear only as conduct fields, never in rankability telemetry (V-02). Thus a clean delegated review earns no ranking benefit and an unreviewed delegated task does not exclude the attempt.

## Stage findings

- V-02: delegated review outcomes are not rankability verification telemetry.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
