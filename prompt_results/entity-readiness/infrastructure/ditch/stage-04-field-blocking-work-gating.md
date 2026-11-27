# Stage 04 — Field blocking and work gating

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `infrastructureBlocksField` / `failedInfrastructureKinds` | `engine/infrastructure-assets.ts:722-744` | Failed asset with matching `fieldId` **or no field scope** blocks/appears for the field | S |
| Live consumers in `housing.ts` and field-work registry | `engine/housing.ts#pasture gate:431-438` (`PASTURE_ASSET_FAILED`, `repair_infrastructure`); `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates:46-65` (`IRRIGATION_ASSET_FAILED` for well/pump) | Live reads of failed kinds | S |
| Failed ditch blocks field work | `engine/scheduler/index.ts#infrastructureBlocksField` at `828,1073,1433,1491` | Scheduler refuses/queues work on blocked fields | S |
| Specific gate with ids/kinds/tool | `infrastructure-service.ts#infrastructureFieldGate:266-289` | `{blocked:true, code:'FIELD_BLOCKED_BY_<KIND>', failedAssetIds, failedKinds, scope, enablingTool:'repair_infrastructure_asset'}` | S |
| Rejection clears when repaired | `repairInfrastructureAsset` sets `failed:false` (`infrastructure-assets.ts:510-520`); gates read live state | Cleared on repair | S |

## Complete trace

- **Tool / action**: field-work orders, irrigation orders, pasture assignment; repair tool `repair_infrastructure_asset`.
- **Handler / engine mutation**: gates are read-only; repair mutates asset.
- **Scheduler / Night caller**: `scheduler/index.ts` four call sites; night failure creates the blocked state.
- **Persisted state / invariants**: `asset.failed` + `fieldId`; invariant validates field references.
- **Observation / alert**: `get_infrastructure_status` publishes `blockingCode`, `failedAssetIds`, `failedKinds`, `enablingTool` (`infrastructure.ts:370-383`).
- **Ledger / NAV**: no cash on block; repair posts cost (stage 05).
- **Evidence class**: S; no runtime probe.
