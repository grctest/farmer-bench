# Stage 4 — Overdue bump

## Question

Nightly, is an overdue order's priority raised by at most `OVERDUE_BUMP_CAP` — bounded, not unbounded?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume` (line 41) says overdue orders gain a nightly priority bump up to `OVERDUE_BUMP_CAP`. `carry-over.ts:29-36` defines `OVERDUE_BUMP_CAP = 7` and explains the bump is "a visibility boost, not a runaway — once the budget is spent the order keeps its (elevated) priority until it dispatches or the `OVERDUE_AUTO_CANCEL_DAYS` horizon cancels it." `work-orders.ts:286-292` documents `overdueBumps` as a lifetime per-order budget.

## What works

- The bump is genuinely bounded and mutates real state. Live caller chain: `runTick` (`tick.ts:92`) → `createSchedulerSystem.run` (`index.ts:981`) → night block (`:1014`) → overdue branch `index.ts:1058-1090`. For a non-cancelled overdue order, `if (bumps < OVERDUE_BUMP_CAP) { priority = priority + 1; overdueBumps = bumps + 1 }` (`:1070-1077`).
- Probe `probe-ops13.ts` `overdueBump` (paused_operator seeded 1 day overdue, fresh pause so it neither TTL-cancels nor dispatches), one observation per night:

  | night | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
  |---|---|---|---|---|---|---|---|---|---|---|
  | priority | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 7 | 7 | 7 |
  | overdueBumps | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 7 | 7 | 7 |

  The notice text flips from "priority raised" (nights 1–7) to "bump budget spent, priority held" (nights 8–10), matching `index.ts:1085-1087`.
- The raised priority is decision-grade, not decorative: `sortWorkOrders` (`work-orders.ts:1087-1102`) buckets by descending `priority`, so a bumped order is selected ahead of lower-priority queued work. The 365-day probe showed a seeded overdue `queued` order dispatch and settle `complete` after 2 bumps (`overdueBumps:2`), i.e. the visibility boost achieved its purpose.
- The bump count is inspectable via `get_work_orders` (probe `probe-ops13b.ts` `getWorkOrdersFirstKeys` included `overdueBumps`).

## What is broken or missing for an AI agent

- **The compact briefing does not show the budget.** `WorkOrderObservation` (`observe.ts:384-398`) omits `overdueBumps`, so the agent cannot see how many bumps remain without an extra `get_work_orders` call (stage 1 finding).
- **The cap is enforced by the night pass, not by the published decision.** `autoResumeDecision`/`autoResumePlan` (`carry-over.ts:330-395`) contain no bump logic; the only live bump caller is `index.ts:1071,1085`. An agent calling `reorder_work_order` (`scheduler.ts:369`) can still set an arbitrary priority directly, which the next night then increments *on top of* — the cap limits bumps, not absolute priority.
- **Bumps are not bounded against the overdue-cancel horizon in isolation.** A long-lived, stalled, non-dispatching order accumulates at most 7 bumps but then holds at priority 7 while waiting for the 22-day cancel (stage 5) — correct, but the agent is never told the remaining days to cancel.

## Fix

1. Add `overdueBumps` and `bumpsRemaining = max(0, OVERDUE_BUMP_CAP - overdueBumps)` to `WorkOrderObservation` and to the queued/overdue alert text.
2. Keep the cap in one place: expose a small `applyOverdueBump(order, currentDay)` helper in `carry-over.ts` and call it from `index.ts`, with a seed-1 test asserting priority never exceeds `initial + OVERDUE_BUMP_CAP`.
3. Label `reorder_work_order` priority overrides in the response so the agent knows the night bump stacks on its explicit value.

## Evidence citations

`src/farmbench/engine/scheduler/carry-over.ts:29-36`; `src/farmbench/engine/scheduler/index.ts:1058-1090`; `src/farmbench/engine/scheduler/work-orders.ts#overdueBumps:286-292`, `#sortWorkOrders:1087-1102`; `src/farmbench/tools/registry/scheduler.ts#reorder_work_order:369`; `lat.md/scheduler.md#Carry-over and resume:41`; `--seed 1` probes `probe-ops13.ts` (`overdueBump`, season) and `probe-ops13b.ts` (`orientation`).
