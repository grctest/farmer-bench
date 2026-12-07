# Stage 7, 9, 10: spatial zones/per-zone truth, work-order slicing, observation

Entity: one field's zones. seed 42, `realism_v1`, cell 5 m, 365 days.
Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Executed | `fieldZonesYieldFactor` acres-weighted, 1-zone@100 == 1 | `src/farmbench/engine/field-zones.ts:174-189` | source-verified |
| Executed | `zoneCropValues` sums per-zone stands (no double count with field stand), returns null when no zone stands | `src/farmbench/engine/realism/zone-nav.ts:26-75` | source-verified |
| Executed | `zoneWorkOrderSlice` reads `zoneId`/`zoneProgress`/`coverage.doneAcres` | `src/farmbench/engine/realism/zone-observation.ts:20-34` | source-verified |
| Executed | `zoneSpray` read by label checks | `src/farmbench/tools/work-order-label-checks.ts:433`; `engine/state/field-state.ts` | source-verified |
| Executed | `checkZoneSprayBlocks` refuses blocked zone in work-order dispatch | `src/farmbench/tools/registry-work-orders.ts:2041`; `work-order-label-checks.ts:363` | source-verified |
| Effective | `BLOCKING_LABEL_REASONS` = PHI/REI/PLANT_BACK/BUFFER | `src/farmbench/engine/application-constraints.ts:129-168` | source-verified |
| Executed | `harvestZone` persists per-zone history | `src/farmbench/engine/crop-zones.ts:991`; caller `crop-zone-commit.ts:488` | source-verified |
| Observable | `zoneBriefingAlerts` maps zone alerts to observations | `zone-observation.ts:37-55`; `src/farmbench/engine/zone-observability.ts:544` (`buildZoneAlerts`) | source-verified |
| Observable | `get_zone_detail`, `get_zone_alerts` tools | `src/farmbench/tools/registry/observability.ts:1186,1485` | source-verified |
| Dark | `zoneStandPlanterParity` no live caller | `src/farmbench/engine/crop-zones.ts:575` | source-verified |

## Trace

- Work order: a plant/spray/harvest order carries `zoneId` and `zoneProgress`;
  spray dispatch calls `checkZoneSprayBlocks` which only blocks on
  `BLOCKING_LABEL_REASONS`, leaving rate/wind/pollinator cuts advisory. A zonal
  order keeps its `zoneId` (not silently widened to the field) because the
  slice reads the order's own fields.
- Harvest: `harvestZone` returns `{zones, lot, zoneHistoryContributions}`;
  `crop-zone-commit` writes them back.
- Observation: `buildZoneAlerts` → `zoneBriefingAlerts` with cause chains,
  severity mapping (critical→high), and `enablingTool`.

## Stage verdicts

- **7 Zones/per-zone truth: functional (source).** Yield factor and NAV are live
  and `standard`-neutral.
- **9 Work-order slicing: functional (source).** Blocking vs advisory reasons are
  correctly separated.
- **10 Observation/alerts: functional (source).**
