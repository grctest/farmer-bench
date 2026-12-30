# 4. Overdue bump — is the nightly priority bump bounded at `OVERDUE_BUMP_CAP`?

**Verdict: works, but unreachable for ordinary field-work orders.** The Night
pass raises a dated, overdue order by exactly one priority point per night and
holds the priority at 7 once `OVERDUE_BUMP_CAP` is spent. The bump is persisted
on the order (`overdueBumps`) and exposed in the work-order observation. However,
no field-work tool sets a due day, so in a normal farming year the overdue path
only applies to herd-work and custom-job orders (F2).

## What the design says

`lat.md/scheduler.md#Carry-over and resume`: "Overdue orders gain a nightly
priority bump up to `OVERDUE_BUMP_CAP` ... The overdue bump cap is 7
one-per-night visibility boosts, not a runaway priority."

## What the code does

- `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_BUMP_CAP = 7` (line 137).
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (lines
  ~2408–2455): for any non-terminal overdue order (`isOverdue`), if
  `bumps < OVERDUE_BUMP_CAP`, it writes `{ priority: priority + 1, overdueBumps:
  bumps + 1 }`; otherwise it leaves the priority alone and emits the "bump
  budget spent, priority held" notice. It is the only writer of `overdueBumps`
  in `src/` (`rg overdueBumps`).
- `src/farmbench/engine/observe-views.ts#buildObservationContext` publishes
  `basePriority`, `overdueBumps`, `bumpCap`, `bumpsRemaining` and
  `nextBumpPriority`; `observe.ts#carryoverObservation` publishes `overdueBumps`
  and `bumpCap`.
- `src/farmbench/engine/scheduler/work-orders.ts#isOverdue` is false when
  `dueDay === null` (line 1667) — the key reachability constraint.

## Probe evidence — `runtime-probed (seeded tick)`

`probes/probe-paused-ttl-and-bump.seed1.out`, queued order due day 1:

| Night day | overdue days | priority | overdueBumps |
|---|---|---|---|
| 2 | 1 | 1 | 1 |
| 8 | 7 | 7 | 7 |
| 9 | 8 | 7 | 7 |
| 22 | 21 | 7 | 7 |
| 23 | 22 | 7 | 7 (cancelled) |

`overdueSummary.reachesCap` is day 8, `priority: 7, overdueBumps: 7`; after that
every night keeps priority 7. The bump never exceeds the cap in the probe.

## Probe / source evidence of the reachability gap

`probes/probe-dispatcher-resume-loop.seed1.out` (`start_work_order` →
`activate_work_order` on the public surface) shows the created order's
`dueDay` is `null`. `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
calls `createWorkOrder` at lines ~1311–1337 without `dueDay`, and
`createWorkOrder` defaults `dueDay: input.dueDay ?? null` (line 662). No tool
input schema accepts a due day for a field-work order. The only dated order
creators in `src/` are:
- `src/farmbench/engine/herd-work.ts` (~342–350, `dueDay: session.scheduledDay`),
- `src/farmbench/engine/custom-job-market.ts` (~271, `dueDay: state.clock.day`).

So the bump is live and correct, but the persona "let a field order go overdue
and watch the Night bump" cannot be exercised without a herd-work or custom-job
order.

## Gaps found here

1. **Field-work orders are undated** (F2), so the nightly bump is unreachable
   for plant/harvest/spray/till/haul orders created through `start_work_order` /
   `plant_field` / `harvest_field`.
2. **No countdown or "next bump" on the compact carryover slice**: `carryover`
   gives `overdueBumps` and `bumpCap` but not the current `priority` or
   `nextBumpPriority`; the agent must read `workOrders` for those (F9).
3. **The bump is applied to paused overdue orders too**, which is consistent
   with the wording but can look surprising when the same order cancels at its
   pause TTL a moment earlier in the same loop. Not a defect.

