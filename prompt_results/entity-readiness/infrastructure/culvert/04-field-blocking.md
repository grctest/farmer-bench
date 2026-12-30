# 4. Field blocking and work gating

## Scope

Verify `infrastructureBlocksField`, `failedInfrastructureKinds` /
`failedInfrastructureCount` and their live consumers (`housing.ts`,
`src/farmbench/tools/registry/field-work-irrigation-gates.ts`,
`src/farmbench/engine/scheduler/index.ts`) block work when a failed culvert has
a matching `fieldId` or no field scope, and that the rejection is specific and
clears when the asset is repaired.

## Verdict

**Functional (with one consequence bug).** The shared block, the field gate,
the scheduler pause/resume gates, the status gate and the pasture/irrigation
gates are all live and a failed culvert is blocked for the matching field and
for every field when unscoped. The block clears when the culvert is repaired.
The construct work-order path, however, is itself blocked by the failed culvert
it is meant to fix (CULVERT-02).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Shared predicate | pass | source-verified | `infrastructureBlocksField` (`infrastructure-assets.ts` 1438–1448): `failed === true`, kind in `DRAINAGE_ASSET_KINDS` (includes `culvert`), `fieldId === fieldId` or `undefined` |
| Structured rejection | pass | source-verified | `infrastructureFieldGate` (`infrastructure-service.ts` 322–349): `FIELD_BLOCKED_BY_CULVERT`, `failedAssetIds`, `failedKinds`, `scope`, `enablingTool: 'repair_infrastructure_asset'` |
| Scheduler active-order pause | pass | source-verified | `scheduler/index.ts` ~983–1005: pauses with reason `field blocked by culvert asset(s) <id> (field|unscoped)` and code `FIELD_BLOCKED_BY_CULVERT` + `enablingTool` |
| Scheduler queued-order skip | pass | source-verified | ~1265: queued orders on a blocked field are skipped |
| Scheduler auto-resume gate | pass | source-verified | ~1835 (operator resume) and ~1913 (machine-breakdown recovery) re-check `infrastructureBlocksField` |
| `failedInfrastructureKinds` consumers | pass | source-verified | `registry/field-work-irrigation-gates.ts` 40 (irrigation asset failure gate); `housing.ts` 589 (`validatePastureAssignment` → `PASTURE_ASSET_FAILED`, `repair_infrastructure_asset`) |
| `failedInfrastructureCount` consumers | pass | source-verified | `housing.ts` 470 uses `failedInfrastructureCount(state, 'barn')` for capacity loss (barn only) |
| Repair clears block | pass | source-verified | `repairInfrastructureAsset` and `applyInfrastructureConstruction` run `applyInfrastructureServiceDerates` and clear `failed`, so `infrastructureBlocksField` turns false |
| Construct path | **fail** | source-verified | a `construct` order for the failed culvert is placed on the culvert's field and paused by the same gate (CULVERT-02) |
| Rejection specificity | pass | source-verified | reason names kind(s), asset id(s), scope and points at `repair_infrastructure_asset`; paused reason persisted for `assetWatch` attribution |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | not a direct action; consumed by the scheduler and the status/gate tools | source-verified |
| Availability predicate | n/a | source-verified |
| Handler / engine | `infrastructureBlocksField`, `infrastructureFieldGate`, `failedInfrastructureKinds` | source-verified |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem` (pauses/skips) and `advanceInfrastructureNight` (emits failure notices) | source-verified |
| Persisted state & invariants | failed state in `extendedSystems.infrastructure.assets`; paused order `pausedReason` persisted; `assertInfrastructureState` requires the failure date pair | source-verified |
| Observation/alert | `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_FAILED_CULVERT` notice; `get_infrastructure_status` blocking fields; `assetWatch` row `serviceState: 'blocked'` with paused order ids and `affects: ['field_access', 'drainage']` (culvert maps to the `ditch` watch kind, `observe-views.ts` 3512+) | source-verified |
| Ledger/NAV | no cash post for the block | source-verified |
| Exact source symbols | `infrastructureBlocksField`, `infrastructureFieldGate`, `failedInfrastructureKinds`, `failedInfrastructureCount`, `DRAINAGE_ASSET_KINDS` | source-verified |

## Notes

- Unscoped (`fieldId === undefined`) failed culverts block **every** field
  through `infrastructureBlocksField`; this is the conservative choice and is
  reflected in the gate's `scope: 'unscoped'`. There is no way to register a
  culvert without a field through the tool when a field is intended, so an
  unscoped asset requires the engine seeding API.
- `housing.ts#validatePastureAssignment` blocks on any failed field-scoped or
  unscoped infrastructure kind, not only fence/gate. For a culvert this matches
  the access-block story; it is noted so other entity audits do not read it as
  a culvert-specific rule.
- The persisted `field.infrastructureServiceFactor` is written by
  `applyInfrastructureServiceDerates` but has no reader (CULVERT-05); the only
  persisted field derate actually consumed is the tiled
  `field.drainage.assetServiceFactor` (stage 06).
