# 03 — Reserve derivation

## Question
Is `overheadReserveHoursForState` deducted from every phase's usable hours?

## Documented intent
Docs: a positive reserve floor is held back from each phase; phase share = reserve × windowHours / 24.

## Source-verified trace
`capacity.ts#overheadReserveHoursForState`:336-367 → `resolveOverheadReserveHours`:499-511. Live callers: `scheduler/index.ts`:2059 → `dispatchHours = capacity.fieldHours - reservePhaseShareHours(reserve, windowHours)` (2060-2064); `registry/scheduler.ts`:189; `registry-work-order-activation.ts`:984; `herd-work.ts`:119.

## Runtime probe
Runtime-probed (`--seed 1`): tool reported `overheadReserveHours=1.36`, `overheadReserveHoursPerDay=1.36`, and `availableCrewHours` below `crewHours`.

## Verdict
**WORKS** — reserve is deducted in dispatch and in the tool readout.

## Finding and fix
No defect.

**Fix:**
