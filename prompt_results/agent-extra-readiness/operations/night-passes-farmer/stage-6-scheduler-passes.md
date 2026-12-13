# Stage 6 - Scheduler passes

Do nightly scheduler passes run after the standing rules, in order?

## What works

Inside the Night-close invocation of the scheduler system (`src/farmbench/engine/scheduler/index.ts:2233-2460`), the order is:

1. `runNightAutomations` (standing rules, asset loop, protected structures, power night) - `:2233-2240`.
2. Paused-order carry-over policy: stale-pause auto-cancel at the 21-day cap, overdue bump/cancel, owner pause, operator release, stale-machine release, due-year anchoring (`:2270-2370`).
3. Resume of paused orders (weather/zone-blocked, then repaired-machine operator pauses) (`:1636-1870`, called later in the pass).
4. Queued dispatch, including the per-order `advanceWorkOrder` and zone commits (`:1200-1480`).
5. Active-order progress limits, preemption and completion settlement (`:760-1210`, `:2460-2620`).

This matches `lat.md/scheduler.md#Scheduling loop`: "at Night it first runs `runNightAutomations`, then (unless `pausedOrderCarryover.enabled === false`) cancels paused orders past the age cap and releases idle operators and stale machines, and only then dispatches queued work."

Because `runNightAutomations` can append work orders (irrigation rule) and change machine condition/fuel/power, the following dispatch sees the updated state - the intended dependency direction.

## What is broken or missing

- The carry-over block can cancel a paused order (prompt 07, `FB-07-01`) and the automation block can create/activate an order, both by direct state edits; the ordering means an automation-created order is eligible for dispatch in the same tick, which is good, but there is no record tying the two (the automation execution log does not record the subsequent dispatch).
- `runNightAutomations` also advances the power outage at its end (`automation.ts:803-805`); consumers earlier in the same pass see the pre-advance power state while the persisted state is post-advance. The comment says this is deliberate ("so every reported night is seen as down by consumers"), but it means the power state during dispatch differs from the power state in the snapshot.

## How to fix

- Record `createdWorkOrderIds` in the automation execution log so the Night pass can be followed from rule to dispatch.
- Document (or move) the power-night advance relative to dispatch if the two views are meant to agree.

## Evidence

- `src/farmbench/engine/scheduler/index.ts:1200-1870,2233-2620`; `src/farmbench/engine/automation.ts:803-820`.
- `lat.md/scheduler.md#Scheduling loop`; `lat.md/simulation.md#Tick ordering`.
- Runtime: not re-probed.
