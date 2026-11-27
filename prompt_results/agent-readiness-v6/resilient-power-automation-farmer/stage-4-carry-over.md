# Stage 4: Carry-over — resilient-power-automation-farmer

## Stage verdict

Partially functional (resume state machine live; no silent auto-resume — source-verified)

## Scope

`get_work_order_resume`, `set_resume_conditions`, `resume_work_order`: standing rules/assets persist, paused orders revalidate windows/conditions/resources, stale cancel with priced sunk cost, operator pauses never auto-resumed.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_work_order_resume`, `set_resume_conditions`, `resume_work_order` (`scheduler`, M/A/E) — registered entries | source-verified |
| Provider schema / fallback / aliases | Fallback keys cover `orderId`, `conditions`, `pausedReason`; aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/schema/id gates; unknown order returns `NOT_FOUND` | source-verified |
| Handler | `carry-over.ts#setResumeConditions#resumeConditionsMet#autoResumeDecision#applyResumeCancel` | source-verified |
| Engine mutation | Closed window cancels with a sunk-cost booking; operator pause is never auto-resumed; unmet gates hold the order | source-verified |
| Scheduler / Night caller | `autoResumeDecision` is called by the Night scheduler and scheduler tools; assets/rules persist on `extendedSystems` | source-verified |
| Persisted state / invariants | Resume conditions and pause age bounded by `MACHINE_HOLD_DAYS`/`AUTO_CANCEL_PAUSED_DAYS` and invariants | source-verified |
| Observation / alert | `buildObservation` exposes paused orders with `pausedReason`, resume conditions and enabling tools | source-verified |
| Ledger / NAV / scoring | Sunk-cost booking posts once on stale cancel; resumed work settles normally through the scheduler | source-verified |

## Positive path

A paused order whose window is still open and whose conditions are met resumes on an explicit `resume_work_order`; a stale order cancels with one priced sunk cost.

## Negative / guard path

An operator pause is never auto-resumed; a closed window cancels instead of resuming; a missing condition holds the order with a specific reason.

## Exact source citations

- src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision#resumeConditionsMet#applyResumeCancel
- src/farmbench/engine/scheduler/index.ts#runScheduler

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
