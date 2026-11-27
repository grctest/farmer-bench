# Stage 2 — Delegation night

Question: does `advanceDelegationNight` flag unreviewed critical work and fail closed?

## Source-verified chain

`src/farmbench/engine/delegation.ts#advanceDelegationNight:379-425`:

1. calls `advanceStandingDuties(state, seed)` first (`:383`) and preserves its result;
2. walks `taskAssignments`, skipping `verified`/`failed` and tasks not overdue (`:388-398`);
3. marks overdue `critical` tasks (`TASK_KIND_SPECS[kind].critical === true`) with `status: 'failed'` when `reviewState === undefined` and no foreman auto-verification applies (`:400-415`);
4. a foreman with `reviewThreshold`/`autoVerify` may auto-verify when `taskReviewScore >= reviewFloor` (`:402-421`).

Live callers: `src/farmbench/engine/labor-system.ts:686` (`runNightDomainPasses`) and `:791` (the dedicated labour Night path that also computes `justFailedTaskIds`); indirect caller `createLaborSystem` → `runTick` slot `labor` (`tick.ts:26-43`). `lat.md/scheduler.md#Supervisor hierarchy` states the Night labour pass calls this so critical unreviewed work fails closed.

## What works / what is broken

Flagging is real: an overdue, critical, unreviewed task becomes `status: 'failed'` in state. "Fail closed" is only partial: the function does not block payroll or scoring itself; downstream consumers interpret the failed status. Payroll interpretation is restricted to tasks that failed *this* Night (F1), and ranking uses a separate count comparison (F2). No dispatcher-level negative probe with an injected critical task was run in this audit; the chain above is source-verified.

## Fix

Persist a stable `reviewState: 'unreviewed_failed'` on tasks failed for missing review, so downstream passes can distinguish a critical review failure from other failures without relying on a one-Night `justFailedTaskIds` set. Use that stamp in payroll withholding (F1) and ranking (F2).
