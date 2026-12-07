# Stage 6 - Interaction with the enterprise it serves

Verdict: **partially functional**. A condition-derived drainage derate exists,
but its reach is narrow and one persisted factor has no consumer.

## Evidence matrix

| Element | Surface / symbol | Evidence | Result |
| --- | --- | --- | --- |
| Condition-derived service | `infrastructureServiceFactor` (0 at <=20%, linear to 1) - infrastructure-service.ts:124-152 | source-verified | pass |
| Kind floor | `INFRASTRUCTURE_SERVICE_DERATES.field_entrance = 0.8` - infrastructure-service.ts:161-177 | source-verified | pass |
| Drainage combine | `drainageAssetServiceFactor` multiplies all four drainage kinds - infrastructure-service.ts:212-225 | source-verified | pass |
| Persisted to field | `applyInfrastructureServiceDerates` writes `field.drainage.assetServiceFactor` - infrastructure-service.ts:259-288 | source-verified | pass |
| Drainage consumer | `effectiveDrainageCoefficientMmPerDay` multiplies `assetServiceFactor` - tile-drainage.ts:185-202 | source-verified | pass |
| Consumer requires tile | returns 0 when `!tileInstalled || tile===null` - tile-drainage.ts:189 | source-verified | **narrow** |
| General factor | `field.infrastructureServiceFactor` written - infrastructure-service.ts:274-279 | source-verified | **no reader** |
| structureProvidesService | only barn/shed (condition threshold) - infrastructure-assets.ts:1150-1154 | source-verified | n/a for field entrance |
| failedStorageSpoilageFactor | only grain_bin/silo/flower_cooler - infrastructure-assets.ts:1172-1200 | source-verified | n/a for field entrance |

## Trace

A field entrance's condition feeds `infrastructureKindFactor('field_entrance')`, which multiplies
into `drainageAssetServiceFactor`, persisted onto each field's drainage seam and
consumed by the tile-drainage coefficient. There is therefore a genuine
condition -> persisted service -> production path, but it only matters once tile
drainage is installed; the standard opening scenario has no tile drainage, so a
failed field entrance there changes production only through field-work blocking. A
separate general `field.infrastructureServiceFactor` is written for every
matching kind but is never read.

## Notes

- In the fixed setup, the drainage interaction is inert until `install_tile`.
- The general field derate is dead state. See F-FIELD-ENTRANCE-3.
