# Stage 2 — Pause creation

Question: does a breakdown or operator gap create a paused order with a running clock?

## What works (source-verified)

- `src/farmbench/engine/scheduler/work-orders.ts#pauseWorkOrder` (`:811-834`) is the single
  pause writer: it sets one of `paused_weather`/`paused_operator`/`paused_zone_blocked`, stores
  `pausedReason`, and stamps **both** `pausedDay` and `pausedYearIndex` (`:831-832`). Weather
  and zone pauses release the operator but keep the machine; operator pauses keep both.
- Breakdown path (the persona's main trigger): `src/farmbench/engine/machinery-system.ts#
  createMachinerySystem` (`:531-602`) pauses `active`/`reserved` orders on frozen ground,
  grounded machines, `machine breakdown` (`:563-569`), fire and dry tank, each passing
  `clock.day`/`clock.yearIndex`.
- Agent path: `src/farmbench/tools/registry/scheduler.ts#pause_work_order` (`:457-498`) calls
  `pauseWorkOrder` with the current clock, so a manual operator gap also starts the clock.
- Weather/zone pauses in the scheduler use the same writer (`engine/scheduler/index.ts:644`,
  `:870`, `:921`, `:948`, `:980`, `:1029`, `:1056`), so partial coverage is preserved while the
  TTL ages.
- `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` (`:366-385`) ages the pause on
  absolute run days when `pausedYearIndex` is present, so a pause crossing the crop-year
  boundary cannot reset to zero.
- `carryOverOwnerPause` (`:451-465`) deliberately keeps the original pause stamp while the
  owner is unavailable; a recovered owner only clears the reason, so the TTL keeps ageing.

## What is broken or thin

- Nothing blocks pause creation for this lens. Note `queuePreemptedHolder`
  (`scheduler/index.ts#queuePreemptedHolder`, `:1604-1618`) moves a displaced order to
  `queued` and clears the pause stamps, so preemption restarts the clock rather than treating
  the wait as a paused period. That is documented queue behavior, not a TTL defect.
- `pausedKindForReason` and `isPausedKind` (`carry-over.ts#pausedKindForReason` `:306-315`,
  `#isPausedKind` `:295-300`) are published exports that map a reason string to the pause
  kind, but grep over `src/farmbench/**` finds **no live caller** and no public-barrel export;
  every pause writer passes the kind literally. Dead classification code.

## Fix

- Either call `pausedKindForReason` from `pause_work_order` and the machinery recovery paths
  so reason-derived kinds have one authority, or delete both exports. They are not named in
  `lat.md`, so deletion is the smaller change.

## Evidence

All source-verified; live-caller chain for pause creation:
`machinery-system.ts#createMachinerySystem (:563)` → `work-orders.ts#pauseWorkOrder (:811)` →
`carry-over.ts#pausedDays (:366)` → `scheduler/index.ts#createSchedulerSystem (:2357)`.
