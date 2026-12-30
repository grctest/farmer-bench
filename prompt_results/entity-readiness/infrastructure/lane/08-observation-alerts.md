# 08 — Observation and alerts

## Scope

Verify `get_infrastructure_status`, `buildObservation` and the inspection/failure alerts disclose the lane's condition, due day, overdue days and failed state, plus the next enabling tool.

## Evidence matrix

| Surface | Fields | Enabling tool | Status | Evidence |
|---|---|---|---|---|
| `get_infrastructure_status` (phase `*`) | row spreads the full asset (`conditionPct`, `dueDay`, `failed`, `lastInspected*`, `registeredYearIndex`) plus `overdueDays`, `daysUntilDue`, `serviceFactor`, `serviceAvailable`, optional `blockingCode`/`failedAssetIds`/`failedKinds`/`scope` | `repair_infrastructure_asset` (failed) / `inspect_infrastructure_asset` (overdue) / `null` otherwise | **pass** (two Low caveats: `daysUntilDue` not year-aware LANE-06; `enablingTool` null for worn non-failed LANE-11) | source-verified |
| `buildObservation` → `infrastructure.assetWatch` (via `projectAssetWatch`) | `assetId`, `kind`, `condition`, `serviceState`, `dueDay`, `overdueDays`, `daysUntilDue`, `lastInspected*`, `floodProtected*`, `stormDamagePct`, `repairCostCents` | failed → repair, overdue → inspect, degraded → repair, ok → `get_infrastructure_status` | **pass** | source-verified |
| `buildObservation` → `infrastructure.assets` | `id`, `kind`, `conditionPct`, `dueDay`, `daysUntilDue`, `failed`, `floodProtected*` | — | **partial** — no `overdueDays`/`serviceFactor`/`enablingTool` (LANE-14) | source-verified |
| Notices / alerts | `INFRASTRUCTURE_INSPECTION_DUE`, `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_FAILED_LANE` | each carries `enablingTool`; `observe-alerts.ts#noticeEnablingTool` maps `INFRASTRUCTURE_FAILED` → repair; `INFRASTRUCTURE_FAILED` is high severity | **pass** | source-verified |
| Field gate | `get_infrastructure_status` includes `blockingCode: FIELD_BLOCKED_BY_LANE`, failed ids/kinds, scope, enabling tool | yes | **pass** | source-verified |

## Trace

1. `buildObservation` calls `projectInfrastructureView` (`observe-views.ts` line 3976), which builds `assetWatch` from `projectAssetWatch` and the flat `assets` array.
2. `projectAssetWatch` maps each infrastructure asset to its watch kind (`lane` → `lane`), `serviceState` from `infrastructureKindFactor`, `overdueDays` from `infrastructureOverdueDays`, `daysUntilDue` from `infrastructureDaysUntilDue`, and the enabling tool by failed > overdue > degraded > healthy.
3. `get_infrastructure_status` computes the same values; the tool row and watch row agree except where `daysUntilDue` differs (LANE-06) and where the flat observation rows omit fields (LANE-14).
4. Notices are created in `advanceInfrastructureNight` with `failedAssetIds` and `enablingTool` on each; `observe-alerts.ts` maps `INFRASTRUCTURE_FAILED` (and `STRUCTURE_STORM_DAMAGE`/`FLOOD_ASSET_DAMAGE` to repair/protect) for the notice stream.
5. There is no dedicated `infrastructureAlerts` helper beyond the notice stream and the asset watch; the due/failed disclosure relies on those two and the status tool.

## Findings

- **LANE-06 (Medium):** status `daysUntilDue` is not year-aware and contradicts `overdueDays`.
- **LANE-11 (Low):** worn non-failed lane returns `enablingTool: null`.
- **LANE-14 (Low):** flat observation rows omit overdue/service fields.
- **LANE-15 (Low):** watch `affects` omits `drainage`.

## Verdict

- **Partially functional** — due date, overdue days, failed state and enabling tools are all disclosed somewhere, but the primary observation rows are incomplete and the status read contradicts itself across a year boundary.
- Evidence class: `source-verified`; `runtime-probed`: none.
