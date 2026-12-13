# Stage 8 - Evidence and settlement

## Is the bound in settled state or advisory?

Settled state, source-verified:

- TTL cancel is a real `cancelWorkOrder` on the persisted work-order list, with a notice (`src/farmbench/engine/scheduler/index.ts:2287-2296`), and the cancelled status is terminal (`isOverdue` excludes terminal, `work-orders.ts:1591`).
- Bump is a persisted `priority`/`overdueBumps` write (`index.ts:2348-2355`; `WorkOrderState.overdueBumps`, `work-orders.ts:501-506`).
- Overdue cancel is a real cancel (`index.ts:2338-2346`).
- Resume decisions are applied through `applyResumeDecisionPlan` (`index.ts:2414-2418`) and `applyResumeCancel` (`carry-over.ts:784-830`, deterministic ledger posting).
- Observability: `carryoverObservation` publishes the counters (`observe.ts:3130-3160`), and `get_action_capacity` publishes predicted clear ticks (`registry/scheduler.ts:247-261`).

## What is not proven here

- No fixed-seed 365-day run was executed in this batch, so the year-long interplay (year-boundary ageing, repeated pauses, notice volume) is **not re-probed**. The absolute-day helpers (`pausedDays`, `overdueDays`) are the year-boundary mechanism and are source-verified.
- The repair-downtime auto-resume path (`machinery-system.ts:1066-1140`) resumes without `autoResumeDecision`; its interaction with the TTL across a season is the main open risk (F5).

## Verdict

The TTL and bump are enforced in settled state with observable counters, not advisory. Remaining risk is boundary/documentation drift plus the repair resume path.
