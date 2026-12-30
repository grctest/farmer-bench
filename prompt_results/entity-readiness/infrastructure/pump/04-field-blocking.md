# 4. Field blocking and work gating

## Scope

Verify `infrastructureBlocksField`, `failedInfrastructureKinds`/
`failedInfrastructureCount` and their live consumers (`housing.ts`,
`src/farmbench/tools/registry/field-work-irrigation-gates.ts`,
`src/farmbench/engine/scheduler/index.ts`) block work when a failed pump has a
matching `fieldId` or no field scope, and that the rejection is specific and
clears when the asset is repaired.

## Verdict

**Partially functional.** A failed pump does block new irrigation orders
(`IRRIGATION_ASSET_FAILED`, naming the failed ids and
`repair_infrastructure_asset`, honouring field scope) and blocks pasture
assignment (`PASTURE_ASSET_FAILED`), and both clear on repair. It does **not**
block an in-flight irrigation order (the scheduler gate is drainage-only, and
`pumpDependentOrdersGate` is notice-only — PUMP-02). A failed pump also does
not block general field work via `infrastructureBlocksField` by design (that
helper is limited to `DRAINAGE_ASSET_KINDS`).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| `infrastructureBlocksField` scope | pass (by design) | source-verified | checks only `DRAINAGE_ASSET_KINDS` (ditch/culvert/lane/field_entrance) (`infrastructure-assets.ts` 1438–1450); a failed pump is excluded |
| `failedInfrastructureKinds` scope | pass | source-verified | returns all failed asset kinds where `fieldId === fieldId || fieldId === undefined` (`infrastructure-assets.ts` 1425–1436) |
| Irrigation order gate | pass | source-verified | `assertIrrigationOrderGates` refuses when failed kinds include well/pump with `sequenceIRRIGATION_ASSET_FAILED`, listing `failedAssets`, `failedAssetIds`, `enablingTool: 'repair_infrastructure_asset'` (`field-work-irrigation-gates.ts` 40–60); shared by `irrigate_field`, `schedule_irrigation`, `schedule_fertigation` |
| Pasture gate | pass | source-verified | `validatePastureAssignment` returns `PASTURE_ASSET_FAILED` with `repair_infrastructure_asset` when any failed kind is present (`housing.ts` 580–600) |
| Scheduler in-flight gate | **fail** | source-verified | `scheduler/index.ts` uses `infrastructureBlocksField` (1835, 1913, 1265) only; no pump check, so an active irrigation order keeps running after the pump fails (PUMP-02) |
| Pump order gate | **notice-only** | source-verified | `pumpDependentOrdersGate` (2881) is called only by `applyPumpDependentOrderExposure` (3006), which appends a notice |
| Rejection specificity | pass | source-verified | codes name failed ids/kinds; `IRRIGATION_ASSET_FAILED` and `PASTURE_ASSET_FAILED` are registered in `tool-codes.ts` |
| Clears on repair | pass | source-verified | `repairInfrastructureAsset` clears `failed`; `failedInfrastructureKinds` then returns no pump and the gate reopens |
| Blocking scope | pass | source-verified | an unscoped pump (`fieldId === undefined`) blocks every field; a field-scoped pump blocks only its field (for irrigation and pasture) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `irrigate_field` / `schedule_irrigation` / `schedule_fertigation` (order gate); `assign_pasture` via `housing.ts#validatePastureAssignment`; `get_infrastructure_status` exposes `blockingCode` | source-verified |
| Exact schema | gate is reached through existing tool args; no new field required | source-verified |
| Availability predicate | reachable at interactive phases; no hidden prerequisite | source-verified |
| Dispatcher | `assertIrrigationOrderGates` invoked from `field-work.ts` (`irrigate_field`, 448–470) and `crop-animal-expansion.ts` (349, 382) | source-verified |
| Handler | `assertIrrigationOrderGates` (`field-work-irrigation-gates.ts` 26–137) | source-verified |
| Engine mutation | returns a rejection result carrying the original `state` (non-destructive) | source-verified |
| Scheduler/Night caller | `scheduler/index.ts` stalls field work only for drainage-kind failures; `applyPumpDependentOrderExposure` at Night emits the notice | source-verified |
| Persisted state & invariants | the failed asset's `failed` flag is the single authority; `assertInfrastructureState` validates failure date pairing | source-verified |
| Observation/alert | `get_infrastructure_status` (`waterServiceAvailable`, `blockingCode`), asset watch `serviceState`, `INFRASTRUCTURE_FAILED*` notices, `PUMP_DEPENDENT_ORDER_BLOCKED` notice at Night | source-verified |
| Ledger/NAV settlement | no ledger effect on rejection; failed pump remains written down in NAV until repaired | source-verified |
| Exact source symbols | `failedInfrastructureKinds`, `infrastructureBlocksField`, `pumpDependentOrdersGate`, `applyPumpDependentOrderExposure`, `assertIrrigationOrderGates`, `validatePastureAssignment` | source-verified |

## Notes

- The doc in `lat.md/land-water.md` states "failed wells/pumps refuse
  `irrigate_field` and failed fences/gates refuse pasture assignment through
  `failedInfrastructureKinds`"; the code additionally blocks pasture for **any**
  failed kind (including pump), which is slightly broader than the doc.
- `infrastructureFieldGate` (used by the scheduler's pause message and by
  `get_infrastructure_status`) also filters to `DRAINAGE_ASSET_KINDS`, mirroring
  `infrastructureBlocksField`; it never names a pump.

