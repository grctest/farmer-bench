# 06 — Scheduler passes

## Question

Do nightly scheduler passes run after the standing rules, in order?

## Contract and source trace

`lat.md/scheduler.md#Scheduling loop` says `createSchedulerSystem` "at Night it
first runs `runNightAutomations`, then (unless
`pausedOrderCarryover.enabled === false`) cancels paused orders past the age
cap and releases idle operators and stale machines, and only then dispatches
queued work." `lat.md/scheduler.md#Standing night automations` contradicts
this by saying the rules apply "after the scheduler pass". Since the engine is
the authority for the order, the code wins.

Source path — `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`:

1. `runNightAutomations` when `completedClock.phase === 'night'`
   (lines 2324–2332).
2. Convert every execution into an `AUTOMATION_EXECUTED` notice
   (lines 2334–2355).
3. Carry-over block (lines 2357 onward): paused-order TTL, owner-pause
   handling, nightly operator release, stale-machine release, overdue bump,
   overdue auto-cancel.
4. `runScheduler(...)` dispatch (line 2545).

The dispatcher sorts via `sortWorkOrders`; standing-rule work orders created
in step 1 are visible to the carry-over and dispatch steps of the same tick.

## Probe evidence

- `probe-night-passes-rules.seed1`: the irrigation work order was created at
  `createdTick: 3` (the night tick) and is present by morning; no other
  scheduler work-order change was required to observe it. The execution log
  order matched the rule order.
- `probe-night-passes-dispatch-order.seed1`: even with
  `autoActivateIrrigationEnabled: true` and a free `irrigation_pivot` machine
  installed, the rule did not auto-activate because no
  `irrigation_controller` asset was installed. The order remained `proposed`,
  so the same-night dispatch had nothing to run. The reason string misreported
  the cause as "no free irrigation pivot machine is available" (F1).
- `probe-night-passes-multiday.seed1`: the standing rule's proposed order is
  visible to the scheduler every night and remains pending
  (`already_scheduled`), confirming the rule and dispatch share one state
  view.

## What works

- The order is explicit and deterministic: standing rules first, then
  carry-over cleanup, then dispatch in `sortWorkOrders` priority order.
- Standing-rule output (proposals, activations, notices) is in the state the
  same tick's dispatcher reads, so a rule that does auto-activate (when all
  gates pass) can be dispatched in the same Night.

## What is broken or missing

- **The "after the scheduler pass" doc claim is wrong** (F5). It could lead a
  reader to expect the runner to see post-dispatch state; it does not.
- **An unactivated proposal is a dead end for the rest of the Night**: with
  the default run config, `irrigation_timer` creates a `proposed` order and the
  dispatcher skips proposed orders. There is no agent turn during Night to
  activate it; the agent must wait for morning, close reflection, and call
  `activate_work_order` (requiring a pivot machine and operator).
- The scheduler's automation notices use `NOTICE-AUTO-${year}-${day}-${index}`
  without `uniqueNoticeId`; a replayed Night can collide (F8).

## Fixes

- Fix the docs to match the code order.
- Surface the "proposed, needs activation tomorrow" outcome in the next
  morning's observation/alert rather than only a Night notice.
- Use `uniqueNoticeId` for the `AUTOMATION_EXECUTED` notices.

## Status

- Evidence class: `source-verified`, `runtime-probed`, `docs-verified`
- Outcome: **partial** — code order correct; documentation wrong and the
  practical same-night handoff is blocked by the activation gate.
