# Stage 1 — Orientation

Question: before acting, can the agent see paused/overdue status, day counters and resume rules?

## What works (source-verified)

- `src/farmbench/engine/observe.ts#CarryoverObservation` (`:3623-3644`) publishes, per order,
  `status`, `pausedDays`, `machineHoldRemainingDays`, `overdueDays`, `overdueBumps`, `bumpCap`,
  `autoCancelDays` and `windowOpen`. `carryoverObservation` (`:3749-3784`) derives them with
  the same `pausedDays`/`overdueDays`/`resumeWindowOpen` helpers the Night pass uses, and
  `buildObservation` attaches the view as `observation.carryover` (`:4023`, `:4370`).
  `get_observation` therefore gives the agent the countdown and the cap without recomputation.
- `src/farmbench/engine/observe-views.ts#buildObservationContext` (`:4820-4864`) projects each
  live work order with `status`, `pausedReason`, `priority`, `dueDay`, `pausedDay`,
  `pausedYearIndex`, `stale` and `resumeConditions`; `buildObservationTail` (`:4912-4981`)
  emits paused/queued alerts naming the correct enabling tool (`repair_machine`,
  `activate_work_order`, `resume_work_order`, `get_zone_status`, `get_action_capacity`).
- `src/farmbench/tools/registry/observe.ts#get_work_orders` (`:450-470`, phase `'*'`) pages the
  raw work orders, so the persisted counters and status are directly readable too.
- `src/farmbench/tools/registry/scheduler.ts#get_work_order_resume` (`:1176-1245`, phase `'*'`,
  read-only) runs the same `autoResumeDecision` against real state and returns
  `allowed`/`action`/`reason` plus `autoCancelPausedDays` (`:1212`, `:1241`).
  `set_resume_conditions` (`:1250-1307`) exposes the closed gate set.
- The dashboard renders "auto-cancels in Nd" from the same counters
  (`src/_astro/src/components/game/farm-desk.tsx:69`,
  `src/_astro/src/components/game/work-orders-desk.tsx:392`), but that is a human surface.

## What is broken or thin

- `get_night_resume_plan` (`registry/scheduler.ts#get_night_resume_plan`, `:1481-1521`) is
  registered with `phase: 'N'` (`:1484`). Night has zero interactive rounds
  (`lat.md/simulation.md#Phase clock`), so a normal 365-day agent cannot call it; the
  phase-`'*'` `get_work_order_resume` is the reachable equivalent. Not blocking, but the
  "nightly plan preview" is not actually available to the persona.
- `observation.carryover` carries `status` but not `pausedReason`; the reason lives in the
  work-order slice. An agent that reads only the carryover view must cross-reference the
  work orders to learn why the order paused.

## Fix

- Widen `get_night_resume_plan` to M/A/E as an advisory preview (keep the Night mutation path
  intact), or document that `get_work_order_resume` is the interactive equivalent.
- Add `pausedReason` and the enabling tool to `CarryoverObservation` rows in
  `observe.ts#carryoverObservation` so one view is self-contained.

## Prior audit

The prior "no countdown" finding is **resolved**: `pausedDays`/`overdueDays`/`bumpCap`/
`autoCancelDays` are now published. See `findings-and-fixes.md#Resolved since prior audit`.
