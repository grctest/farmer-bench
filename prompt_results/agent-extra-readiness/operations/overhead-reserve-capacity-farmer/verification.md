# Verification - overhead-reserve capacity farmer

## Fixed setup

- Seed: 42; current ruleset; opening scenario "standard diversified farm"; horizon 365 days.
- Runtime: **not re-probed**.

## What was verified (source-verified)

- `get_action_capacity` derives the reserve with `resolveOverheadReserveHours` and slots with `crewSlotsAfterReserves` (`tools/registry/scheduler.ts`, 213-220).
- Dispatch uses the same reserve/slot chain (`engine/scheduler/index.ts`, 758-773) and queues at zero slots (776-778).
- `overheadReserveHoursForState` defaults to `phase = 'field'` and no live caller passes a season phase (`capacity.ts`, 488, 672, 698; `scheduler.ts`, 284).
- `PEAK_PHASE_MULTIPLIER` applies only to planting/harvest/calving (`engine/upkeep.ts`, 63-103).
- `schedulableCrewSlots` has no engine caller (`capacity.ts`, 635-648; `public/engine.ts`, 797).
- `capacityResourcesForState` always overwrites `trucks` from the serviceable fleet (`capacity.ts`, 381).

## What was NOT verified

- No 365-day run or overload probe was executed.
- No runtime comparison of reported vs bound capacity was made.

## Search queries used

- `schedulableCrewSlots|resolveOverheadReserveHours|crewSlotsAfterReserves|availableCrewHours|overheadReserveHoursForState|capacityTruthView` over `src/farmbench`.
- `PEAK_PHASE_MULTIPLIER|overheadReserveHours` over `src/farmbench/engine` (upkeep.ts).
- `capacityResources =|harnessErrors` over `src/farmbench`.

## Evidence summary

| Claim | Class | Source |
|---|---|---|
| Reserve deducted in dispatch | source-verified | scheduler/index.ts 758-766 |
| Reserve reported by tool | source-verified | registry/scheduler.ts 213-220 |
| Peak multiplier never fed | source-verified | capacity.ts 488, 698 |
| Legacy helper no caller | source-verified | capacity.ts 635 |
| Base trucks overwritten | source-verified | capacity.ts 381 |
