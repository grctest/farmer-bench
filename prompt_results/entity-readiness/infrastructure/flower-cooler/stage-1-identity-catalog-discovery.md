# Stage 1 — Identity, catalog and discovery


**Verdict: Not functional (source-verified).** The named entity does not exist in current source.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `flower_cooler` is absent from `INFRASTRUCTURE_ASSET_KINDS` | source-verified | infrastructure-assets.ts:134-147 (12 kinds, no cooler) |
| No cooler structure in the opening scenario | source-verified | scenario.ts:83-130 (`barn`, `machine_shed`, `grain_bin_hopper`, `fuel_tank`, `water_system`, `perimeter_fence`) |
| No bunch-capacity field on `StructureState` | source-verified | state/storage-state.ts:5-30 (`capacity`, `capacityUnit:string`; no bunch field) |
| `hold_flowers` is a per-lot action, not a cooler asset | source-verified | tools/registry/storage.ts:1034-1129 |
| `INFRASTRUCTURE_ASSET_KINDS` is closed/validated | source-verified | infrastructure-assets.ts:253-255, 1306-1312 |

## Trace

`INFRASTRUCTURE_ASSET_KINDS` is a closed union of ditch/culvert/lane/field_entrance/fence/gate/barn/silo/grain_bin/well/pump/generator. `addInfrastructureAsset` rejects any other kind (infrastructure-assets.ts:253-255) and `assertInfrastructureState` rejects unknown kinds (:1306-1312). No tool creates a `flower_cooler` record; `register_infrastructure_asset` validates against the same closed list (tools/registry/infrastructure.ts:114-120). The only bunch-holding surface is `hold_flowers` (storage.ts:1525), which writes `holdingTempC`/`holdingRhPct` onto the existing lot's `storageQuality` and never creates a structure or asset. This is the core-entity absence recorded as **F-C1 (Critical)**.
