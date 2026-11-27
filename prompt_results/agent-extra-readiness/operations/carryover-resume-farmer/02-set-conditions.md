# Stage 2 — Set conditions

## Question

Does `setResumeConditions` record conditions the agent can later inspect, and are those conditions actually attached to the order that resumes?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume` (lines 39–41) names `setResumeConditions` and `resumeConditionsMet` as the pair that encodes why an order can restart. `carry-over.ts:38-49` publishes a closed four-key `ResumeConditions` set (`min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`); `parseResumeConditions:67-87` rejects unknown keys and non-finite values.

## What works

- `setResumeConditions` (`carry-over.ts:90-95`) is a real immutable state mutation: it replaces `order.resumeConditions` with the parsed object. The live caller is the tool `set_resume_conditions` (`tools/registry/scheduler.ts:924-980`, setter at `:962`), which writes the updated order back into `state.workOrders` (`:970-973`) and echoes the stored value (`:977`).
- Probe (`probe-07-loop.ts`, `scenario1`/`scenario2`): `set_resume_conditions {workOrderId:'WO-001', conditions:{min_soil_temp:99}}` → `ok:true`, `data.resumeConditions:{min_soil_temp:99}`; the order object in `session.run.state.workOrders[0]` carries the same `resumeConditions`.
- Invalid conditions are rejected: `parseResumeConditions` throws on unknown keys / non-finite numbers, which the tool maps to `VALIDATION_ERROR` (`scheduler.ts:957-969`).
- The conditions survive into the resumed order object: after a bypass resume, `finalConditions` still equals `{min_soil_temp:99}` (probe `scenario2`), so the data is persisted, not dropped.

## What is broken or missing for an AI agent

- **There is no getter.** The only way to inspect conditions is the setter's echo or the raw order object; `buildObservation` omits the field (stage 1), and `get_work_order_resume` returns a decision, not the recorded gates (`scheduler.ts:898-917`). An agent resuming after a reload cannot see what it set.
- **The setter has no state precondition.** `set_resume_conditions` never checks `isPaused(order)` (`scheduler.ts:930-979`), so gates can be attached to `proposed`, `queued`, or `active` orders where nothing ever evaluates them. Probe: the first scenario sets conditions on an operator-paused order that is then refused by the operator-pause rule, so the gates are inert.
- **No provenance.** Setting or clearing conditions writes no ledger entry, notice, or operations-log record; unlike cancellation, there is no audit trail of who changed the resume policy or when.
- **The conditions are checked only if a caller supplies four observed numbers** (stage 3). Recording them therefore creates the appearance of a constraint without guaranteeing one — the definition of an advisory seam.

## Fix

1. Add a read-only `get_resume_conditions` tool (or include `resumeConditions` in `get_work_orders` and `buildObservation`) so an agent can inspect persisted gates without re-issuing a mutation.
2. Require `isPaused(order)` in `set_resume_conditions` and return `VALIDATION_ERROR` otherwise; add an explicit `action:'clear'` schema branch so clearing is typed.
3. Emit a bounded notice/operations-log entry on set/clear with order id, day, and the normalized condition keys, so the decision trail is observable.
4. Wire the setter's result into the same state that the resume tools read (already true today) and add a regression test that a recorded gate blocks both `resume_work_order` and the scheduler's auto-resume path (currently only the former, and only with explicit observed args).

## Evidence citations

`src/farmbench/engine/scheduler/carry-over.ts:38-49,67-95,98-103`; `src/farmbench/tools/registry/scheduler.ts:924-980`; `src/farmbench/engine/observe.ts:383-404`; `lat.md/scheduler.md#Carry-over and resume:37-41`; probe `probe-07-loop.ts` fields `scenario1.setConditions`, `scenario1.finalConditions`, `scenario2.setConditions`, `scenario2.finalConditions`.
