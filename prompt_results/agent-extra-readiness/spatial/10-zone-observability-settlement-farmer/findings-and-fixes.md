# Findings and fixes — zone observability and settlement

Verdict **READY-WITH-GAPS**: exactly-once zone settlement holds and skips are reported, but the
refusal channel is inconsistent and the skip notice is not persisted.

## F1 [Medium] Zone refusals throw `TypeError` (harness fault)

- **Where:** `src/farmbench/engine/crop-zones.ts#plantZone` (:471-473), `#harvestZone` (:1212,1225-1237,1240-1242); classified by `src/farmbench/tools/tool-codes.ts#classifyToolError` (tool-codes.ts:912-928) at `src/farmbench/runner/dispatcher.ts:1558`.
- **Why:** the same conditions are returned as data codes by `planPlantFanout`/`planHarvestFanout`, so an agent's invalid zone action is blamed on the harness.
- **Fix:** throw `FarmBenchError`/`ToolInputError` with the zone code.
- **Evidence:** source-verified.

## F2 [Medium] Mixed-field skip notice is not persisted

- **Where:** `zone-fanout.ts#mixedFieldNotice` (:148-162) is attached only to the tool result (`registry-work-order-planting.ts:2179-2185`, `registry-work-order-harvest.ts:940-946`).
- **Why:** the skipped-zone information vanishes from later observations, so a mixed-field skip is only visible in the moment.
- **Fix:** append it to `state.notices` with a stable id.
- **Evidence:** source-verified.

## F3 [Low] Fanout completeness is the caller's responsibility

- **Where:** `zone-fanout.ts#planPlantFanout`/`#planHarvestFanout` (:192-300) iterate only `targetIds`.
- **Why:** an incomplete caller id list silently omits zones.
- **Fix:** cross-check against the field's zones and report unplanned ids.
- **Evidence:** source-verified.

## F4 [Low] Zones advance on field-level weather

- **Where:** `crop-zones.ts#advanceAllZones` (:824-844) passes one `soilTempC`/`tMinC`/`tMaxC` for all zones.
- **Why:** zone soil and cell weather exist but do not drive per-zone development.
- **Fix:** pass per-zone weather derived from zone soil/cell inputs.
- **Evidence:** source-verified.

## F5 [Low] Zone detail cell listing mislabels cells

- **Where:** `tools/registry/observability.ts:1310-1324`.
- **Fix:** derive the zone's real cells.
- **Evidence:** source-verified.

## F6 [Low] No end-to-end multi-zone settlement test

- **Where:** no committed test plants, advances, harvests and settles a multi-zone field end to end.
- **Fix:** add the fixed-seed probe.
- **Evidence:** committed-artifact (test inventory).

## Verified working

- **source-verified** the fanout planners dedupe targets and return one outcome line per zone with explicit skip codes (`zone-fanout.ts:192-330`).
- **source-verified** `advanceAllZones` advances each zone exactly once per agronomy tick (`crop-zones.ts:824-844`; `agronomy.ts:2124`).
- **source-verified** zone completion is idempotent via `committedZones` and `commitZone` (:64-67; work-orders.ts:1374-1388).
- **source-verified** each harvested zone mints a uniquely identified lot (`crop-zones.ts:1202+`).
