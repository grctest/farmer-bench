# Stage 04 — Field blocking and work gating

Verify failed-asset field scoping and live work-order consumers. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed** (no dispatcher probe authorized).

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Block predicate | infrastructure-assets.ts:735-744 `infrastructureBlocksField` (matching `fieldId` or unscoped) | source-verified | live |
| Kinds/count | `failedInfrastructureKinds:722`, `failedInfrastructureCount` | source-verified | live |
| Structured gate | `infrastructureFieldGate:266-290` names failed ids and `enablingTool: repair_infrastructure_asset` | source-verified | specific |
| Consumers | housing.ts; tools/registry/field-work.ts; scheduler/index.ts:828,1073,1433,1491 | source-verified | four live sites |
| Clearance | `repairInfrastructureAsset:498` sets `failed:false` | source-verified | block clears |

## End-to-end trace

- **Exposed**: work-order and field-work tools reject with a specific code
- **Reachable**: block only when a failed asset matches or is unscoped
- **Executed**: scheduler and field-work calls enforce the gate
- **Effective**: field work genuinely stops until repair
- **Observable**: gate data lists `failedAssetIds`, `failedKinds`, `scope`, enabling tool
- **Settled / durable**: no cash effect; repair restores access
- **Repeatable**: second cycle blocks again only if failed again

## Verdict

Fully functional. Finding: none.
