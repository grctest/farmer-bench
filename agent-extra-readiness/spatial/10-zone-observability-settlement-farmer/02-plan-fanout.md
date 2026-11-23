# Stage 2 — Plan fanout

## Question

Do `planPlantFanout` and `planHarvestFanout` enumerate every zone with no skips or duplicates?

## Intended contract (docs)

`lat.md/engine-support.md#Zones and spatial readers` (line 53) says the two planners "split a mixed field into per-zone outcomes" with `mixedFieldNotice` for skipped zones. `lat.md/scheduler.md#Coverage and zones` (lines 13–17) says coverage masks track which zones are done, enabling partial completion.

## What works

- `planPlantFanout(zones, ['Z-01','Z-02','Z-03'], …)` returns exactly three lines, one per zone, all `ok:true` (probe2-main `stage2_plantPlan`). No omission, no duplicate.
- An unknown zone is an explicit **line**, not a silent omission: adding `Z-99` yields a fourth line `{zoneId:'Z-99', ok:false, code:'ZONE_NOT_FOUND'}` (`stage2_plantPlanWithMissingZone`).
- `planHarvestFanout` before planting returns one `ZONE_NOT_MATURE` line per zone (`stage2_harvestPlanBeforePlant`); after forcing maturity all three are `ok:true` (`stage6_harvestPlanWhenMature`). So harvest enumeration is also complete.
- `parseZoneScope` (`zone-fanout.ts:35-90`) dedups explicit arrays via `[...new Set(ids)]` and maps absent/`scope:'all'` to all zone ids, so the target list itself cannot contain duplicates from an explicit request.

## What is broken or missing for an AI agent

- **The agent cannot request whole-field fan-out with `scope:'all'` through `plant_field`.** `parseZoneScope` accepts `scope:'all'`, but the dispatcher's closed argument schema rejects it: `invokeTool('plant_field', {field_id, crop, seed_units, scope:'all'})` → `VALIDATION_ERROR` "must NOT have additional properties" (probe4dbg2). The working multi-zone form is `zones:['Z-01',…]`, which sets `scope.mode === 'zoned'` and therefore suppresses the mixed-field notice (see stage 3). An agent following the helper contract cannot express the whole-field verb that produces the notice.
- The per-zone plan detail is only returned as `zoneResults` in the immediate tool result (`registry-work-order-planting.ts:1151`, `registry-work-order-harvest.ts:381`); it is not persisted as a state record an agent can re-read.

## Fix

1. Add `scope` to `TOOL_ARG_KEYS_BY_NAME['plant_field']` / `['harvest_field']` (and the hand-written schema in `field-work.ts` / `registry-work-order-harvest.ts`) so `parseZoneScope`'s documented `scope:'all'` is dispatchable.
2. Persist the zone plan as a bounded work-order field (e.g. `zonePlan: ZoneOutcomeLine[]`) so `get_zone_detail` can show whether a zone was planned, skipped, or booked.

## Evidence citations

`src/farmbench/engine/zone-fanout.ts#planPlantFanout:141-187`, `#planHarvestFanout:190-245`, `#parseZoneScope:35-90`; live callers `src/farmbench/tools/registry-work-order-planting.ts:988`, `src/farmbench/tools/registry-work-order-harvest.ts:306`; `--seed 1` probe fields `stage2_plantPlan`, `stage2_harvestPlanBeforePlant`, `stage2_plantPlanWithMissingZone`, `stage6_harvestPlanWhenMature`, probe4dbg2 arg-shape results.
