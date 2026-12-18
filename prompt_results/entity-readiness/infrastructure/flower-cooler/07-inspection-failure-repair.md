# Stage 7: Inspection, failure, repair and weather

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_infrastructure_asset`, `repair_structure`, `get_infrastructure_status`, `protect_assets` |
| Reachable | PASS | phase `M/A/E`; unknown id / no-need / insufficient cash guards |
| Executed | PASS | `inspectInfrastructureAsset`, `advanceInfrastructureNight`, `repairInfrastructureAsset`, `applyStructureWeatherDamage` have live callers |
| Effective | PARTIAL | failure blocks new holding and sale, but cold-store flood multipliers never reach the cooler |
| Observable and recoverable | PARTIAL | failed/due notices carry codes and repair hints; asset repair alone does not restore a damaged structure |
| Settled and durable | PASS | repair posts once, clears failure only at full condition, invariant hub validates |
| Repeatable and economical | NOT VERIFIED | no seeded failure/repair cycle executed |

## Trace

- **Inspection:** `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` (line ~909) rolls a condition/overdue-weighted failure on the `machinery` stream; a newly failed asset takes a one-time 15-point condition penalty and stamps year/day; re-inspection of an already failed asset is a no-op on condition.
- **Night failure:** `#advanceInfrastructureNight` (line ~3167) runs at Night via `src/farmbench/engine/automation.ts#runNightAutomations` (line ~556); it rolls failure after the due day, emits once-per-year due and failure notices, and `#applyInfrastructureServiceDerates` persists field service factors. Cooler due day is 150 (`infrastructure-service.ts#INSPECTION_DUE_DAY`).
- **Failure blocks / spoils:** `#flowerCoolingGate` refuses holding when `asset.failed === true` or `structure.condition <= 20`; `#flowerLotHoldingFailed` floors a failed-cooler lot to cull at the lifecycle sale path; `#failedStorageSpoilageFactor` covers `flower_cooler` by kind. However `#infrastructureBlocksField` and `infrastructureFieldGate` only treat drainage kinds as field blockers (a failed cooler does not block field work by design), and the nightly bunch decay never calls the failed-spoilage factor (FC3-FAILED-COOLER-NO-DECAY).
- **Repair:** `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` (line ~1003) restores asset condition to 100, clears `failed`, stamps inspection day and posts `repairCostCents` once; the tool handler (`tools/registry/infrastructure.ts` ~377–411) rejects `NO_REPAIR_NEEDED` and `INSUFFICIENT_CASH` non-destructively. `src/farmbench/tools/registry/machinery-repair.ts#repair_structure` (lines ~590–645) restores structure condition and calls `#clearLinkedStorageFailure` **only at full condition** (line ~638).
- **Weather/flood:** `src/farmbench/engine/events.ts` line ~1189 passes every infrastructure asset id (including `flower_cooler_asset`) to `applyStructureWeatherDamage`, which lowers both structure condition and resale once per event and stamps the storm; it damages all structures when no `structureIds`/`fieldId` filter is given, so the cooler is reached. `#protectAssetsFromFlood` stamps paid protection on assets and structures, but `applyFloodAssetExposure` applies `COLD_STORE_FLOOD_DAMAGE_FACTOR`/`PROTECTION_FACTOR` only for `structure.coldStore === true`, which the cooler never sets (FC3-COLD-STORE-FLAG-DEAD).
- **Recovery gap:** `repair_infrastructure_asset` restores the asset but not the linked structure's condition; a weather-damaged cooler (structure condition ≤ 20) still fails `flowerCoolingGate` after an asset-only repair and needs a separate `repair_structure`.

## Entity-specific checks

- Inspection/night/repair live callers: **yes** (source-verified).
- Failed cooler blocks holding and flags sale grade: **yes** (source-verified).
- Failed cooler spoils held bunches faster: **no** (FC3-FAILED-COOLER-NO-DECAY).
- Cold-store flood damage/protection reaches cooler: **no** (FC3-COLD-STORE-FLAG-DEAD).
- Repair non-destructive on rejection / clears only at full condition: **yes** (source-verified).

## Findings

- FC3-COLD-STORE-FLAG-DEAD (High), FC3-FAILED-COOLER-NO-DECAY (High), FC3-COOLER-CODES-UNREGISTERED (Critical, affects `COOLING_REQUIRED` refusals). See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
