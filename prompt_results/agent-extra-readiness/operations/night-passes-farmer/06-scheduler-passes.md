# Stage 6 — Scheduler passes

**Question:** do nightly scheduler passes run after the standing rules, in order?

## What works (source-verified)

Inside `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (lines 2282 onward) the
Night path is a deterministic sequence:

1. Derive `capacityResourcesForState` and `phaseCapacity` once (lines 2292–2306) so snapshot,
   reserve and dispatch agree with `get_action_capacity`.
2. Run `runNightAutomations` when `completedClock.phase === 'night'` (lines 2307–2315).
3. Convert every execution record into an `AUTOMATION_EXECUTED` notice, preserving `enablingTool`,
   `activationTargetId` and `fieldId` (lines 2316–2340).
4. Unless `pausedOrderCarryover.enabled === false`, cancel paused orders past
   `AUTO_CANCEL_PAUSED_DAYS`, release idle operators/stale machines, bump or cancel overdue orders,
   and apply `autoResumePlan` (lines 2341–2523). `lat.md/scheduler.md#Carry-over and resume` pins
   the comparator `isPastAutoCancelThreshold` as the single 21-day authority.
5. `runScheduler` dispatches queued work with the same capacity snapshot (lines 2528–2536), then
   completion/fuel/wear settlement (lines 2537–2608).

Across the tick, `CANONICAL_SYSTEM_ORDER` puts `scheduler` at slot 3 and `finance` at slot 13
(`src/farmbench/engine/tick.ts`, lines 26–43). The finance composer's night pass is a hard-coded
chain of twenty-plus wrappers (`src/farmbench/engine/finance-system.ts#createFinanceSystem`, lines
158–193) whose order is hash order (`lat.md/finance-night.md`). Scoring and observation are the
final reporting slots. So standing rules and same-system dispatch happen before finance settlement,
and the full Night cash/NAV state is visible to `covenantsNight` (finance-system.ts:190–192).

## What is broken or missing for an agent

- The order is correct in code but **implicit** — there is no named list or assertion that pins
  "automation → carry-over → dispatch → finance → scoring". Prior finding **F5** remains open:
  a refactor can silently reorder it, and the published hash would change without an obvious
  owner. Finding **F5**.
- `lat.md/scheduler.md#Standing night automations` line 82 says rules are applied "after the
  scheduler pass", contradicting both line 63 of the same doc and the code. An agent reasoning
  from that section would expect its irrigation proposal to be dispatched on a *later* pass, when
  in fact dispatch happens in the same system immediately after the runner. Finding **F6**.

## Fix

Extract the Night sub-sequence into a named constant (e.g. `NIGHT_SCHEDULER_PASSES`) in
`scheduler/index.ts`, add a comment that its order is hash order, and fix the `lat.md` line 82
sentence to "applies enabled rules **before** the scheduler's Night dispatch".

## Evidence

`lat.md/scheduler.md#Scheduling loop` and `#Carry-over and resume`; `lat.md/simulation.md#Tick ordering`;
`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`;
`src/farmbench/engine/finance-system.ts#createFinanceSystem`;
`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`.
Runtime was not re-probed (static evidence only).
