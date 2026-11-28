# Stage 04 — Field blocking and work gating (fence)

**Intent.** A failed fence with a matching `fieldId` (or no field scope) blocks work, with a specific, clearing rejection.

## End-to-end trace

| Gate | Current source (source-verified) | Result |
|---|---|---|
| Public tool | `get_infrastructure_status` exposes `blockingCode`, `failedAssetIds`, `failedKinds`, `scope`, `enablingTool` via `infrastructureFieldGate` (tools/registry/infrastructure.ts lines 370-384) | Pass |
| Gate authority | `engine/infrastructure-assets.ts#infrastructureBlocksField` (lines 735-744) and `#failedInfrastructureKinds` (lines 722-733): failed asset matches field id or is unscoped | Pass |
| Live consumers | `engine/housing.ts#checkPasture...` (line 431) returns `PASTURE_ASSET_FAILED`; `tools/registry/field-work-irrigation-gates.ts` line 46 (`failedInfrastructureKinds`); `engine/scheduler/index.ts` line 828 (`infrastructureBlocksField`) | Pass |
| Structured gate | `engine/infrastructure-service.ts#infrastructureFieldGate` returns `FIELD_BLOCKED_BY_<KIND>` with ids/kinds/scope/enablingTool; only consumer is the status tool | F-03 |
| Engine mutation | Blocking is read-only; repair clears `failed` so all gates resolve unblocked (`repair_infrastructure_asset` sets `failed:false`) | Pass |
| Observation | Status tool discloses the block; scheduler emits `WORK_ORDER_PAUSED` reason `'field not trafficable'` with `advance_one_day` (F-03) | Partial |
| Ledger / NAV | No cash on block; repair posts one repair entry (Stage 05) | Pass |

## Evidence matrix

| Claim | Symbol | Evidence | Status |
|---|---|---|---|
| Match rule (field or unscoped) | `infrastructureBlocksField` lines 739-743 | source-verified | Pass |
| Housing consumer | `engine/housing.ts` line 431 | source-verified | Pass |
| Field-work consumer | `tools/registry/field-work-irrigation-gates.ts` line 46 | source-verified | Pass |
| Scheduler generic reason | `engine/scheduler/index.ts` lines 824-849 | source-verified | F-03 |
| Clears on repair | `repair_infrastructureAsset` line 513 (`failed:false`) | source-verified | Pass |

**Findings:** F-03 (Medium). The block is real and specific at the housing/field-work/status seams; the scheduler path hides the named asset. **Regression:** positive — a failed fence blocks a matching field order with ids and repair hint; negative — an unrelated field without scope still blocks (unscoped asset), and after repair the same order resumes with no block.
