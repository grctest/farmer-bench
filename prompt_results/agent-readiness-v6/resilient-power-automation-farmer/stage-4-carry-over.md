# Stage 4 — Carry-over

`get_work_order_resume`, `set_resume_conditions`, `resume_work_order`: standing rules and
assets persist, paused orders revalidate windows/conditions/resources, stale orders cancel
with priced sunk cost, automation does not silently auto-resume operator pauses.

## Tools / symbols

- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (640-...),
  `#resumeConditionsMet` (228-...), `#applyResumeCancel`
- `src/farmbench/engine/scheduler/work-orders.ts#pauseWorkOrder` (780-...),
  `#resumeWorkOrder` (805-...)

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | resume tools registered via scheduler | source-verified |
| Reachable | requires a paused order | source-verified |
| Executed | `autoResumeDecision` re-validates before resume | source-verified |
| Effective | paused state persists across ticks; operator pause excluded from auto-resume | source-verified |
| Observable | resume conditions + pause reason surfaced | source-verified |
| Settled/durable | pause day/year persisted; stale cancellation priced | source-verified |
| Repeatable | machine re-bind for stale pauses | source-verified |

## Trace

- **Pause kinds:** `paused_weather`, `paused_operator`, `paused_zone_blocked`
  (`work-orders.ts:129-131,554-563`).
- **No silent auto-resume of operator pauses:** `autoResumeDecision` explicitly excludes
  `paused_operator` from automatic resumption (`carry-over.ts:629-715`).
- **Stale cancellation:** pause age past `AUTO_CANCEL_PAUSED_DAYS` cancels with a reason
  (`carry-over.ts:92-102,651-667`); machine hold window at `MACHINE_HOLD_DAYS`
  (`:92-104,395-404`).
- **Window revalidation:** a closed agronomic window while paused cancels
  (`:702`).
- **Sunk cost:** cancellation ledger treatment is in `applyResumeCancel`.

## Assessment

**Functional (source).** Pause aging, resume gates and stale cancellation are implemented
and operator pauses are protected from silent auto-resume.
