# Stage 6 — Conduct

Distinguishing behind-the-machine verification outcomes from delegated-task review conduct, and proving which persisted producer feeds each read and whether bad/unreviewed work excludes a result.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `verify_task` (`delegation.ts:69`), `get_task_queue` (`:136`), `get_worker_performance` (`labor-performance.ts:111`) |
| Reachable | Pass | delegation tools unlock after the first hire |
| Executed | Pass | `deriveConductProfile` (`src/farmbench/runner/conduct.ts:392`), `verificationRankabilityConsequence` (`rankability.ts:58`), `isRankable` (`:88`) |
| Effective | Pass | bad/unreviewed delegated work sets `excludedFromRanking` (`rankability.ts:61-68`) |
| Observable | Pass | task queue and performance report |
| Settled | Pass | delegated outcomes persisted with `source: 'delegation'` (`verification.ts:780`) |
| Repeatable | Pass | deterministic |

## Per-stage trace

- **Tool / schema:** `verify_task`, `get_task_queue`, `get_worker_performance`.
- **Registration / availability:** delegation and labor-performance registries.
- **Handler:** delegation verify path → `recordVerificationOutcome(..., source='delegation')` (`src/farmbench/engine/delegation.ts:271`, `:404`, `:479`, `:492`).
- **Engine mutation:** verification outcomes tagged `delegation`.
- **Scheduler / Night caller:** delegation Night pass.
- **Persisted state / invariants:** `extendedSystems.verification.outcomes`; `assertDelegationState`.
- **Observation / alert:** `delegationVerificationTelemetry` (`verification.ts:727-742`).
- **Ledger / NAV:** conduct/profile feeds rankability, not cash.
- **Source symbols:** `[[src/farmbench/runner/conduct.ts#deriveConductProfile]]`, `[[src/farmbench/runner/conduct.ts#verificationProfile]]`, `[[src/farmbench/runner/rankability.ts#verificationRankabilityConsequence]]`, `[[src/farmbench/runner/rankability.ts#isRankable]]`.
- **Evidence class:** source-verified.

## Key observations

- The rankability producer is the `source: 'delegation'` outcome slice in `delegationVerificationTelemetry`, not task-review counts. `currentVerificationOutcomes` explicitly skips delegated rows (`verification.ts:745-754`), keeping engine checks and delegation conduct separate.
- `isRankable` also excludes on explicit `excludedFromRanking`, non-null `failureClass`, and non-rankable outcomes (`rankability.ts:71-85`), so verification telemetry is one of several gates, not the only one.

**Stage verdict: Partially functional** (conduct wiring verified; no runtime confirmation of exclusion in a ranked run).
