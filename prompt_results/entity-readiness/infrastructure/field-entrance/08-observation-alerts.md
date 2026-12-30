# 8. Observation and alerts

## Scope

Verify `get_infrastructure_status`, `buildObservation` and the inspection/failure
alerts disclose each field_entrance's condition, due day, overdue days and failed
state, and the next enabling tool (`inspect_infrastructure_asset`,
`repair_infrastructure_asset`, a `construct` work order); hidden due dates are
agent friction.

## Verdict

**Partially functional.** `get_infrastructure_status` exposes condition, due
day, overdue days, failed state, service factor, service availability, the field
block gate and the next enabling tool. `buildObservation` adds an `assetWatch`
row with `dueDay`, `overdueDays`, `daysUntilDue`, `serviceState`,
`enablingTool`, `repairCostCents`, `stormDamagePct`, `floodExposed` and paused
work orders, plus an `infrastructure.assets` row. Night emits
`INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_FAILED_FIELD_ENTRANCE` and
`INFRASTRUCTURE_INSPECTION_DUE` alerts that carry `enablingTool`. Three gaps:
`get_infrastructure_status.daysUntilDue` is not year-aware (FE-09); the
`infrastructure.assets` observation slice omits overdue/repair/enabling fields
(FE-14); and `assetWatch` is only useful if the agent reads the observation
object rather than the status tool (both are public).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Status tool covers fields | pass | source-verified | `get_infrastructure_status` (`registry/infrastructure.ts` 446–500): spreads `conditionPct`, `dueDay`, `failed`, `repairCostCents`; adds `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable`, `blockingCode`/`failedAssetIds`/`failedKinds`/`scope` |
| Enabling tool logic | pass | source-verified | failed → `repair_infrastructure_asset`; overdue → `inspect_infrastructure_asset`; healthy → `null`; blocked field overrides with the gate's `enablingTool` |
| Status countdown | **fail** | source-verified | `daysUntilDue: Math.max(0, asset.dueDay − state.clock.day)` is day-of-year arithmetic and clamps overdue to 0 (FE-09) |
| Observation asset watch | pass | source-verified | `projectAssetWatch` (`observe-views.ts` 3644–3860) emits one row per asset with `condition`, `serviceState`, `dueDay`, `overdueDays`, `daysUntilDue` (year-aware helper), `lastInspected*`, `repairCostCents`, `stormDamagePct`, `floodExposed`, `affects: ['field_access']`, `enablingTool` |
| Observation infrastructure slice | partial | source-verified | `projectInfrastructureView` (`observe-views.ts` 4099–4116) emits `id`, `kind`, `conditionPct`, `dueDay`, `daysUntilDue`, `failed`, flood fields — no `overdueDays`/`repairCostCents`/`enablingTool` (FE-14) |
| Observation wiring | pass | source-verified | `buildObservation` includes `infrastructure: infrastructureView` (`observe.ts` ~6488) and `assetWatch: projectAssetWatch(state)` (`observe-views.ts` 4000) |
| Night failure alert | pass | source-verified | `advanceInfrastructureNight` emits `INFRASTRUCTURE_FAILED` with `failedAssetIds`, `enablingTool: 'repair_infrastructure_asset'`, and `INFRASTRUCTURE_FAILED_FIELD_ENTRANCE` |
| Night due alert | pass | source-verified | emits `INFRASTRUCTURE_INSPECTION_DUE` with `enablingTool: 'inspect_infrastructure_asset'`; once per asset/year via `lastDueNoticeYearIndex` |
| Notice tool resolution | pass | source-verified | notice carries explicit `enablingTool`; `noticeEnablingTool` also maps `INFRASTRUCTURE_FAILED` to `repair_infrastructure_asset` (`observe-alerts.ts` 5609); `INFRASTRUCTURE_INSPECTION_DUE` relies on its explicit field (not in the map) |
| Block alert | pass | source-verified | active-order pause emits `FIELD_BLOCKED_BY_FIELD_ENTRANCE` with `enablingTool`; `assetWatch` marks the row `blocked` with the reason |
| No hidden due date | partial | source-verified | due day and overdue days are in the status tool and `assetWatch`, but not in the `infrastructure.assets` slice; queued blocked orders are silent (FE-07) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tools | `get_infrastructure_status` (phase `*`, order 59.94), `get_drainage_status` (phase `*`, order 60.01), observation via `buildObservation` | source-verified |
| Engine projections | `infrastructureOverdueDays`, `infrastructureDaysUntilDue`, `infrastructureKindFactor`, `infrastructureFieldGate`; `projectAssetWatch`, `projectInfrastructureView` | source-verified |
| Night alerts | `advanceInfrastructureNight` notices (stage 03); `STRUCTURE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE`, `INFRASTRUCTURE_CONSTRUCTED` | source-verified |
| Persisted state | asset fields drive every read; no derived cache is trusted | source-verified |
| Ledger/NAV | none here; observation is read-only | source-verified |
| Exact source symbols | `get_infrastructure_status`, `projectAssetWatch`, `projectInfrastructureView`, `buildObservation`, `noticeEnablingTool`, `infrastructureOverdueDays`, `infrastructureDaysUntilDue` | source-verified |

## Notes

- `assetWatch` rows are capped at `MAX_ASSET_WATCH_ROWS = 48`; an inventory of
  up to 100 assets would drop rows beyond 48, sorted by `serviceState` then
  `assetId` (blocked first), so a field_entrance can in principle be truncated
  on a very full farm. This is a bounded-projection trade-off, not a separate
  finding.
- The `gates` slice only includes `kind === 'gate'`; a `field_entrance` is not a
  gate row, it is an `entrance` asset-watch row and an `infrastructure.assets`
  row.

## Evidence class

`source-verified`. No runtime probe was run.
