# Stage 5 — Overdue cancel

## Question

Past `OVERDUE_AUTO_CANCEL_DAYS`, is the overdue order actually cancelled?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume` (line 41) states overdue orders "cancel at `OVERDUE_AUTO_CANCEL_DAYS` days." `carry-over.ts:22-27` sets `OVERDUE_AUTO_CANCEL_DAYS = 21` and says it mirrors the paused TTL "so stalled queued work cannot sit in the queue forever behind a permanent bump." `carry-over.ts#overdueCancelDue:282-290` requires `isOverdue && overdueDays > 21`; `work-orders.ts#isOverdue:1139-1149` requires `currentDay > dueDay` and a non-terminal status.

## What works

- The horizon is enforced by the live night pass. Chain: `runTick` → `createSchedulerSystem.run` (`index.ts:981`) → night block (`:1014`) → `index.ts:1059` calls `overdueCancelDue(carried, completedClock.day)` → `cancelWorkOrder(carried, 'overdue_window_closed')` (`:1060`) and emits an `OVERDUE_ORDER` notice (`:1061-1068`).
- Probe `probe-ops13.ts` `overdueCancel` (paused_operator, fresh pause, due day shifted so the order is 20–23 days overdue at the first night):

  | days overdue at night | 20 | 21 | 22 | 23 |
  |---|---|---|---|---|
  | status | paused | paused | **cancelled** | **cancelled** |
  | reason | operator gap | operator gap | `overdue_window_closed` | `overdue_window_closed` |
  | notice | "priority raised" | "priority raised" | "overdue 22 days; auto-cancelled" | "overdue 23 days; auto-cancelled" |

  So cancellation starts strictly past 21 days (first at 22), consistent with `overdueCancelDue` using `>`.
- Unlike the paused-TTL cancel (which emits no notice), the overdue cancel does emit a discoverable `OVERDUE_ORDER` notice with the overdue day count.

## What is broken or missing for an AI agent

- **"Cancel at 21 days" in the docs vs `> 21` in code.** An agent reading `lat.md/scheduler.md:41` expects cancellation on day 21; the code waits until day 22. This mirrors the TTL off-by-one in stage 3 but is at least internally consistent with `overdueCancelDue`.
- **The cancel is sunk-cost-free by construction.** `index.ts:1055-1057` explicitly notes "same sunk-cost-free style as the stale-pause cancel above"; the `autoResumeDecision` cancel branch's `sunkCostCents` booking (`carry-over.ts:337-349`) is never used here. The two cancel paths have different consequences for the same work.
- **Terminal orders vanish from the briefing.** `observe.ts:1584` filters terminal orders, so once cancelled the record is gone from `buildObservation`; only `get_work_orders` (and the persisting notice) reveals why. An agent that does not call the raw tool sees work silently disappear.
- **In a real 365-day run the horizon may never be reached.** Probe `probe-ops13.tsc`/`probe-ops13c.ts` season: the seeded overdue `queued` order dispatched and settled `complete` after only 2 bumps (`overdueBumps:2`), so the 22-day cancel never fired. The cap/horizon are reachable only for work that truly cannot dispatch (e.g. no capable free machine for the whole horizon).

## Fix

1. In `lat.md/scheduler.md#Carry-over and resume`, state the exact boundary ("cancelled once `overdueDays > OVERDUE_AUTO_CANCEL_DAYS`, i.e. on day 22") and do the same for the paused TTL after picking a boundary.
2. Route both overdue and paused cancellation through one decision helper that returns `{reason, sunkCostCents, notice}`, and post the sunk cost on both paths if that is the intended contract — or remove `sunkCostCents` from the published decision if it is not.
3. Keep a bounded terminal-order slice in `get_work_orders` / the briefing (reason + cancel day) so a cancelled order does not vanish without explanation.

## Evidence citations

`src/farmbench/engine/scheduler/carry-over.ts:22-27`, `#overdueCancelDue:282-290`; `src/farmbench/engine/scheduler/work-orders.ts#isOverdue:1139-1149`; `src/farmbench/engine/scheduler/index.ts:1059-1068`; `src/farmbench/engine/observe.ts:1584`; `lat.md/scheduler.md#Carry-over and resume:41`; `--seed 1` probes `probe-ops13.ts` (`overdueCancel`, season).
