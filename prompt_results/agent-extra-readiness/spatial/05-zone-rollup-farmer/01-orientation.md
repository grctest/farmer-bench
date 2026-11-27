# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see per-zone soil/crop state, zone acreage, field quality and the NAV breakdown?

## What works [source-verified]

- `get_zone_detail` (`src/farmbench/tools/registry/observability.ts:1074-1189`) publishes `fieldId`, `zoneId`, `acres`, crop id/stage, `yieldPotentialPct`, pest/disease, last scouted, progress, prescriptions and the zone grid shape.
- `get_nav_breakdown` (`observability.ts:1251`) exposes the dual-basis NAV components, including the growing-crop bucket that `scoring.ts#cropAssetValues` feeds (`lat.md/scoring.md#NAV and outcomes`).
- `get_fields` (`tools/registry/observe.ts`) publishes whole-field soil/crop state; `get_grid_status` (`tools/registry/grid.ts:78-146`) publishes `cellM`, checksum and moisture means.

## What is broken or missing [source-verified]

- No tool reads `state.gridQuality`: grep for `gridQuality|qDayByZone|nutrientQByZone` under `src/farmbench/tools/` returned zero matches. The agent sees zone acreage and NAV but not the `qDayByZone` factor that helped price that NAV.
- `get_zone_detail`'s `cells` rows are synthetic index stubs (`observability.ts:1144-1147`), not per-cell quality values.
- `buildObservation` carries no zone-quality view.

## Fix

Add `qDay`, `qDayByZone`, `nutrientQByZone`, `lastNightClosed` from `state.gridQuality.fields[fieldId]` to `get_zone_detail` and `get_grid_status`, and project a `zoneQuality` map into `buildObservation`. Document these fields in `lat.md/tool-catalog.md#Observation and memory`.
