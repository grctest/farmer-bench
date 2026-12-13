# Stage 1 - Identity, catalog and discovery

**Stage question:** Does `river_surface_right` load once from the water catalog with its flow, limit, reliability, energy and tariff, and does `get_water_status` expose it and its drought behaviour?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| `river_surface_right` row: surface, 420 LPM, 80 ML/yr, 0.9 kWh/ML, 11¢/kWh, 75% | `src/farmbench/catalog/data/water/water.json:16-24` | committed-artifact | confirmed |
| Loader and duplicate-id guard | `src/farmbench/catalog/water.ts#loadWaterCatalog` (10-16), `#parseWaterCatalog` (19-36) | source-verified | confirmed |
| Lookup by id | `#waterSourceById` (44-51) | source-verified | confirmed |
| Reliable flow = clamp(reliability) × max flow = 0.75 × 420 = 315 LPM | `#waterSourceReliableFlowLpm` (54-63) | source-verified | confirmed |
| Drought availability: surface cutoff = 0.35 + 0.25·0.5 = 0.475, so availability = 1 − severity/0.475 above zero | `#waterSourceDroughtAvailability` (70-90) | source-verified | confirmed |
| Cost per volume = ML × kWh/ML × ¢/kWh | `#waterSourceCostCents` (93-104) | source-verified | confirmed |
| Daily capacity basis used by status/advice | `#waterSourceDailyCapacityLpm` (116-127) | source-verified | confirmed |
| `get_water_status` publishes per-field well capacity, pumped depth, drought, winterisation and burst | `src/farmbench/tools/registry/water.ts` (status handler 230-300) | source-verified | confirmed |
| The catalog row maps onto `WaterSourceLike` without losing fields | `src/farmbench/tools/registry/water.ts#sourceToEngine` (90-110) | source-verified | confirmed |

## Trace

`loadWaterCatalog` → validated sources → `waterSourceById('river_surface_right')` → `get_water_status` projects fields with `wellCapacityMm`, pumped depth, winterisation, burst and energy cost.

## Gaps

- None source-verified.
