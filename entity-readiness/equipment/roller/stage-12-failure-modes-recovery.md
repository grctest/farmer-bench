# Stage 12 — Failure modes and recovery

Stage verdict: **Partially functional**. Evidence class: **source-verified**.

Most guards are live and non-destructive: non-trafficable field, missing machine, out-of-service machine, exhausted/unqualified operator, dry tank, breakdown, lien, in-use machine, unknown equipment, duplicate machine ID, insufficient cash, rejected quote and invalid factory options. The stage is downgraded by the guards that are missing or bypassable (R-03, R-05, R-06, R-07), and because no runtime failure-path replay was executed.

## Evidence matrix

| Guard | Class | Source symbol / file:line | Result |
|---|---|---|---|
| Non-trafficable field pauses, no mutation | source-verified | `src/farmbench/engine/scheduler/index.ts:550-564,723-728` | pass |
| Missing / out-of-service machine pauses | source-verified | `scheduler/index.ts:567-586` | pass |
| Unqualified / exhausted operator pauses | source-verified | `scheduler/index.ts:475-547`; `operatorQualifiedForOperation` `:239` | pass |
| Dry tank pauses with refuel recovery | source-verified | `src/farmbench/engine/machinery-system.ts:276-288` | pass |
| Breakdown pauses naming repair + activate | source-verified | `machinery-system.ts:262-275`; `src/farmbench/tools/tool-codes.ts` | pass |
| Lien / in-use sale refusal | source-verified | `src/farmbench/tools/registry/machinery.ts:526-547`; `machinery-auction.ts:51-53` | pass |
| Unknown equipment / duplicate ID / insufficient cash | source-verified | `machinery.ts:321-329,356-363,418-424,734-740` | pass |
| Rejected repair consumes no parts or cash | source-verified | `src/farmbench/tools/registry/machinery-repair.ts:99-157,197-199` | pass |
| Invalid factory option fails closed | source-verified | `machinery.ts:136-166`; `src/farmbench/engine/machinery.ts:714-725` | pass |
| No roller attached / wrong hp passes activation | source-verified | `src/farmbench/tools/registry-work-order-activation.ts:764-776,852-869` | fail (R-03) |
| Laid-up / grounded roller still dispatchable | source-verified | `machine-capability.ts:68-104`; `scheduler/index.ts:567-586` | fail (R-05,R-06) |
| Yard skill gate bypassable | source-verified | `machinery-repair.ts:84-116` | fail (R-07) |
| Partial rollback / cash mint / double asset | source-verified | all rejection returns use original `state`; `invariants.ts:89,795` | no defect found |
| Invariants hold across failure/retry | source-verified (source-only) | `src/farmbench/engine/tick.ts:63-92`; `invariants.ts:89` | not runtime-replayed |

## Full trace

- **Public tool / action + exact schema:** all mutation tools above use generated closed schemas with `dry_run` preview for the machinery domain (`src/farmbench/tools/registry.ts:615-629`); validation at `src/farmbench/runner/tool-validation.ts:39`; idempotency at `src/farmbench/runner/dispatcher.ts:798,881`.
- **Registration / availability predicate:** unchanged from stages 2–11; no availability predicate hides a guard.
- **Handler:** cited per-row above; all rejection branches return the original `state` object rather than a partially mutated clone.
- **Engine mutation:** no partial work-order rollback was found — `pauseWorkOrder` is atomic on the order, and stage-2/8/11 rejection paths discard local clones.
- **Scheduler / Night caller:** Night carry-over auto-cancel/resume `src/farmbench/engine/scheduler/index.ts:1354-1474`; `autoResumeDecision` `src/farmbench/engine/scheduler/carry-over.ts`.
- **Persisted state + invariants:** `assertStateInvariants` runs after every tick and persisted read (`tick.ts:63-92`); machine ID uniqueness `invariants.ts:795`; ledger cash equality `invariants.ts:89`.
- **Observation / alert:** enabling tools on rejections (`activate_work_order`, `repair_machine`, `refuel`, `schedule_maintenance`) via `src/farmbench/engine/observe-alerts.ts`; domain rejection codes `src/farmbench/tools/tool-codes.ts`.
- **Ledger / NAV settlement:** rejected actions post no entries; accepted recovery (repair, maintenance, refuel) posts exactly once via `applyEffects`.
- **Exact source symbols:** `pauseWorkOrder` `src/farmbench/engine/scheduler/work-orders.ts`; `autoResumeDecision` `carry-over.ts`; `invokeTool` `dispatcher.ts:798`; `assertStateInvariants` `invariants.ts:89`; `DOMAIN_REJECTION_CODES` `tool-codes.ts`.

## Result

Failure paths are mostly specific and non-destructive, with no cash mint, duplicate asset or partial work-order rollback found in source. The missing/weak guards are the same findings already raised (R-03, R-05, R-06, R-07), and guard replay is **not runtime-probed**.
