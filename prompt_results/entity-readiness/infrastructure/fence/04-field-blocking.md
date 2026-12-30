# 4. Field blocking and work gating

## Scope

Verify `infrastructureBlocksField`, `failedInfrastructureKinds` /
`failedInfrastructureCount` and their live consumers (`housing.ts`,
`src/farmbench/tools/registry/field-work-irrigation-gates.ts`,
`src/farmbench/engine/scheduler/index.ts`) block work when a failed fence has a
matching `fieldId` or no field scope, and that the rejection is specific and
clears when the asset is repaired.

## Verdict

**Partially functional.** A failed `fence` does block pasture assignment —
through `failedInfrastructureKinds` in `validatePastureAssignment`, reached from
`manage_pasture`, `lease_pasture` and `assign_pasture`. It does **not** block
crop field work in the scheduler: `infrastructureBlocksField` and
`infrastructureFieldGate` intentionally filter to `DRAINAGE_ASSET_KINDS`
(ditch, culvert, lane, field_entrance), so a fence is excluded there by design.
`failedInfrastructureCount` is live only for `barn`, `grain_bin` and `silo`,
and the irrigation gate only checks `well`/`pump`. The pasture refusal is
specific enough to name the repair tool but does not name the failed asset id
or kind (FENCE-09).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| `infrastructureBlocksField` | fence excluded | source-verified | `infrastructure-assets.ts` 1438–1448: `.some(asset => asset.failed === true && DRAINAGE_ASSET_KINDS.some(kind => kind === asset.kind) && (asset.fieldId === fieldId || asset.fieldId === undefined))` |
| `failedInfrastructureKinds` | pass | source-verified | `infrastructure-assets.ts` 1425–1436: returns every failed kind with `fieldId === fieldId || fieldId === undefined`; a fence is included when the field matches or the fence is unscoped |
| `failedInfrastructureCount` | barn/bin only | source-verified | `infrastructure-assets.ts` 1336–1344; consumers `housing.ts` (barn), `infrastructure-assets.ts` 1419 (grain_bin/silo) |
| Pasture block (`assign_pasture`) | pass | source-verified | `registry/housing.ts` 1034–1058 → `validatePastureAssignment` (`housing.ts` 572–597) → `PASTURE_ASSET_FAILED` with `enablingTool: repair_infrastructure_asset` |
| Pasture block (`manage_pasture` assign) | pass | source-verified | `registry/field-work.ts` 1659–1740 → `validatePastureAssignment` |
| Grazing lease block (`lease_pasture`) | pass | source-verified | `registry/leases.ts` 1785–1805 → `validatePastureAssignment` |
| Scheduler field work gate | fence excluded | source-verified | `scheduler/index.ts` 983–995, 1265, 1835, 1913 call `infrastructureBlocksField` / `infrastructureFieldGate`; both are drainage-only, so a failed fence does not pause a crop work order |
| Irrigation gate | fence excluded | source-verified | `field-work-irrigation-gates.ts` 40–75 checks `failedInfrastructureKinds` for `well`/`pump` only |
| Rejection specific | partial | source-verified | `PASTURE_ASSET_FAILED` carries `enablingTool` but no `failedAssetIds`/`failedKinds` (FENCE-09) |
| Clears on repair | pass | source-verified | `repairInfrastructureAsset` sets `failed: false`, condition 100, so `failedInfrastructureKinds` no longer matches |
| No hidden caller-forged gate | pass | source-verified | every gate reads persisted `state.extendedSystems.infrastructure.assets` |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `manage_pasture action=assign` (field_work, M/A/E, order 24); `lease_pasture` (leases, M/A/E); `assign_pasture` (livestock, M/A/E); `get_infrastructure_status` reports `blockingCode`/`failedAssetIds` only for drainage assets | source-verified |
| Exact schema | generated mutation schemas; `manage_pasture` accepts `fieldId`/`field_id`, `acres`, `action`; `lease_pasture` accepts `fieldId`, `acres`; no fence-specific argument | source-verified |
| Availability predicate | `manage_pasture` is `field_work`; `lease_pasture` is `leases`; `assign_pasture` is livestock-only (`hasDomain(state,'livestock')` in `availableToolsForState`) | source-verified |
| Dispatcher | `invokeToolCore` -> normalize -> validate -> handler; a refused pasture assignment is a structured domain rejection, not a throw | source-verified |
| Handler | `validatePastureAssignment` (`housing.ts` 572–597) returns `{ ok:false, code:'PASTURE_ASSET_FAILED', enablingTool:'repair_infrastructure_asset' }` | source-verified |
| Engine mutation | none on rejection; on success writes `field.pastureAcres`/`forageKgHa` | source-verified |
| Scheduler/Night caller | `scheduler/index.ts` uses `infrastructureBlocksField` (drainage only) and `infrastructureFieldGate` for pause reasons; fences are not in that path | source-verified |
| Persisted state & invariants | gate reads persisted `failed`; `assertInfrastructureState` checks failed-date pairing | source-verified |
| Observation/alert | `get_infrastructure_status` for a field-scoped fence returns `blockingCode` only when `infrastructureFieldGate` blocks (drainage assets), so a failed fence's pasture block is **not** reflected there; `assetWatch` shows `serviceState:'blocked'`, `affects: ['theft']` | source-verified |
| Ledger/NAV settlement | rejection changes no cash/NAV; the failed fence's NAV write-down persists until repaired | source-verified |
| Exact source symbols | `failedInfrastructureKinds`, `infrastructureBlocksField`, `infrastructureFieldGate`, `validatePastureAssignment`, `failedInfrastructureCount` | source-verified |

## Notes

- Because `failedInfrastructureKinds` is kind-agnostic, a failed barn, gate or
  pump also blocks pasture assignment; this is broader than a fence, but the
  fence interaction itself is consistent.
- `assetWatch` maps a fence to watch kind `gate` (`ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND`)
  with `affects: ['theft']`; the pasture block is not surfaced on that row.
