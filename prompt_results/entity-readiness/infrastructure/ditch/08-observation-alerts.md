# 8. Observation and alerts

## Scope

`get_infrastructure_status`, `buildObservation` and the inspection/failure
alerts must disclose each ditch's condition, due day, overdue days and failed
state, and the next enabling tool (`inspect_infrastructure_asset`,
`repair_infrastructure_asset`, a `construct` work order). A hidden due date is
agent friction.

## Verdict

**Passes with caveats.** The status read, the observation asset row and the
asset-watch row all disclose condition/due/failed, and the watch row adds the
enabling tool. The `get_infrastructure_status.daysUntilDue` field is not
year-aware and can contradict `overdueDays`
([DITCH-07](findings-and-fixes.md)); the observation `assets` row omits
`overdueDays`/`repairCostCents`/`serviceFactor` that the watch row has
([DITCH-14](findings-and-fixes.md)).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| `get_infrastructure_status` | pass | source-verified | `tools/registry/infrastructure.ts` 446–500; phase `*`; read; returns the asset plus `overdueDays` (year-aware), `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable`, `waterServiceAvailable` (pump/well only), and blocking fields for field-bound assets |
| Observation asset row | pass (partial fields) | source-verified | `observe-views.ts#projectInfrastructureView` (3976, `assets` ~4090): `id`, `kind`, `conditionPct`, `dueDay`, `daysUntilDue` (year-aware), `failed`, `floodProtected` (+ stamps) |
| Observation asset watch | pass | source-verified | `observe-views.ts#projectAssetWatch` (3629+): serviceState, affects [`field_access`,`drainage`], `enablingTool`, `dueDay`, `overdueDays`, `daysUntilDue`, `lastInspected*`, `stormDamagePct`, `repairCostCents`; row kind `ditch` via `ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND` |
| Failure alert | pass | source-verified | `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_DITCH` with `failedAssetIds`, `enablingTool:'repair_infrastructure_asset'` |
| Inspection-due alert | pass | source-verified | `INFRASTRUCTURE_INSPECTION_DUE` with `enablingTool:'inspect_infrastructure_asset'`; emitted once per asset per year (`lastDueNoticeYearIndex`) |
| Notice → alert mapping | pass | source-verified | `observe-views.ts` uses `noticeEnablingTool(notice)` which prefers `notice.enablingTool`; `NOTICE_TOOL_BY_CODE.INFRASTRUCTURE_FAILED` maps to repair |
| `buildObservation` wiring | pass | source-verified | `observe.ts` line 448 `infrastructure` → `projectInfrastructureView`; line 6488 `infrastructure: infrastructureView` |
| `daysUntilDue` correctness | **fail** | source-verified | `get_infrastructure_status` uses `Math.max(0, asset.dueDay − clock.day)` (not year-aware) — DITCH-07 |
| Next enabling tool | pass | source-verified | failed → `repair_infrastructure_asset`; overdue → `inspect_infrastructure_asset`; healthy → `null` (status) / watch status tool (`get_infrastructure_status`) |
| `construct` next step discoverable | partial | source-verified | `repair_infrastructure_asset` description mentions the work-order id; no notice names a construct order when a ditch is damaged but not failed — DITCH-02 |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public read tools | `get_infrastructure_status` (phase `*`), `get_observation` (phase `*`), `get_notices` (phase `*`), `get_drainage_status` (phase `*`) | source-verified |
| Handler/engine | status handler reads state; observation via `engine/observe.ts#buildObservation` → `observe-views.ts#projectInfrastructureView` / `#projectAssetWatch` | source-verified |
| Persisted truth read | `extendedSystems.infrastructure.assets`, `state.notices`, `state.workOrders` (paused reasons) | source-verified |
| Invariants | `assertInfrastructureState` ensures the fields the reads disclose are well-formed (pairing of dates, due day bounds) | source-verified |
| Alerts | `observe-alerts.ts` `noticeSeverity` (failure = high, due = low); `NOTICE_TOOL_BY_CODE` | source-verified |
| Ledger/NAV | not applicable to reads (read-only) | source-verified |
| Exact source symbols | `get_infrastructure_status`, `buildObservation`, `projectInfrastructureView`, `projectAssetWatch`, `ASSET_WATCH_AFFECTS_BY_KIND`, `noticeEnablingTool`, `NOTICE_TOOL_BY_CODE` | source-verified |

## What the agent sees, by state

| State | `get_infrastructure_status` | `assetWatch` | Notice |
|---|---|---|---|
| Healthy, not due | `failed:false`, `conditionPct`, `dueDay`, `overdueDays:0`, `enablingTool:null` | `serviceState:'ok'`, `enablingTool:'get_infrastructure_status'` | none |
| Due, uninspected | `overdueDays:0`, `enablingTool:'inspect_infrastructure_asset'` | `enablingTool:'inspect_infrastructure_asset'` | `INFRASTRUCTURE_INSPECTION_DUE` (once/year) |
| Overdue | `overdueDays>0`, `enablingTool:'inspect_infrastructure_asset'` | same | re-emitted next year if still uninspected |
| Failed | `failed:true`, `enablingTool:'repair_infrastructure_asset'`, `blockingCode` when field-bound | `serviceState:'blocked'`, `affects:[field_access,drainage]`, repair tool | `INFRASTRUCTURE_FAILED` (+ kind-specific), high severity |
| Damaged (not failed) | condition < 100, `failed:false`, `enablingTool:null` | `serviceState:'degraded'`, `repair_infrastructure_asset` | none (storm notice if event-driven) |

## Evidence class

`source-verified`. No runtime probe was run.

