# 8. Observation and alerts

## Scope

Verify `get_infrastructure_status`, `buildObservation` and the
inspection/failure alerts disclose each fence's condition, due day, overdue
days and failed state, and the next enabling tool (`inspect_infrastructure_asset`,
`repair_infrastructure_asset`, a `construct` work order); hidden due dates are
agent friction.

## Verdict

**Partially functional.** Both surfaces disclose a fence's condition, due day,
failed state, overdue days and the next enabling tool, and every
inspection/failure notice carries `enablingTool`. The `assetWatch` row is the
most complete single view (condition, `serviceState`, `overdueDays`,
`daysUntilDue`, `enablingTool`, `affects:['theft']`, `stormDamagePct`,
`repairCostCents`). Defects: the status tool's own `daysUntilDue` is a naive
`max(0, dueDay - day)` that is not year-aware and disagrees with its
`overdueDays` (FENCE-08), and the `observation.infrastructure.assets` rows omit
`overdueDays`, `enablingTool` and `repairCostCents` that the status tool
publishes.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Status tool | pass | source-verified | `get_infrastructure_status` (`registry/infrastructure.ts` 446–501), phase `*`; spreads asset fields plus `overdueDays` (year-aware), `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable` |
| Status enabling tool | pass | source-verified | `failed ? 'repair_infrastructure_asset' : overdue > 0 ? 'inspect_infrastructure_asset' : null` |
| Status due countdown | **fail** | source-verified | `daysUntilDue: Math.max(0, asset.dueDay - state.clock.day)` (line 460) vs. the year-aware `infrastructureDaysUntilDue` used by `assetWatch` (FENCE-08) |
| Observation assets | partial | source-verified | `observe-views.ts` 4098–4123: `id, kind, conditionPct, dueDay, daysUntilDue (year-aware), failed, floodProtected`; no `overdueDays`/`enablingTool`/`repairCostCents` |
| Asset watch | pass | source-verified | `projectAssetWatch` (`observe-views.ts` 3644–3740) adds `serviceState`, `enablingTool`, `affects`, `overdueDays`, `daysUntilDue`, `stormDamagePct`, `repairCostCents`, `servesFieldIds`; capped at `MAX_ASSET_WATCH_ROWS = 48` |
| Perimeter view | pass | source-verified | `observation.infrastructure.perimeter`: `fenceUpliftPct`, `failedAssetIds`, `theftExposureFactor` (`observe-views.ts` 4147–4156) |
| Failure notice | pass | source-verified | `INFRASTRUCTURE_FAILED` (`failedAssetIds`, `enablingTool:'repair_infrastructure_asset'`), `INFRASTRUCTURE_FAILED_FENCE`, high severity for the generic code |
| Due notice | pass | source-verified | `INFRASTRUCTURE_INSPECTION_DUE` (`enablingTool:'inspect_infrastructure_asset'`) |
| Construct path hint | partial | source-verified | status/notices only point at `repair_infrastructure_asset`; nothing advertises `start_work_order operation=construct` or that a `construct`-capable machine is required (FENCE-06) |
| Prompt/notice rendering | pass | source-verified | `noticeEnablingTool` attaches the tool (explicit field first, map fallback), provider prompt pushes actionables (`providers/prompt.ts` 362) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `get_infrastructure_status` (`operations`, action `get_infrastructure`, phase `*`, order 59.94); `get_observation` (order 0) embeds `infrastructure`; `get_security_status` embeds `perimeter` | source-verified |
| Exact schema | read-only fallback schemas (no required args); status returns an array of enriched asset rows | source-verified |
| Availability predicate | phase `*`, no prerequisite/`available` gate | source-verified |
| Dispatcher | read-only -> no round charge, allowed at Night (`isReadOnlyTool`) | source-verified |
| Handler | `registry/infrastructure.ts` 446–501; `buildObservation` (`observe.ts` 5509) → `projectInfrastructureView` (`observe-views.ts` 3981) | source-verified |
| Engine mutation | none (read-only) | source-verified |
| Scheduler/Night caller | n/a; observation is rebuilt per phase | source-verified |
| Persisted state & invariants | reads only; `assertInfrastructureState` does not bound the status row count (assets ≤ 100) | source-verified |
| Observation/alert | `observation.infrastructure.assets`, `.assetWatch`, `.gates` (gate kind only), `.perimeter`, and `notices` with `enablingTool` | source-verified |
| Ledger/NAV settlement | no settlement from a read; NAV breakdown available through `get_nav_breakdown` | source-verified |
| Exact source symbols | `get_infrastructure_status`, `projectAssetWatch`, `projectInfrastructureView`, `infrastructureOverdueDays`, `infrastructureDaysUntilDue`, `noticeEnablingTool` | source-verified |

## Notes

- A fence is absent from `observation.infrastructure.gates` (that array filters
  `kind === 'gate'`), so the security desk's gate table shows no fence row; it
  appears in `assetWatch` (watch kind `gate`) and `assets`.
- `assetWatch` is capped at 48 rows; the `assets` array carries all assets but
  fewer fields. Together they cover every field, at the cost of two reads.
