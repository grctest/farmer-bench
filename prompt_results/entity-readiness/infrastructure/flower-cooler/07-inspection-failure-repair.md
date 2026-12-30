# 07 — Inspection, failure, repair and weather

**Verdict:** Fully functional (source-verified).

## Evidence matrix

| Gate | Detail | Symbol / file | Class |
|---|---|---|---|
| Inspection due | `flower_cooler` due day 150 (`FLOWER_COOLER_DUE_DAY`) | `infrastructure-service.ts#infrastructureDueDay` (54), `FLOWER_COOLER_DUE_DAY` (29) | source-verified |
| Inspect | `inspect_infrastructure_asset` runs `inspectInfrastructureAsset` (overdue/condition risk, failed stamp, −15 condition on failure, clears stamp on clean inspect) | `infrastructure-assets.ts#inspectInfrastructureAsset` (1075); `registry/infrastructure.ts:296` | source-verified |
| Night failure pass | `advanceInfrastructureNight` (called by `automation.ts:574`) stamps `failed` with a seeded risk, emits one due/failure notice per asset per year with `failedAssetIds` + `enablingTool: repair_infrastructure_asset` | `infrastructure-assets.ts#advanceInfrastructureNight` (3379) | source-verified |
| Repair | `repairInfrastructureAsset` restores condition 100 and clears `failed`, posts `repairs`/`cash` cost (60,000 c for the cooler), no-ops if healthy/full | `infrastructure-assets.ts#repairInfrastructureAsset` (1175); `registry/infrastructure.ts:423` | source-verified |
| Structure repair / linked failure | `repair_structure` (machinery-repair) posts the structure repair and calls `clearLinkedStorageFailure` only at condition 100 | `machinery-repair.ts:639`; `infrastructure-assets.ts#clearLinkedStorageFailure` (1144) | source-verified |
| Failure blocks work | `flowerCoolingGate` refuses on `asset.failed` or `condition <= 20`; harvest completion queues the order with `COOLING_REQUIRED` and leaves the stand intact; `hold_flowers` and all outlets refuse | `crop-completion.ts` (1464-1495), `crop-zone-commit.ts` (1425-1455), `infrastructure-assets.ts#flowerCoolingGate` | source-verified |
| Failure spoils bunches | `failedStorageSpoilageFactor(state, id)` returns 1.25 for a failed cooler asset | `infrastructure-assets.ts` (1387-1422) | source-verified |
| Weather | storms iterate all structures/assets via `applyStructureWeatherDamage` (`events.ts:1189`), condition − up to 40 %, resale re-derived, failure promoted at ≤20 % | `infrastructure-assets.ts#applyStructureWeatherDamage` (1495), `failedAssetStamp` | source-verified |
| Flood | cold stores take ×0.5 flood exposure and protected cold stores retain 0.5 of the exposure; `coldStoreDamagedIds` reported | `infrastructure-assets.ts#applyFloodAssetExposure` (1940-2075), `COLD_STORE_FLOOD_DAMAGE_FACTOR`/`PROTECTION_FACTOR` (138-139) | source-verified |
| Field block | `failedInfrastructureKinds` includes any failed asset on the field/unscoped; `infrastructureBlocksField` blocks only drain kinds (by design); the cooler's own gate is the harvest/hold/sale path | `infrastructure-assets.ts` (1425-1450) | source-verified |
| Non-destructive refusal | inspection/repair refusals return the state unchanged; repair clears failure only at full condition | `registry/infrastructure.ts` | source-verified |

## Trace

- **Exposed:** `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `repair_structure`, `sell_structure`, `dispose_infrastructure_asset`.
- **Reachable:** the agent sees the failure via `observation.flowerCooler` and the `flower_cooler` alert / `INFRASTRUCTURE_FAILED_FLOWER_COOLER` notice naming `repair_infrastructure_asset`.
- **Executed:** the failure state is persisted on `extendedSystems.infrastructure.assets[].failed`; the gate reads it each call.
- **Effective:** a failed cooler stops the harvest completion, refuses `hold_flowers` and every florist outlet, and accelerates decay.
- **Observable:** `flowerCoolerAlerts` (3011) raises `COOLING_REQUIRED` with `repair_structure`; the night notice carries `failedAssetIds`.
- **Settled:** repair posts a balanced repair/cash entry once; no duplicate charge on a healthy asset (`return state`).
- **Repeatable:** one notice per asset per year (`lastFailureNoticeYearIndex`); the repair clears it.

## Gaps

- `observation.flowerCooler[].failed` ignores `asset.failed` (FC-L2).
- `infrastructureBlocksField` intentionally ignores non-drain kinds, so a failed cooler does not block unrelated field work; this is correct, since the cooler gate blocks its own path.
