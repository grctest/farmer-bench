# Stage 6: conduct (verification-ready, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Consumer | Evidence |
|---|---|---|---|---|
| Exposed | `verify_task`, `get_task_queue`, `get_worker_performance` | labor/delegation registries | task review loop | source-verified |
| Effective | `deriveConductProfile`, `verificationProfile` | `runner/conduct.ts:318-337,422,492` | conduct signals only | source-verified |
| Effective (gap) | `verificationRankabilityConsequence`, `isRankable` | `runner/rankability.ts:37-49,56` reads `extendedSystems.verification` only | task review writes a different seam | source-verified |
| Producer | `recordVerificationOutcome` | `engine/verification.ts` (verify tools/scheduler) | sole writer of rankability telemetry | source-verified |

## Trace

Behind-the-machine verification outcomes feed `extendedSystems.verification`, which `verificationRankabilityConsequence` (`rankability.ts:37-49`) uses to set `excludedFromRanking` (`:56`). Delegated-task review (`verify_task`/`taskReviewScore`) writes task/worker seams surfaced by `deriveConductProfile` via `verificationProfile` (`conduct.ts:326-337`, `:422`, `:492`). No producer maps task reviews into `extendedSystems.verification.outcomes`, so a clean or failed delegated review is conduct telemetry only and cannot exclude a run from ranking (V-02, Medium). The prompt conflates two distinct verification concepts; the committed `v6-audit-readiness-farmer` lane is a `proxyLens` (**committed-artifact**), not a live ranking consequence.

Finding link: [V-02](../findings-and-fixes.md#v-02--delegated-task-reviews-do-not-feed-rankability-verification-telemetry).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) V-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/observe-alerts.ts`. Historical stage analysis above is retained; no runtime probe was run.
