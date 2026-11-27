# Stage 7 — Inspection, failure, repair and weather


**Verdict: Not functional (source-verified).** The infrastructure lifecycle helpers are live for other kinds but cannot reach a cooler.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `inspectInfrastructureAsset` / `advanceInfrastructureNight` / `repairInfrastructureAsset` live | source-verified | infrastructure-assets.ts:410-461,1394-1496,498-555; automation.ts:382-385 |
| `applyStructureWeatherDamage` / `protectAssetsFromFlood` live | source-verified | infrastructure-assets.ts:751-866,1070-1135; events.ts:611 |
| No cooler asset to inspect/damage/repair | source-verified | stage 1 evidence |

## Trace

Because no `flower_cooler` kind or structure exists, there is no asset for the inspection clock, Night failure, `clearLinkedStorageFailure`, `INFRASTRUCTURE_SERVICE_DERATES`, `failedInfrastructureKinds` or weather damage to act on. Stored bunches cannot be spoiled faster by a failed cooling asset (`failedStorageSpoilageFactor` is limited to `grain_bin`/`silo`, infrastructure-assets.ts:700-719). **F-C5**.
