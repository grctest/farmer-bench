# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run and no source, test, catalog, config or `lat.md/` file was modified.

Audit header: seed `--seed 1` (recorded, not probed), ruleset `realism_v1`, canonical 365-day opening (`F-001` 40 ac, two 20-ac zones), active domains `farm`/`livestock`/`machinery`/`storage`, 1,460-tick horizon.

## Source symbol anchors

Occurrence counts are identifier matches across `src/`.

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | 10 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 8 |
| `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` | yes | yes | yes | 3 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 40 |
| `src/farmbench/engine/field-zones.ts#createFieldZones` | yes | yes | yes | 5 |
| `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MIN` | yes | yes | yes | 9 |
| `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MAX` | yes | yes | yes | 10 |
| `src/farmbench/engine/field-zones.ts#ZONE_ACRES_TOLERANCE` | yes | yes | yes | 8 |
| `src/farmbench/engine/field-zones.ts#zoneAcresTotal` | yes | yes | yes | 4 |
| `src/farmbench/engine/field-zones.ts#fieldZonesYieldFactor` | yes | yes | yes | 2 |
| `src/farmbench/engine/field-zones.ts#assertFieldZones` | yes | yes | yes | 9 |
| `src/farmbench/engine/crop-zones.ts#plantZone` | yes | yes | yes | 5 |
| `src/farmbench/engine/crop-zones.ts#validateZonePlant` | yes | yes | yes | 5 |
| `src/farmbench/engine/crop-zones.ts#harvestZone` | yes | yes | yes | 3 |
| `src/farmbench/engine/crop-zones.ts#fieldRollupCropId` | yes | yes | yes | 4 |
| `src/farmbench/engine/zone-fanout.ts#parseZoneScope` | yes | yes | yes | 8 |
| `src/farmbench/engine/zone-fanout.ts#planPlantFanout` | yes | yes | yes | 3 |
| `src/farmbench/engine/zone-fanout.ts#planHarvestFanout` | yes | yes | yes | 3 |
| `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice` | yes | yes | yes | 9 |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes | 7 |
| `src/farmbench/engine/crop-zones.ts#withStandTelemetry` | yes | yes | yes | 3 |
| `src/farmbench/engine/phenology.ts#dailyQualityProduct` | yes | yes | yes | 8 |
| `src/farmbench/engine/postharvest.ts#lotQuantityKg` | yes | yes | yes | 4 |
| `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg` | yes | yes | yes | 4 |
| `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | yes | yes | yes | 19 |
| `src/farmbench/engine/storage-logistics.ts#isRootWeightUnit` | yes | yes | yes | 20 |
| `src/farmbench/engine/postharvest.ts#processHarvestLot` | yes | yes | yes | 9 |
| `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate` | yes | yes | yes | 14 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` | yes | yes | yes | 7 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` | yes | yes | yes | 3 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `src/farmbench/engine/state/nav.ts#detailedNavSync` | yes | yes | yes | 1 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` | yes | yes | yes | 1 |
| `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | yes | yes | yes | 3 |

**Zero-caller anchors in `src/` (declaration only):** `state/nav.ts#detailedNavSync` (test-only wrapper around `scoring.ts#computeDetailedNav`, FZ-13) and `crop-zones.ts#zoneStandPlanterParity` (no caller, FZ-04).

## Source files cited

All present: `src/farmbench/engine/crop-quality.ts`, `crop-zones.ts`, `field-zones.ts`, `ledger.ts`, `market-sale-paths.ts`, `observe-alerts.ts`, `observe-views.ts`, `observe.ts`, `phenology.ts`, `postharvest.ts`, `scheduler/index.ts`, `scoring.ts`, `state/invariants.ts`, `state/nav.ts`, `storage-logistics.ts`, `value-added-processing.ts`, `zone-fanout.ts`, `zone-observability.ts`, `infrastructure-assets.ts`, `flower-contract.ts`, `flower-quality.ts`, `flower-enterprise.ts`, `crop-zone-commit.ts`, `crop-completion.ts`, `labor.ts`, `registry/dispatcher.ts`, `runner/tool-validation.ts`, `registry-types.ts`, `registry-work-order-zones.ts`, `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `registry/advanced-systems.ts`, `registry/structures.ts`, `registry/storage.ts`, `registry/markets.ts`, `registry/market-channels.ts`, `registry/observability.ts`, `registry/field-work.ts`.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/spatial-realism.md` | yes |
| `lat.md/spatial-internals.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/flowers.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/state-seams.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/validity.md` | yes |

## Tool-surface checks

| Check | Result | Evidence class |
|---|---|---|
| Zone tools in `TOOL_REGISTRY` and `providerVisibleTools` | `get_management_zones` (115), `define_management_zones` (115.5), `get_zone_detail` (1.6), `get_zone_alerts` (4.5), `get_field_status` (1.5), `build_structure` (46.7) | source-verified |
| Availability predicates | no prerequisite domain on zone tools; phases `*` (except `build_structure` M/A/E) | source-verified |
| Schema parity | zone args (`zoneId`/`zones`/`zoneIds`/`zoneAcres`) present on plan/harvest work-order schemas; `zone_id → zoneId` normalized | source-verified |
| Handlers wired | `managementZonesTool`, `defineManagementZonesTool`, `getZoneDetail`, `getZoneAlerts`, `getFieldStatus` invoked from registry | source-verified |
| Scheduler/Night wiring | `runScheduler` → `applyZoneDECommit` → `plantZone`/`harvestZone`; agronomy tick → `advanceAllZones` | source-verified |
| Invariants after Night | `tick.ts` calls `assertStateInvariants`; zone flower ledger validated by `flowerCutLedgerError` | source-verified |
| Runtime probe | not executed | — |

## Summary

- Anchors checked: 43
- Missing anchors: 0
- Zero-caller anchors in `src/`: 2
- Unexported anchors: 0
- `lat.md` references unresolved: 0
- Runtime-probed claims: 0
