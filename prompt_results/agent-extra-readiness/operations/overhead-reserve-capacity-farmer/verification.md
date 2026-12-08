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

## Enhancement pass

Re-verified against current source (runtime **not re-probed**):

- F11-1: `capacity.ts:488-519` (`phase = 'field'`), `:680-699` and `registry/scheduler.ts:284` still never pass a season phase; `upkeep.ts:63-70,84-103` still applies 1.5x only for planting/harvest/calving; `lat.md/machinery-labor.md:65` still promises it.
- F11-2: `schedulableCrewSlots` has no caller outside `public/engine.ts:797`, `public/engine-operations.ts:142` and `api-manifest.json:944`.
- F11-3: `get_action_capacity` (`registry/scheduler.ts:263-296`) still reports no bound/schedulable trucks; dispatch gates at `index.ts:1166` and `:1608` via `boundTruckSlots` (`:518-555`).
- F11-4 (corrected): `capacityResourcesForState` overwrites `trucks` at `capacity.ts:381` for stateless callers too; the original "stateless caller still receives 1 truck" regression scenario was wrong.
- NEW-01: the capacity payload has no `boundOperators`, although dispatch's `availableSlots` subtracts them (`index.ts:767-773`).

Could not be verified: an actual 365-day run or overload probe showing the reserve constraining settled dispatch; no dispatcher probe was authorized.

Queries used: `schedulableCrewSlots`; `overheadReserveHoursForState\(`; `base\.trucks|resources\.trucks|truckSlots`; `DEFAULT_CAPACITY_RESOURCES`; `PEAK_PHASE_MULTIPLIER|PEAK_UPKEEP_PHASES|overheadReserveHours` over `engine/upkeep.ts`; direct reads of `capacity.ts`, `scheduler/index.ts` and `registry/scheduler.ts`.

Evidence-class summary: 4 original findings and 1 new finding are source-verified; none are runtime-probed or committed-artifact.
