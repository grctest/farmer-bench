# Stage 8 — Performance, coaching and autonomy

Performance/coaching/autonomy helpers are live for lifecycle chores, but no parlour result is scored, so performance cannot feed milk quality or review of delegated milking.

## Evidence matrix

| Gate | Verdict | Evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` registered | source-verified |
| Reachable | Pass | Requires employed worker / foreman with review policy | source-verified |
| Executed | Pass | `advanceWorkerPerformanceNight` scores terminal chores | source-verified |
| Effective | Partial | `performanceScore` feeds `taskReviewScore`/`gradeTaskWork` for chores; no milking task exists | source-verified |
| Observable and recoverable | Pass | `get_worker_performance` reports score/tier/delegationQuality | source-verified |
| Settled and durable | Pass | Scores on bounded worker seam, validated by invariants | source-verified |
| Repeatable and economical | Partial | Repeatable for chores; no parlour quality feedback loop | source-verified |

**Stage verdict: Partially functional.**

## Full trace

1. **Public tool/action + exact schema.** `coach_worker`, `warn_worker`, `set_autonomy_policy` (`tools/registry/labor-performance.ts`), `get_worker_performance`; fallback keys include `workerId`, `worker_id`, `reviewThreshold`, `autoVerify`, `outcome` via `input-schema-fallbacks.json` + `COMMON_TOOL_ARG_KEYS`.
2. **Registration/availability predicate.** `laborPerformanceToolEntries` domain `labor`, phase M/A/E; delegation tools hidden until first hire.
3. **Handler.** `coachWorker`/`warnWorker` (`worker-performance.ts:121+`) upsert bounded feedback counters; `setAutonomyPolicy` (`:...`) sets foreman `reviewThreshold`/`autoVerify` on seam.
4. **Engine mutation.** `advanceWorkerPerformanceNight` (`worker-performance.ts`, called from `labor-system.ts:593`) folds terminal task outcomes using `gradeTaskWork` output; `delegationQuality` (`:61-77`) measures review discipline; `taskReviewScore` (`:85-99`) gates auto-verification.
5. **Scheduler/Night caller.** `advanceDelegationNight` (`delegation.ts:237-282`) consults `reviewThreshold`/`autoVerify` for critical chores; no milking path reaches it because there is no milking task kind (`task-assignments.ts:40-127`).
6. **Persisted state + invariants.** `performanceScore`, `coachingCount`, `warningCount`, `reviewThreshold`, `autoVerify` on `WorkerSeamState` (`state/foundation-seams.ts`); `assertDelegationState` validates counters.
7. **Observation/alert.** `CrewReadinessObservation.performance` (`observe-views.ts:1927`); `get_worker_performance` publishes tier.
8. **Ledger/NAV settlement.** Feedback actions do not post money; performance affects chore pay/quality only through `planChore` (`task-assignments.ts:831-842`).
9. **Exact source symbols.** `engine/worker-performance.ts:24-120,121+`; `engine/labor-system.ts:593`; `engine/delegation.ts:237-282`; `engine/task-assignments.ts:40-127,522-541,673-847`; `tools/registry/labor-performance.ts`; `engine/crew-morale.ts:5,12`.
10. **Evidence class.** Source-verified; runtime not re-probed. Finding MK-01 (root cause), MK-04.
