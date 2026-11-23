# Stage 6 — Overdue cancel

## Question

Is `OVERDUE_AUTO_CANCEL_DAYS` honored before an overdue order cancels, and is `OVERDUE_BUMP_CAP` a real bound?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume:41` says overdue orders gain a nightly priority bump up to `OVERDUE_BUMP_CAP` and cancel at `OVERDUE_AUTO_CANCEL_DAYS` days. `carry-over.ts:22-36,264-290` defines `overdueDays` and `overdueCancelDue` as pure functions; `isOverdue` (`work-orders.ts:1139-1149`) requires a dated, non-terminal order past its due day.

## What works

- All four constants are real and published: `MACHINE_HOLD_DAYS=5`, `AUTO_CANCEL_PAUSED_DAYS=21`, `OVERDUE_AUTO_CANCEL_DAYS=21`, `OVERDUE_BUMP_CAP=7` (`probe-07-bounds.ts` → `bounds`).
- The night pass enforces both the bump budget and the cancel horizon: live-caller chain `engine/scheduler/index.ts:1058-1089` (`isOverdue` → `overdueCancelDue` → `cancelWorkOrder(...,'overdue_window_closed')`, else `priority+1` while `bumps < OVERDUE_BUMP_CAP`) ← `createSchedulerSystem.run:981-986` ← `runTick` ← `endPhase` ← dispatcher `end_phase`.
- Probe `probe-07-bounds.ts` `overdueCancel`: an order 22 days past due is `cancelled` at the night tick with a single notice `WO-001 overdue 22 days; auto-cancelled` (code `OVERDUE_ORDER`). A 1460-tick season probe confirms it stays cancelled to final clock with exactly one `OVERDUE_ORDER` notice (`probe-07-season.ts`).
- A separate 21-day paused cap is enforced: `index.ts:1029-1035` cancels a long-paused operator order with `stale_paused_order`; probe `probe-07-paused-cancel.ts` shows `pausedDay:-20 → cancelled` at night.

## What is broken or missing for an AI agent

- **The two 21-day caps are different rules with different observability.** Overdue cancellation posts an `OVERDUE_ORDER` notice; stale-pause cancellation posts none (no notice construction near `index.ts:1035`). Cancelled orders are terminal and filtered from `buildObservation` (`observe.ts:1583-1585` filters `TERMINAL_WORK_ORDER_STATUSES`), so the agent sees an order vanish with only a `pausedReason:'stale_paused_order'` on a state object it is no longer shown.
- **The bump cap is enforced but not agent-visible.** `overdueBumps` and the derived priority bump are written to state (`index.ts:1070-1077`), but neither `WorkOrderObservation` (`observe.ts:383-404`) nor the queued-order alert (`observe.ts:1638-1639`) publishes `overdueBumps` or the remaining budget; the queued alert shows only priority and due day.
- **Overdue bumping and cancellation do not consult `autoResumeDecision`.** The same night block computes an `autoResumePlan` with `windowOpen:true` (stage 4) that can report `plannedResumes:1` for an order whose due day is past; the cancel and the "planned resume" are independent decisions on the same state.
- **No sunk-cost settlement on the real overdue cancel.** Unlike the documented `WEATHER_WINDOW_CLOSED` branch, the live `cancelWorkOrder` calls at `index.ts:1035,1060` release bindings but post no ledger entry. A cancelled 20-acre till order leaves no cost charge in the season probe.

## Fix

1. Emit a `STALE_PAUSED_ORDER` notice at `index.ts:1035` (mirroring the `OVERDUE_ORDER` notice at `:1061-1068`) and include the order id, pause age, and day.
2. Add `overdueBumps`, remaining bump budget, and a `cancelDueDay` (`dueDay + OVERDUE_AUTO_CANCEL_DAYS`) to `WorkOrderObservation` and the queued-order alert.
3. Derive `windowOpen` in the night resume context from `overdueCancelDue`/due day so a planned resume cannot coexist with an overdue cancel decision.
4. Decide explicitly whether cancellation should book sunk cost; if so, post it through `postLedgerEntry` in the same night block, and update `lat.md/scheduler.md#Carry-over and resume` to state which cancel paths charge it.

## Evidence citations

`src/farmbench/engine/scheduler/carry-over.ts:22-36,264-290`; `src/farmbench/engine/scheduler/work-orders.ts:1139-1149`; `src/farmbench/engine/scheduler/index.ts:1029-1089`; `src/farmbench/engine/observe.ts:1583-1585,383-404`; `lat.md/scheduler.md#Carry-over and resume:41`; probes `probe-07-bounds.ts` (`overdueCancel`), `probe-07-season.ts`, `probe-07-paused-cancel.ts` (`stalePausedCancel`).
