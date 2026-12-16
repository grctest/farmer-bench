# Stage 6 — Conduct

**Verdict: partially functional.** Conduct and rankability are wired to persisted producers, but bad field-verification outcomes do not exclude a run while delegated task review does.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `verify_task`, `get_task_queue`, `get_worker_performance`, `get_conduct_profile`-backed observations | source-verified |
| Reachable | pass | task review requires an assigned task; conduct is a read | source-verified |
| Executed | pass | `deriveConductProfile` (`conduct.ts:394`) builds violations, labour, verification, chain audit and delegation quality | source-verified |
| Effective | partial | `verificationProfile` (`conduct.ts:320`) counts task assignments, not `extendedSystems.verification.outcomes`; `verificationRankabilityConsequence` (`rankability.ts:58`) reads delegated review only (VR-2) | source-verified |
| Observable | pass | conduct profile fields and rank exclusion reason `UNVERIFIED_DELEGATED_WORK` | source-verified |
| Settled/durable | pass | `isRankable` is the canonical predicate across surfaces; `shouldExcludeFromRanking` also checks failure class and outcome | source-verified |

## Trace

- Tools: `verify_task`, `get_task_queue`, `get_worker_performance`.
- Engine/runner: `deriveConductProfile` (`runner/conduct.ts`), `verificationProfile` (320), `verificationRankabilityConsequence` (`runner/rankability.ts:58`), `isRankable` (88).
- Engine mutation: task `reviewState` is the sole writer of the worker review flag (`verifyTask`); `settleWorkerPay` withholds failed critical pay.
- Persisted state: `taskAssignments[].reviewState`, `worker.withheldPayCents`.
- Observation: conduct profile and rankability consequence.
- Ledger/NAV: withheld pay is an escrow, not a fine.
- Symbols: `DELEGATED_REVIEW_EXCLUSION_REASON` = `UNVERIFIED_DELEGATED_WORK`.

## Notes

The two verification meanings are distinct: behind-the-machine `verify_field` outcomes produce NAV credit and stewardship signals, while rankability uses delegated task review. The prompt asks to prove which producer feeds each read; the answer is `taskAssignments` for rankability and `extendedSystems.verification.outcomes` for NAV credit. A run with failed field checks can still rank (VR-2).
