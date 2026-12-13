# Verification - flower-zone specialist farmer

## Method

- Source-first against current `src/farmbench` and non-test `lat.md/` plus root README/CHANGELOG.
- Every prompt-cited symbol was resolved before use: `createFieldZones`, `FIELD_ZONES_MIN/MAX`, `ZONE_ACRES_TOLERANCE`, `zoneAcresTotal`, `fieldZonesYieldFactor`, `assertFieldZones`, `plantZone`, `validateZonePlant`, `harvestZone`, `fieldRollupCropId`, `parseZoneScope`, `planPlantFanout`, `planHarvestFanout`, `mixedFieldNotice`, `withStandTelemetry`, `lotQuantityKg`, `rawLotQuantityKg`, `consumeInventoryQuantity`, `isRootWeightUnit`, `processHarvestLot`, `gradedLotSaleGate`, `settledLotPriceCents`, `buildZoneAlerts`, `zoneStandPlanterParity`, `harvestGradeForCrop`, `bindRunnableCropWorkOrder` - all present.
- Fixed context: seed 1, `standard` ruleset, default opening scenario, 365-day horizon.
- No dispatcher probe, no test suite, no check chain, no live provider. Runtime behavior is **not re-probed**.

## Evidence classes

source-verified (current code); committed-artifact (none used); runtime-probed (none); historical (prompt leads).

## Sources read

- `lat.md/spatial-realism.md`, `lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/scheduler.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/finance.md`, `lat.md/marketing-channels.md`, root `README.md`.
- Source: `field-zones.ts`, `crop-zones.ts`, `crop-zone-commit.ts`, `zone-fanout.ts`, `zone-observability.ts`, `flower-contract.ts`, `postharvest.ts`, `value-added-processing.ts`, `storage-logistics.ts`, `crop-haul.ts`.

## Limits and notes

- Zones are enabled by default in current source (`src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS`), so the zoned path is reachable; the prompt's "realism_v1-gated under standard" note is stale.
- ZO-05 is confirmed resolved; ZO-04 reproduces (`zoneStandPlanterParity` has no caller).
- Prompt-named map docs (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`) are absent from the current tree; recorded as an index gap.
- No EIO environment failures occurred.
