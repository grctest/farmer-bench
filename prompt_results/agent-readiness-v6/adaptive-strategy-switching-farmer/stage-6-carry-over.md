# Stage 6 - Carry-over

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `set_resume_conditions`, `resume_work_order`, `get_work_order_resume`,
`advance_one_day`, `cancel_work_order`. Engine:
`src/farmbench/engine/scheduler/carry-over.ts`, `runScheduler`.

## Evidence matrix

| Gate | Result | Item | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `set_resume_conditions` | one entry; attaches or clears `min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`, `smoke_index_max`, `lightning_clear` | `src/farmbench/tools/registry/scheduler.ts:1235-1295` | source-verified |
| Effective | Pass | gate validation | unknown keys and out-of-range values throw `RangeError`; the tool returns `VALIDATION_ERROR` with the reason and leaves the order unchanged | `carry-over.ts#parseResumeConditions` (160-206) | source-verified |
| Effective | Pass | gate evaluation | each condition compared with observed soil temp, moisture, wind, rain, smoke, lightning; a missing observation holds with `FIELD_NOT_TRAFFICABLE` | `carry-over.ts#resumeConditionsMet` (228-300) | source-verified |
| Effective | Pass | auto-resume decision | 21-day pause cap cancels (`AUTO_CANCEL_PAUSED_DAYS`); weather/lightning/traffic hold with restart delay; a closed agronomic window cancels with sunk cost; operator pauses never auto-resume; a resume needs an available qualified operator | `carry-over.ts#autoResumeDecision` (665-775) | source-verified |
| Settled | Pass | cancel settlement | `applyResumeCancel` cancels the order, restores an abandoned transplant batch, and posts the priced sunk cost (`losses` debit / `cash` credit) with a deterministic notice id; zero cost leaves the ledger untouched | `carry-over.ts#applyResumeCancel` (778-...) | source-verified |
| Exposed | Pass | `get_work_order_resume` | read-only; for a real order it returns allowed/action/decision code, reason, sunk-cost preview and the cap | `scheduler.ts:1161-1232` | source-verified |
| Exposed | Pass | `resume_work_order` | re-validates gates and operator qualification; refuses caller-supplied observed conditions (`VALIDATION_ERROR`); cancels if the window closed | `scheduler.ts:1297-1400` | source-verified |
| Executed | Partial | `advance_one_day` | the registered handler is a no-op returning the clock; the real full-day cascade is a dispatcher special case (`invokeTool`, horizon-guarded) | `src/farmbench/tools/registry/labor.ts:877-891`; `src/farmbench/runner/dispatcher.ts:1375-1450` | source-verified; AS-01 |
| Effective | Pass | idempotency after phase change | pause/resume transitions are validated by `assertTransition`; a completed or cancelled order cannot be resumed | `engine/scheduler/work-orders.ts#assertTransition` | source-verified |
| Observable | Pass | paused/overdue visible | `OVERDUE_ORDER` notice names `get_work_order_resume`; `pausedDays` and `isStale` publish age | `carry-over.ts:376-415`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE` | source-verified |
| Recoverable | Pass | stale machine | `releaseStaleMachine` / `reassignStaleMachine` recover a machine held by a stale order | `carry-over.ts:415-465` | source-verified |

## Notes

- The carry-over chain is complete and guarded: conditions are engine-observed,
  not caller-supplied; cancellation settles sunk cost once.
- The `advance_one_day` split between registry stub and dispatcher is a
  plumbing smell (AS-01) but the end-to-end behavior exists.
- Old enterprises keep incurring costs after a pivot unless the agent cancels
  their orders or exits the enterprise; nothing auto-cancels at a pivot.
