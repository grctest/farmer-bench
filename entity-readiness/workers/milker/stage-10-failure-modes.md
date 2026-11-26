# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

Quality/withdrawal/temperature rejections are specific and non-destructive; worker-side failure modes are live for chores but do not remove milkings, and no rejection path mints cash.

## Evidence matrix

| Gate | Verdict | Evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | `rest_until_fit`, `hire_worker`, `manage_dairy`, `manage_livestock` cover recovery actions | source-verified |
| Reachable | Pass | Gates evaluate from state, not caller labels | source-verified |
| Executed | Pass (quality) / Fail (worker) | `milkAndBlock` gates; `workerAvailable` not in collect | source-verified |
| Effective | Partial | Missed milkings reduce yield; no-show/injury/quit do not block collect | source-verified |
| Observable and recoverable | Partial | Specific rejection codes; no enabling tool for a missing/injured milker at parlor | source-verified |
| Settled and durable | Pass | Rejected collect consumes no cash/inventory credit; ledger stays balanced | source-verified |
| Repeatable and economical | Partial | Guards fail safely; worker absence has no economic consequence | source-verified |

**Stage verdict: Partially functional.**

## Full trace

1. **Public tool/action + exact schema.** `manage_livestock action=collect`, `manage_dairy action=cool_tank`, `rest_until_fit`, `hire_worker`, `verify_task`; `set_workers_comp`.
2. **Registration/availability predicate.** As in prior stages; no phase lock problems (all M/A/E).
3. **Handler.** Collect returns `WITHDRAWAL_BLOCKED`, `SCC_DUMPED`, `COOLER_FAILURE`, `PREREQUISITE`, `INSUFFICIENT_INVENTORY` with data explaining the gate (`registry-livestock.ts:725-882`); sale returns the same codes (`registry-livestock-sales.ts:588-608,765-770`).
4. **Engine mutation.** On block, only `decrementProductUnits` runs (`registry-livestock.ts:845-857`) — no lot, no receivable. On pass, lot and ledger post. `rollWorkerReliabilityNight` (`task-assignments.ts:437-473`) records no-show/late on care-duty completions; `noShowProbFor` (`:394-401`) supplies odds.
5. **Scheduler/Night caller.** `noShowProbFor` is called only by `advanceStandingDuties` (`workforce.ts:321-328`) and `planChore` (`task-assignments.ts:760-767`); neither is a milking path. `rollInjury` (`labor-system.ts:110-167`) and resignation roll (`:817-846`) remove `employed`/add `injury`; `workerAvailable` (`:191-198`) is consulted only by scheduler operator qualification/binding.
6. **Persisted state + invariants.** `WorkerState.injury/resignedDay`, `workerSeams.reliabilityScore/noShowProb/warningCount`, herd `missedMilkings` persist. Invariants check worker seams and ledger balance.
7. **Observation/alert.** `WORKER_INJURY`, `WORKER_QUIT`, `DUTY_NO_SHOW`, `DUTY_LATE` notices; `get_herd_status.missedMilkings`; warm-tank alert. No parlor-specific alert for absent worker.
8. **Ledger/NAV settlement.** Rejection posts no money; comp claims post `insurance`/cash for injuries (`labor-system.ts:921-967`); payroll withholding names `verify_task` (`:870-884`).
9. **Exact source symbols.** `engine/task-assignments.ts:394-401,437-516,760-767`; `engine/workforce.ts:302-418`; `engine/labor-system.ts:110-167,777-846,858-884`; `engine/labor.ts:191-198`; `engine/dairy-operations.ts:392-446`; `tools/livestock/registry-livestock.ts:725-882`; `tools/livestock/registry-livestock-sales.ts:566-609`.
10. **Evidence class.** Source-verified; runtime not re-probed. Finding MK-03 (High), MK-08, MK-09.
