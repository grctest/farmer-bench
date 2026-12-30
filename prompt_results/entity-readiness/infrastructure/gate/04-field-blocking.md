# 4. Field blocking and work gating

## Scope

Verify `infrastructureBlocksField`, `failedInfrastructureKinds` /
`failedInfrastructureCount` and their live consumers (`housing.ts`,
`src/farmbench/tools/registry/field-work-irrigation-gates.ts`,
`src/farmbench/engine/scheduler/index.ts`) block work when a failed gate has a
matching `fieldId` or no field scope, and that the rejection is specific and
clears when the asset is repaired.

## Verdict

**Partially functional.** The block is wired but does **not** cover crop field
work: `infrastructureBlocksField` only checks `DRAINAGE_ASSET_KINDS` (ditch,
culvert, lane, field_entrance), so a failed `gate` never pauses a field work
order and never refuses irrigation. The live block is `validatePastureAssignment`
(used by `assign_pasture`, `manage_pasture` and the lease pasture path), which
refuses with `PASTURE_ASSET_FAILED` and `enablingTool: repair_infrastructure_asset`
for a failed field-scoped or unscoped gate. The refusal does not name the
failed asset (GATE-10). Repairing the gate clears the block.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| `infrastructureBlocksField` includes gate | **fail** (by design) | source-verified | it iterates `DRAINAGE_ASSET_KINDS` = `ditch\|culvert\|lane\|field_entrance` (`infrastructure-service.ts` 184–190; `infrastructure-assets.ts` 1438–1455) → `false` for a failed gate (GATE-08) |
| Scheduler blocks field work on a failed gate | **fail** (by design) | source-verified | `scheduler/index.ts` 981/1265/1835/1913 call only `infrastructureBlocksField` / `infrastructureFieldGate` |
| Irrigation order gate blocks a failed gate | **fail** (by design) | source-verified | `field-work-irrigation-gates.ts:40–60` checks only `well`/`pump` |
| Pasture assignment blocks a failed gate | pass | source-verified | `housing.ts#validatePastureAssignment` (572–604) calls `failedInfrastructureKinds` (a failed gate with matching fieldId or undefined fieldId → `PASTURE_ASSET_FAILED`) |
| Callers of pasture validation | pass | source-verified | `registry/housing.ts#invokeAssignPasture` (1029–1068), `registry/field-work.ts:1690–1735` (`manage_pasture` action `assign`), `registry/leases.ts:1788` (`lease_pasture`) |
| Field scope respected | pass | source-verified | `failedInfrastructureKinds` matches `asset.fieldId === fieldId || asset.fieldId === undefined`; an unscoped gate blocks every field's pasture assignment |
| Specific code + enabling tool | pass | source-verified | `PASTURE_ASSET_FAILED` + `enablingTool: 'repair_infrastructure_asset'`; it does **not** name the asset id/kind (GATE-10) |
| Clears on repair | pass | source-verified | `repairInfrastructureAsset` sets `failed: false`; `failedInfrastructureKinds` then excludes it |
| `failedInfrastructureCount` consumers | pass | source-verified | `failedInfrastructureCount(state, 'barn')` in `registry/housing.ts:470`; `grain_bin`/`silo` in `failedStorageSpoilageFactor`; not used for gate |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `assign_pasture`, `manage_pasture action=assign`, `lease_pasture` (pasture path); crop field work via `start_work_order` / scheduler | source-verified |
| Exact schema | each pasture tool takes `fieldId`/`field_id` and `acres`; refusal returned as the tool result with no state change | source-verified |
| Availability predicate | pasture tools require `livestock` domain; field work has its own gates | source-verified |
| Dispatcher | `invokeTool` validates and commits; refusal returns the original state | source-verified |
| Handler | `registry/housing.ts#invokeAssignPasture`, `registry/field-work.ts` `manage_pasture`, `registry/leases.ts` `lease_pasture` all call `validatePastureAssignment` | source-verified |
| Engine mutation | none on refusal; on success `setPastureAcres` + forage seed | source-verified |
| Scheduler/Night caller | `scheduler/index.ts` field dispatch reads `infrastructureBlocksField` + `infrastructureFieldGate` (gate excluded from those predicates) | source-verified |
| Persisted state & invariants | `fields[i].pastureAcres` and `forageKgHa` on success; `assertInfrastructureState` on the asset; no field block state persisted (derived) | source-verified |
| Observation/alert | `get_infrastructure_status` publishes `blockingCode`/`failedAssetIds`/`scope` only for drainage-field blocks; `observation.infrastructure.gates` shows `access.state = blocked` and `affects: ['theft']` in `assetWatch` | source-verified |
| Ledger/NAV settlement | no cash on a block; `theftExposureFactor` consumes the failed gate (stage 6) | source-verified |
| Exact source symbols | `infrastructureBlocksField`, `infrastructureFieldGate`, `failedInfrastructureKinds`, `validatePastureAssignment` | source-verified |

## Notes

- The prompt's stage-4 wording ("block work when a failed gate has a matching
  fieldId") matches the written `lat.md` contract only for pasture work; the
  engine deliberately treats a gate as a security/perimeter asset rather than a
  crop field-access blocker. Recorded as GATE-08 with a decision fix (either
  extend the field block or update the docs/expectation).
- `assetWatch` for a gate row lists `affects: ['theft']` only, so the agent sees
  the intended consequence (theft), not field access.

