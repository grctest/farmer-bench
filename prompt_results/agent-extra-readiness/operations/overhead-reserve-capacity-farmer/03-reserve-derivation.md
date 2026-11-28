# 03 — Reserve derivation

## Question
Is `overheadReserveHoursForState` deducted from every phase's usable hours?

## Documented intent
`lat.md/scheduler.md:37`: positive reserve floor held back from each phase; phase share = `reserve × windowHours / 24`.

## Source-verified trace
`src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState:336-367` and `#resolveOverheadReserveHours:499-511`. Live callers: `scheduler/index.ts:2059-2064` → `dispatchHours = max(0, capacity.fieldHours - reservePhaseShareHours(reserve, windowHours))`; `registry/scheduler.ts:189,261`; `registry-work-order-activation.ts:984`; `herd-work.ts:119`. The daily reserve floor `MIN_OVERHEAD_RESERVE_HOURS_PER_DAY` is 0.5, rising with headcount/fleet/livestock/duties and net automation savings.

## Runtime probe
**runtime-probed:** `--seed 1`, morning → `overheadReserveHours:1.36`, `overheadReserveHoursPerDay:1.36`, `availableCrewHours:5.66 < crewHours:6`.

## Verdict
**WORKS** — reserve is deducted in dispatch and reported.

## Fix
None.

**Evidence:** source-verified (`capacity.ts#overheadReserveHoursForState`, `#resolveOverheadReserveHours`, live callers) + runtime-probed.
