# Stage 8: Observation and alerts

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_infrastructure_status` (phase `*`) and `observation.infrastructure.assets` / `assetWatch` |
| Reachable | PASS | read tools have no phase/domain prerequisite |
| Executed | PASS | `buildObservation` → `projectInfrastructureView` → `projectAssetWatch` |
| Effective | PARTIAL | status tool discloses all culvert fields; observation `assets` rows are thinner, but `assetWatch` carries the enabling tool |
| Observable and recoverable | PASS | notices carry `enablingTool` and `failedAssetIds`; `noticeEnablingTool` honours the explicit tool |
| Settled and durable | PASS | read-only projections compute from persisted state |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action and exact schema.** `get_infrastructure_status` / `get_infrastructure` (`tools/registry/infrastructure.ts`, order 59.94, `phase:'*'`); generated read schema. `get_drainage_status` and `get_structure_status` are companion reads.
- **Registration and availability predicate.** Registered once, admitted by `providerVisibleTools`/`availableToolsForState` in all phases; `isReadOnlyTool` marks it read-only.
- **Handler.** Returns a row per asset: all persisted fields plus `overdueDays`, `daysUntilDue`, `enablingTool` (repair when failed, inspect when overdue, else null), `serviceFactor`, `serviceAvailable`, and `infrastructureFieldGate` details when scoped.
- **Engine mutation.** None: observation is read-only. `projectInfrastructureView` (`observe-views.ts#projectInfrastructureView`) returns `assetWatch: projectAssetWatch(state)`, `assets` and `gates`; `buildObservation` (`observe.ts#buildObservation`) nests it under `observation.infrastructure`.
- **Scheduler/Night caller.** Notices are produced by `advanceInfrastructureNight` and weather damage; `observe-views.ts:5184-5201` merges them and includes `enablingTool` where present.
- **Persisted state and invariants.** No mutation; `AssetWatchView` rows are capped by `MAX_ASSET_WATCH_ROWS` and paused lists by `MAX_ASSET_WATCH_PAUSED_ORDERS`.
- **Observation/alert.** `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_FAILED_CULVERT`, `INFRASTRUCTURE_INSPECTION_DUE`, `FIELD_BLOCKED_BY_CULVERT`, `STRUCTURE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE` all resolve to an actionable tool: `noticeEnablingTool` (`observe-alerts.ts#noticeEnablingTool`) prefers `notice.enablingTool` then the code map (`INFRASTRUCTURE_FAILED → repair_infrastructure_asset`).
- **Ledger/NAV settlement.** None.
- **Exact symbols.** `get_infrastructure_status`, `buildObservation`, `projectInfrastructureView`, `projectAssetWatch`, `AssetWatchView`, `noticeEnablingTool`, `ASSET_WATCH_TOOL_BY_PAUSE_REASON`, `ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND`.

## Entity-specific checks

- `get_infrastructure_status` discloses condition, due day, overdue days, failed state, service factor and the next enabling tool. **source-verified**
- `buildObservation`/`projectAssetWatch` map a culvert to watch kind `ditch` (`ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND.culvert = 'ditch'`), whose healthy-row status tool is `get_infrastructure_status`; failed/overdue rows point to the repair/inspect tool. **source-verified**
- Night failure notices carry kind-specific codes with the same asset ids (`infrastructureFailureCode('culvert')`). **source-verified**
- `observe-views.ts#projectInfrastructureView` `assets` rows (`:2843-2856`) expose only id/kind/conditionPct/dueDay/failed/floodProtected stamps — no `repairCostCents`, `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor` or block details — while the status tool exposes all of them. CU-OBSERVATION-FIELD-PARITY remains open. **source-verified / historical**

## Findings

- [CU-OBSERVATION-FIELD-PARITY](findings-and-fixes.md#cu-observation-field-parity) (Low).

Back to the [pack index](README.md).
