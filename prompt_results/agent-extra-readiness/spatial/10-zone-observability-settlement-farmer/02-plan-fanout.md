# Stage 2 — Plan fanout

Question: do `planPlantFanout` and `planHarvestFanout` enumerate every zone with no skips or duplicates?

## What works

- **source-verified** both iterate `[...new Set(targetIds)]` (`zone-fanout.ts:216,295`), so a duplicate target id is planned once.
- **source-verified** each target yields exactly one `ZoneOutcomeLine`: `ok: true`, or `ok: false` with a code (`ZONE_NOT_FOUND`, `ZONE_NOT_MATURE`, `ZONE_FAILED`, oversized-order gate, harvest-readiness codes) - no zone is dropped.
- **source-verified** live callers: `registry-work-order-planting.ts:1880` and
  `registry-work-order-harvest.ts:700` (plus terminate at `registry-work-orders.ts:336` for the notice).

## Gaps

- The plans cover only `targetIds`; completeness against the field's actual `zones` is the caller's responsibility. A whole-field scope that computed an incomplete id list would silently omit zones, with no cross-check `targetIds ⊇ zones`.
- The oversized-order gate returns a line for each target, but with the same code and detail, so per-zone detail is lost.

## Fix

- Add a `assertFanoutCoversZones(zones, targetIds)` (or include `unplannedZoneIds` in the result) and per-zone gate detail.
