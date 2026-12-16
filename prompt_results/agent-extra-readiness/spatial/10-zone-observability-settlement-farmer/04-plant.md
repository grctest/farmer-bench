# Stage 4 — Plant

Question: driving `plantZone` per planned zone, is every intended zone planted exactly once?

## What works

- **source-verified** `crop-zones.ts#plantZone` (:466) validates through `validateZonePlant`, then returns a new zones array with the target zone's stand (maturity, yield potential, valuation terms, population) - a single-zone mutation.
- **source-verified** the fanout dedupes ids, so a caller looping over `planPlantFanout(...).filter(ok)` plants each zone once.
- **source-verified** zoned planting is settled through `engine/crop-zone-commit.ts` at D/E completion, and the zone commit bit prevents a second application (`lat.md/spatial-realism.md#Field zones`).

## Gaps

- An invalid plant throws `TypeError('<CODE>: <detail>')` (`crop-zones.ts:471-473`) rather than returning the code; at the tool boundary `classifyToolError` maps it to `HARNESS_ERROR`, even though the same codes are returned as data by the planner (`planPlantFanout`).
- The tool-level plant path books seed for the whole fanout once; per-zone booked ids are in the memo but the seed settlement is not per zone (see the capacity-binding audit).

## Fix

- Throw `FarmBenchError`/`ToolInputError` with the zone code so the dispatcher returns a domain error, matching the planner.
