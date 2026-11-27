# Stage 04 — Field blocking and work gating

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Block predicate | `infrastructure-assets.ts#infrastructureBlocksField:735-744`, `#failedInfrastructureKinds:722-733` | Matching `fieldId` or unscoped failed asset blocks field | S |
| Live consumers | `engine/scheduler/index.ts:828,1073,1433,1491`; `engine/housing.ts:431-438`; `tools/registry/field-work-irrigation-gates.ts:46-65` | Field work, pasture and irrigation gates read failed kinds | S |
| Structured gate | `infrastructure-service.ts#infrastructureFieldGate:266-289` | `FIELD_BLOCKED_BY_LANE` + failedAssetIds/kinds/scope + repair tool | S |
| Clears on repair | `repairInfrastructureAsset` sets `failed:false` (`infrastructure-assets.ts:510-520`) | Gates read live state | S |

## Complete trace

- **Tool / action**: field-work orders, irrigation, pasture; repair tool.
- **Engine mutation**: gates read-only; repair mutates asset.
- **Night caller**: failure creates the blocked state.
- **Observation / alert**: `get_infrastructure_status` blocking fields (`infrastructure.ts:370-383`).
- **Ledger / NAV**: no cash on block; repair posts once.
- **Evidence class**: S; no runtime probe.
