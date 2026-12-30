# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe was run (no operator authorisation); evidence class for
all checks below is `source-verified`. Prior report contents were replaced; the
`prior/` and `probes/` folders were not present and were not touched.

## Source symbol anchors

Occurrences are identifier counts in `src/farmbench` excluding JSON data.

| Anchor | File present | Symbol present | Occurrences | Caller status |
|---|---|---|---|---|
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | 64 | live |
| `src/farmbench/catalog/crops.ts#loadCropCatalog` | yes | yes | — | live |
| `src/farmbench/engine/state/land-state.ts#LandParcelState` | yes | yes | — | live |
| `src/farmbench/engine/state/field-state.ts#FieldState` | yes | yes | — | live |
| `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MIN` | yes | yes | 9 | live |
| `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MAX` | yes | yes | — | live |
| `src/farmbench/engine/field-zones.ts#assertFieldZones` | yes | yes | — | live |
| `src/farmbench/engine/field-zones.ts#createFieldZones` | yes | yes | 5 | live |
| `src/farmbench/engine/field-zones.ts#fieldZonesYieldFactor` | yes | yes | 2 | read-only (`describeFieldZones`) |
| `src/farmbench/engine/field-zones.ts#rollupZoneScalars` | yes | yes | 2 | live |
| `src/farmbench/engine/field-zones.ts#describeFieldZones` | yes | yes | 4 | live |
| `src/farmbench/engine/field-zones.ts#appendZonedHistory` | yes | yes | 1 | **zero callers (FFZ-08)** |
| `src/farmbench/engine/field-zones.ts#mergeZonedHistoryToField` | yes | yes | 1 | **zero callers (FFZ-08)** |
| `src/farmbench/engine/crop-zones.ts#buildStripField` | yes | yes | 3 | live |
| `src/farmbench/engine/crop-zones.ts#plantZone` | yes | yes | 10 | live |
| `src/farmbench/engine/crop-zones.ts#validateZonePlant` | yes | yes | 5 | live |
| `src/farmbench/engine/crop-zones.ts#advanceZoneTick` | yes | yes | 3 | live |
| `src/farmbench/engine/crop-zones.ts#advanceAllZones` | yes | yes | 3 | live |
| `src/farmbench/engine/crop-zones.ts#isZoneMature` | yes | yes | 2 | live |
| `src/farmbench/engine/crop-zones.ts#remainingSeasonGdd` | yes | yes | 28 | live |
| `src/farmbench/engine/crop-zones.ts#ZONE_GDD_TARGETS` | yes | yes | 5 | live |
| `src/farmbench/engine/crop-zones.ts#ZONE_GDD_BASE_C` | yes | yes | 2 | live |
| `src/farmbench/engine/crop-zones.ts#harvestZone` | yes | yes | 3 | live |
| `src/farmbench/engine/crop-zones.ts#ZoneCommodityLot` | yes | yes | 3 | live |
| `src/farmbench/engine/crop-zones.ts#ZONE_CATALOG_MAX_YIELD_BU_AC` | yes | yes | 1 | **declaration only** |
| `src/farmbench/engine/crop-zones.ts#ZONE_SAFE_MOISTURE_PCT` | yes | yes | 5 | live (non-flower branch) |
| `src/farmbench/engine/crop-zones.ts#appendZoneHistory` | yes | yes | 2 | live |
| `src/farmbench/engine/crop-zones.ts#rotationPenaltyForZone` | yes | yes | 1 | **zero callers (FFZ-08)** |
| `src/farmbench/engine/crop-zones.ts#fieldRollupCropId` | yes | yes | 4 | live |
| `src/farmbench/engine/crop-zones.ts#isHeterogeneousField` | yes | yes | 9 | live |
| `src/farmbench/engine/crop-zones.ts#withStandTelemetry` | yes | yes | 3 | live (field stand) |
| `src/farmbench/engine/crop-zones.ts#microclimateForField` | yes | yes | 1 | **zero callers (FFZ-08)** |
| `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` | yes | yes | 8 | live |
| `src/farmbench/engine/crop-zones.ts#HAIL_EVENT_INTENSITY` | yes | yes | 3 | live |
| `src/farmbench/engine/crop-zones.ts#dynamicWaterFilledPoreSpace` | yes | yes | 7 | live |
| `src/farmbench/engine/crop-zones.ts#legumeNCreditForCrop` | yes | yes | 5 | live |
| `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` | yes | yes | 1 | **zero callers (FFZ-08)** |
| `src/farmbench/engine/zone-fanout.ts#parseZoneScope` | yes | yes | 8 | live |
| `src/farmbench/engine/zone-fanout.ts#planPlantFanout` | yes | yes | 3 | live |
| `src/farmbench/engine/zone-fanout.ts#planHarvestFanout` | yes | yes | 3 | live |
| `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` | yes | yes | 4 | live |
| `src/farmbench/engine/crop-zone-commit.ts#isZoneDEOp` | yes | yes | 4 | live |
| `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` | yes | yes | 15 | live |
| `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` | yes | yes | 5 | live |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 23 | live |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | 8 | live |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | 516 | live |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | 44 | live |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | 28 | live |
| `src/farmbench/engine/phenology.ts#solarGddModifier` | yes | yes | 2 | live (internal) |
| `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` | yes | yes | 13 | live (incl. zoned cut) |

## Cited source files (all present)

`src/farmbench/catalog/schemas.ts`, `catalog/crops.ts`,
`engine/field-zones.ts`, `engine/crop-zones.ts`, `engine/zone-fanout.ts`,
`engine/crop-zone-commit.ts`, `engine/flower-contract.ts`,
`engine/flower-quality.ts`, `engine/flower-enterprise.ts`,
`engine/infrastructure-assets.ts`, `engine/observe.ts`,
`engine/zone-observability.ts`, `engine/phenology.ts`, `engine/agronomy.ts`,
`engine/weather.ts`, `engine/scheduler/work-orders.ts`,
`engine/scheduler/index.ts`, `engine/scheduler/machine-capability.ts`,
`engine/state/field-state.ts`, `engine/state/land-state.ts`,
`engine/state/invariants.ts`, `engine/state/invariants-advanced-systems.ts`,
`engine/tick.ts`, `engine/ledger.ts`, `engine/scoring.ts`,
`engine/realism/zone-nav.ts`, `engine/workforce.ts`,
`engine/task-assignments.ts`, `tools/registry/field-work.ts`,
`tools/registry/observability.ts`, `tools/registry/advanced-systems.ts`,
`tools/registry/market-channels.ts`, `tools/registry/storage.ts`,
`tools/registry-work-order-harvest.ts`, `tools/registry-work-order-planting.ts`,
`catalog/data/crops/cut_flowers.json`, `catalog/data/crops/sunflower_flowers.json`.

## lat.md docs read (non-test, non-cache)

`lat.md/flowers.md`, `land-water.md`, `spatial-realism.md`,
`precision-agronomy.md`, `spatial-internals.md`, `crops.md`,
`crop-operations.md`, `weather.md`, `scheduler.md`, `machinery-labor.md`,
`state-model.md`, `invariants.md`, `scoring.md`, `tool-catalog.md`,
`tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus root `README.md` and
`CHANGELOG.md`.

## Summary

- Anchors verified: 54; missing: 0.
- Zero-caller anchors: 5 (`microclimateForField`, `zoneStandPlanterParity`,
  `rotationPenaltyForZone`, `appendZonedHistory`, `mergeZonedHistoryToField`).
- Declaration-only constant: `ZONE_CATALOG_MAX_YIELD_BU_AC`.
- lat.md references unresolved: 0.
- Runtime probe: none (not authorised). Economic result: not re-probed.
