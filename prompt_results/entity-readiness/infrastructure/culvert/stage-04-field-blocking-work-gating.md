# Stage 04 — Field blocking and work gating

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `infrastructureBlocksField` / `failedInfrastructureKinds` | `infrastructure-assets.ts:722-744` | Failed asset with matching `fieldId` or no field scope blocks the field | S |
| Live consumers | `engine/housing.ts:431-438` (`PASTURE_ASSET_FAILED`); `tools/registry/field-work-irrigation-gates.ts:46-65` (`IRRIGATION_ASSET_FAILED` for well/pump); `engine/scheduler/index.ts:828,1073,1433,1491` | Live reads across pasture, irrigation and field-work scheduling | S |
| Specific gate | `infrastructure-service.ts#infrastructureFieldGate:266-289` | `FIELD_BLOCKED_BY_CULVERT` with ids, kinds, scope and `repair_infrastructure_asset` | S |
| Clears on repair | `repairInfrastructureAsset` sets `failed:false` (`infrastructure-assets.ts:510-520`) | Gates read live state | S |

## Complete trace

- **Tool / action**: field-work orders, irrigation orders, pasture assignment; repair tool.
- **Handler / mutation**: gates read-only; repair mutates asset.
- **Night caller**: failure creates blocked state at Night.
- **Observation / alert**: `get_infrastructure_status` publishes `blockingCode`/`failedAssetIds`/`failedKinds`/`enablingTool` (`infrastructure.ts:370-383`).
- **Ledger / NAV**: no cash on block; repair posts once (stage 05).
- **Evidence class**: S; no runtime probe.
