# Stage 4 - Overdue bump

## Constant and mechanism

`OVERDUE_BUMP_CAP = 7` (`src/farmbench/engine/scheduler/carry-over.ts:123`). The Night pass (`src/farmbench/engine/scheduler/index.ts:2328-2368`):

- computes `bumps = carried.overdueBumps ?? 0`;
- only while `bumps < OVERDUE_BUMP_CAP` raises `priority` by exactly 1 and stores `overdueBumps: bumps + 1` (`:2348-2355`);
- otherwise keeps the elevated priority and emits `bump budget spent, priority held` (`:2356-2366`).

## Is the bump bounded?

Yes. The counter is persisted on the order (`WorkOrderState.overdueBumps`, `work-orders.ts:501-506`, documented as a lifetime budget), so the bump cannot repeat after a pause/resume or a year rollover, and no other code path writes `priority` from overdue status. The only other writer is the agent's explicit `reorder_work_order` (`registry/scheduler.ts:572` -> `reorderWorkOrder`, `carry-over.ts:496-505`), which is a deliberate override, not an automatic bump.

## What works

The bump is a visibility boost with a hard budget, exactly as documented in `lat.md/scheduler.md#Carry-over and resume` and `#Scheduling loop`.

## What is missing

- The budget is never reset, by design (`work-orders.ts:504`), so a re-dated order keeps its spent budget; an agent that extends a due date cannot restore the bump.
- The observation publishes `overdueBumps`/`bumpCap` (`observe.ts:3152-3153`), which is good; but `autoCancelDays` in the same row is the pause TTL (F3).
