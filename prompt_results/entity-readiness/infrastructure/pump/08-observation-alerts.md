# 8. Observation and alerts

## Scope

Verify `get_infrastructure_status`, `buildObservation` and the
inspection/failure alerts disclose each pump's condition, due day, overdue days
and failed state, and the next enabling tool (`inspect_infrastructure_asset`,
`repair_infrastructure_asset`, a `construct` work order); hidden due dates are
agent friction.

## Verdict

**Partially functional.** `get_infrastructure_status` exposes condition, due
day, overdue days, failed, service factor and enabling tool; the observation
carries the same asset rows plus the unified `assetWatch` with
`overdueDays`/`enablingTool`; due and failure notices carry enabling tools.
Defects: the status tool's `daysUntilDue` is naive and clamps to 0 (PUMP-07);
the observation `assets` rows omit `overdueDays`/`repairCostCents`; a healthy
pump watch row points at `get_water_status`, which exposes no pump state
(PUMP-09).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| `get_infrastructure_status` rows | pass | source-verified | spreads the asset + `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable`, `waterServiceAvailable` (`registry/infrastructure.ts` 446–501) |
| `enablingTool` selection | pass | source-verified | failed → `repair_infrastructure_asset`; overdue → `inspect_infrastructure_asset`; else `null` (458–463) |
| Status countdown | **fail** | source-verified | `daysUntilDue: Math.max(0, asset.dueDay - state.clock.day)` is naive (459) (PUMP-07) |
| `buildObservation` asset rows | partial | source-verified | `observation.infrastructure.assets` exposes `id`, `kind`, `conditionPct`, `dueDay`, `daysUntilDue`, `failed`, `floodProtected` (`observe-views.ts` 4099–4110); omits `overdueDays`, `repairCostCents`, `enablingTool` |
| `assetWatch` row | pass | source-verified | `projectAssetWatch` publishes kind/condition/serviceState/enablingTool/affects/dueDay/overdueDays/daysUntilDue/repairCostCents (`observe-views.ts` 3644–3820) |
| Healthy pump status target | **fail** | source-verified | `STATUS_TOOL_BY_WATCH_KIND.pump = 'get_water_status'` (`observe-views.ts` 3610–3619); that tool exposes no pump condition/due/status (PUMP-09) |
| Due notice | pass | source-verified | `advanceInfrastructureNight` emits `INFRASTRUCTURE_INSPECTION_DUE` with `enablingTool: 'inspect_infrastructure_asset'` (3495–3510) |
| Failure notice | pass | source-verified | `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_PUMP` with `failedAssetIds` and `enablingTool: 'repair_infrastructure_asset'` (3511–3542) |
| Notice → alert tool mapping | pass | source-verified | `noticeEnablingTool` preserves `notice.enablingTool` (`observe-alerts.ts` 5927–5950); actionable notices retain it (`observe-views.ts` 7749–7768) |
| Overdue state visible | pass | source-verified | `assetWatch.overdueDays` and `get_infrastructure_status.overdueDays` are both populated |
| Hidden due date | none | source-verified | due day appears in asset rows and asset watch; due notice is pushed |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `get_infrastructure_status` (phase `*`, order 59.94), `get_observation` (infrastructure view), notices/opportunities | source-verified |
| Exact schema | read-only, generated identity/fallback schema | source-verified |
| Availability predicate | phase `*`; no prerequisite | source-verified |
| Dispatcher | status handler is read-only; observation is built by the tick system and by `get_observation` | source-verified |
| Handler | `registry/infrastructure.ts` 446–501; `observe.ts#buildObservation` (5509, infrastructure at 6488) → `observe-views.ts#projectInfrastructureView` (6968) | source-verified |
| Engine mutation | none (read-only) | source-verified |
| Scheduler/Night caller | `advanceInfrastructureNight` writes notices; `observation` tick system rebuilds the view | source-verified |
| Persisted state & invariants | reads `extendedSystems.infrastructure.assets` and `state.notices`; no write | source-verified |
| Observation/alert | `assets`, `assetWatch`, `notices` with enabling tools; `INFRASTRUCTURE_INSPECTION_DUE`/`INFRASTRUCTURE_FAILED*` | source-verified |
| Ledger/NAV settlement | not applicable (read-only) | source-verified |
| Exact source symbols | `buildObservation`, `projectAssetWatch`, `projectInfrastructureView`, `infrastructureOverdueDays`, `infrastructureDaysUntilDue` | source-verified |

## Notes

- `observation.infrastructure.assets` uses the year-aware
  `infrastructureDaysUntilDue`, while `get_infrastructure_status` uses the naive
  day-of-year subtraction — the two readouts disagree (PUMP-07).
- The `construct` enabling path is not discoverable from the pump row; the
  watch row's `enablingTool` names `repair_infrastructure_asset` /
  `inspect_infrastructure_asset` only.

