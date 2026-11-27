# Stage 6 — Dispatch loop

## Question

Trace `runScheduler`: does the live loop call the sort/preempt/select helpers, and are chosen orders actually settled?

## Intended contract (docs)

`lat.md/scheduler.md#Scheduling loop`: `createSchedulerSystem` wraps `runScheduler`, posts fuel and wear ledger costs, gates crop completion, and enforces qualification, truck-slot, and fatigue rules. `lat.md/simulation#Tick ordering` fixes the scheduler's slot in `CANONICAL_SYSTEM_ORDER`.

## What works

- All three helpers are live in the single dispatch function `src/farmbench/engine/scheduler/index.ts#runScheduler:245-684`:
  - `sortWorkOrders` at 303-305 (active orders) and in resume loops at 766/795/853.
  - `selectNextQueuedOrder` at 516-517 in the queued-promotion `while` loop.
  - `preemptForHigherPriority` via `preemptQueuedOrder` at 584 → 723.
  This directly **refutes** the prompt's suspicion that preemption/selection are advisory-only helpers; grep finds no other production callers and no dead duplicate.
- The loop applies real capacity and gates: `availableSlots` (326-332), qualification checks (347-381), trafficability (383-399), machine state (401-420), truck slots (530-538), fatigue slip (427-436), and skill-based operator assignment (554-577).
- Settlement is real. `createSchedulerSystem` (981-1275) posts fuel/wear for each progressed order via `postWorkOrderCosts` (1148-1167), applies machine wear (1168-1191), and applies field/crop completion effects (1192-1271). Probe `probe-live.ts` `settlement`: ledger postings 4→59, notices 0→108, `WORK_ORDER_COMPLETE` notice "WO-001 complete". The 30-day order timeline shows WO-001 (priority 9) progressing 0→79%→86%→100% and completing on day 3.
- `assertStateInvariants(next)` runs at the end of every `runScheduler` tick (index.ts:682), so a broken arbitration mutation fails fast rather than silently corrupting state.

## What is broken or missing for an AI agent

- **Dispatch cannot be driven for multiple orders from the tool surface at a fresh opening.** `probe-live.ts`: `buy_land` failed `INSUFFICIENT_FUNDS`, leaving one field; `activate_work_order` for the second order failed `OPERATOR_BUSY` because the only operator is `W-owner` and owner slots are single (index.ts `boundOperatorIds`). The second order stayed `proposed` and never entered the scheduler's `queued` set across 30 days, so the persona's "queue several enterprises and watch dispatch" scenario cannot be staged from seed 1 without first earning capital/hiring.
- **`preemptQueuedOrder` is reachable but destructive** (stage 4): the live preemption branch strands the displaced order rather than returning it to the queue.
- The night re-validation helper `autoResumePlan` is called (1098) but only feeds `plannedResumes` telemetry (1105-1107, 1114-1116); it does not choose which orders resume. Actual auto-resume is `resumeWeatherPausedOrders`, which never consults `resumeConditionsMet` (carry-over.ts:111-143). See stage 7.

## Fix

1. Make early-season multi-order dispatch reachable: either reduce the first-parcel purchase price in the catalog/opening capital, or expose a queued-order creation tool that binds no resources (`queue_operation`) so several enterprises can be queued from day 1.
2. Route preemption output back to `queued` (stage 4 fix) and drive night resume decisions from `autoResumePlan` decisions (stage 7 fix).
3. Add a CLI/dispatcher probe that stages 2+ enterprise orders on seed 1 and asserts each reaches `complete` within a bounded number of ticks, so this wiring is guarded by an executable check.

## Evidence citations

`src/farmbench/engine/scheduler/index.ts#runScheduler:245-684,303-305,516-517,584,682`, `#preemptQueuedOrder:702-738`, `#createSchedulerSystem:981-1275,1148-1271`, `#postWorkOrderCosts:931-971`; probe `probe-live.ts` fields `liveSetup`, `timeline`, `settlement`; probe `probe-arbitration.ts` fields `strictPriority`, `preemption`, `sameTierRotation`, `progressOrder`.
