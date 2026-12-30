# 5. Machine hold — is `MACHINE_HOLD_DAYS` enforced?

**Verdict: works, but the prompt's premise is slightly off.** `MACHINE_HOLD_DAYS`
is not a minimum wait before resume; it is the number of days a paused order may
keep its machine bound before the Night pass releases it. The bound is enforced.

## What the design says

`lat.md/scheduler.md#Carry-over and resume`: "`MACHINE_HOLD_DAYS` is 5 and
`AUTO_CANCEL_PAUSED_DAYS` is 21"; `MACHINE_HOLD_DAYS` and
`AUTO_CANCEL_PAUSED_DAYS` "bound retention". The engine comment on the constant
says "Days a machine stays committed to a paused order before it goes stale."

## What the code does

- `src/farmbench/engine/scheduler/carry-over.ts#MACHINE_HOLD_DAYS` = 5.
- `#isStale(order, day, yearIndex)` returns true only when the order is paused
  and `pausedDays(...) > MACHINE_HOLD_DAYS` (i.e. on day 6, not day 5).
- `#releaseStaleMachine` clears `machineId` and stamps `stale: true` on a stale
  paused order. Called by the Night carry-over pass in
  `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (~line 2391).
- `#reassignStaleMachine` lets a stale paused order with no machine claim a free
  compatible machine in the day-path `resumeWeatherPausedOrders`
  (`src/farmbench/engine/scheduler/index.ts`, ~line 1779) so it does not stall
  forever after hold expiry.
- The observation exposes `machineHoldRemainingDays` through
  `src/farmbench/engine/observe.ts#carryoverObservation`.

## Probe evidence — `runtime-probed (seeded tick)`

`probes/probe-night-bounds.seed1.out`:

```json
"machineHold": {
  "age5": { "status": "paused_weather", "machineId": "grain_truck_25t", "stale": null },
  "age6": { "status": "paused_weather", "machineId": null,                 "stale": true }
}
```

The machine is still bound at paused age 5 and released exactly at age 6 — the
`> MACHINE_HOLD_DAYS` boundary. The order stays paused (the agent's to resume),
as the code comment says.

## Gaps found here

1. **Observation off-by-one.** At age 5, `machineHoldRemainingDays` is
   `Math.max(0, 5 - 5) = 0` while the machine is still bound. At age 6 it is also
   0. An agent reading "0 days remaining" cannot distinguish "released now" from
   "released tomorrow". Fix: report
   `Math.max(0, MACHINE_HOLD_DAYS + 1 - age)` or a boolean `machineReleased`.
2. **`MACHINE_HOLD_DAYS` cannot block a resume, only release a binding.**
   A paused order may be resumed manually at any age via `resume_work_order`
   before the hold expires (see the probe in [04-auto-resume.md](04-auto-resume.md),
   where `resume_work_order` succeeds at age 0). The prompt wording "honored
   before a held order can resume" therefore has no code path: the constant is a
   release horizon, not a resume gate. This is defensible design, but it should
   be stated explicitly in the doc line so an auditor does not read it as a
   minimum-hold.
