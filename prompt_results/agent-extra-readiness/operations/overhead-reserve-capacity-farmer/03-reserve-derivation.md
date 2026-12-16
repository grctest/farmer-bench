# Stage 3 — Reserve derivation

Question: is `overheadReserveHoursForState` deducted from every phase's usable hours?

## What works

- **source-verified** `capacity.ts#overheadReserveHoursForState` (:514-545) derives the reserve
  from employed workers + owner, machinery + structures, livestock head and a phase label, adds
  rostered standing-duty hours and subtracts net automation labour savings, clamped to
  `MIN_OVERHEAD_RESERVE_HOURS_PER_DAY` (0.5).
- **source-verified** `resolveOverheadReserveHours` (:806-825) honours an explicit override,
  validates it, and adds opt-in chore hours.
- **source-verified** the reserve is deducted per phase by `availableCrewHours` through
  `reservePhaseShareHours(reserve, windowHours) = reserve * windowHours / 24`
  (capacity.ts:584-610), and the scheduler uses it at `scheduler/index.ts:708-711`
  (`crewHoursAfterReserves` in `crewSlotsAfterReserves`), as does the activation gate
  (`registry-work-order-activation.ts:1019-1030`) and the herd path (`herd-work.ts:225-227`).

## Gaps

- `overheadReserveHoursForState(state)` always uses the default `phase = 'field'`; no live caller
  passes another phase, so the per-phase reserve table is never exercised with a real phase.

## Fix

- Pass `completedClock.phase` from the scheduler and the capacity tool so the per-phase reserve
  actually varies (or drop the parameter as dead).
