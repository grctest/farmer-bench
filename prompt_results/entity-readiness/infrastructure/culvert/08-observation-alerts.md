# 8. Observation and alerts

## Scope

Verify `get_infrastructure_status`, `buildObservation` and the
inspection/failure alerts disclose each culvert's condition, due day, overdue
days and failed state, and the next enabling tool (`inspect_infrastructure_asset`,
`repair_infrastructure_asset`, a `construct` work order); hidden due dates are
agent friction.

## Verdict

**Partially functional.** The status tool and observation expose condition,
due day, failed state and (in `assetWatch`) overdue days and the enabling tool;
notices carry explicit `enablingTool` and high severity for failures. However
`get_infrastructure_status.daysUntilDue` is not year-aware (CULVERT-07), the
`observation.infrastructure.assets` rows omit `overdueDays`/`repairCostCents`/
`enablingTool` (CULVERT-13), and the construct-order follow-up is not disclosed
(CULVERT-03).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Status tool exists | pass | source-verified | `get_infrastructure_status` (`registry/infrastructure.ts` 446–500), phase `*`, read | 
| Condition + due day | pass | source-verified | spread `...asset` includes `conditionPct`, `dueDay`, `failed`, `repairCostCents` |
| Overdue / countdown | partial | source-verified | returns `overdueDays` (year-aware helper, but one year off after an inspection — CULVERT-01) and `daysUntilDue: Math.max(0, dueDay − day)` (not year-aware — CULVERT-07) |
| Failed + next tool | pass | source-verified | `enablingTool: failed ? 'repair_infrastructure_asset' : overdueDays > 0 ? 'inspect_infrastructure_asset' : null`; blocking gate fields when the field is blocked |
| Service state | pass | source-verified | `serviceFactor` (kind factor), `serviceAvailable` (not failed and service factor > 0), `waterServiceAvailable` only for pump/well |
| Observation rows | partial | source-verified | `observation.infrastructure.assets` (`observe-views.ts` 4099–4114) includes `conditionPct`, `dueDay`, `daysUntilDue`, `failed`, flood stamps; omits `overdueDays`, `repairCostCents`, `enablingTool`, `serviceFactor` (CULVERT-13) |
| Asset watch rows | pass | source-verified | `projectAssetWatch` (observe-views.ts 3646–3735) carries `dueDay`, `overdueDays`, `daysUntilDue`, `lastInspected*`, `repairCostCents`, `enablingTool`, `serviceState`, `affects` (culvert → `ditch`: `field_access`, `drainage`) |
| Notices | pass | source-verified | `INFRASTRUCTURE_FAILED` (high severity), `INFRASTRUCTURE_FAILED_CULVERT`, `INFRASTRUCTURE_INSPECTION_DUE`; all carry explicit `enablingTool`; observation honours `notice.enablingTool` (`observe-views.ts` 7749) |
| Alert tool mapping | pass | source-verified | `observe-alerts.ts` 5609 maps `INFRASTRUCTURE_FAILED` → `repair_infrastructure_asset`; `FLOOD_ASSET_DAMAGE` → `protect_flood_assets`; `STRUCTURE_STORM_DAMAGE` → `repair_structure` |
| Construct follow-up | **fail** | source-verified | the completion notice does not mention the asset or the `repair_infrastructure_asset { work_order_id }` claim (CULVERT-03) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `get_infrastructure_status` (read, phase `*`); `buildObservation` embedded in every prompt | source-verified |
| Exact schema | no declared input schema (generated common key set); output is a per-asset array | source-verified |
| Availability predicate | phase `*`, read-only, no prerequisite | source-verified |
| Handler | returns a read-only projection; no state mutation | source-verified |
| Engine reads | `infrastructureOverdueDays`, `infrastructureDaysUntilDue`, `infrastructureKindFactor`, `infrastructureServiceFactor`, `infrastructureFieldGate` | source-verified |
| Scheduler/Night caller | notices produced by `advanceInfrastructureNight`; the observation reads `state.notices` and merges bounded slices | source-verified |
| Persisted state & invariants | reads only; `assertInfrastructureState` bounds the read fields | source-verified |
| Observation/alert | `observation.infrastructure.{assets, assetWatch, gates, perimeter, power, ...}`; notices are capped to 100 with actionable notices prioritised | source-verified |
| Ledger/NAV | read-only; no posting | source-verified |
| Exact source symbols | `get_infrastructure_status`, `projectAssetWatch`, `projectInfrastructureView`, `buildObservation`, `noticeEnablingTool` | source-verified |

## Notes

- `get_infrastructure_status` returns `daysUntilDue` clamped at 0 whereas the
  observation uses the signed year-aware helper — an agent reading the status
  tool sees 0 for an overdue asset and a wrong countdown after New Year
  (CULVERT-07).
- For a failed culvert with a `fieldId`, the status row also includes
  `blockingCode`, `failedAssetIds`, `failedKinds`, `scope` and
  `enablingTool` from `infrastructureFieldGate`, which gives the agent a
  precise next step.
- Both `INFRASTRUCTURE_FAILED` and `INFRASTRUCTURE_INSPECTION_DUE` are
  emitted once per year per asset (`lastFailureNoticeYearIndex` /
  `lastDueNoticeYearIndex`), and the repair path clears the stamps; a
  construct repair does not (CULVERT-12).
- The observation's own `infrastructure.assets` rows are capped only by the
  observation's global list bounds; the `assetWatch` list is capped at
  `MAX_ASSET_WATCH_ROWS = 48`.
