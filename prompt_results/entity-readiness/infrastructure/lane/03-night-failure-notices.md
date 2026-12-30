# 03 — Night failure and notices

## Scope

Verify `advanceInfrastructureNight` (called from `automation.ts`) applies the 0.2 risk formula to uninspected overdue assets, applies the −15 loss, and emits `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` notices with the failed id and repair tool.

## Evidence matrix

| Gate | Public tool / engine caller | Mutation | Persisted state + invariants | Observation / alert | Ledger | Status | Evidence |
|---|---|---|---|---|---|---|---|
| Exposed | Night caller `automation.ts#runNightAutomations` line 574 → `advanceInfrastructureNight(state, clock, seed)` | — | — | — | — | **pass** | source-verified |
| Executed (risk) | risk `min(0.9, ((100 − condition)/100)×0.2 + overdueDays×0.002)` | line 3400 | `failed`, `failedYearIndex`, `failedDay`, `conditionPct − 15` (line 3415) | — | — | **pass** | source-verified |
| Executed (guard) | skips already-failed, already-inspected-this-year, and `clock.day < dueDay` | lines 3391–3394 | — | — | — | **pass** | source-verified |
| Notice — failure | `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_<KIND>` | `notices[]` at lines 3505–3536 | `lastFailureNoticeYearIndex` prevents repeat same-year | `failedAssetIds: [id]`, `enablingTool: 'repair_infrastructure_asset'` | — | **pass** | source-verified |
| Notice — due | `INFRASTRUCTURE_INSPECTION_DUE` | same block | `lastDueNoticeYearIndex` prevents repeat same-year | `enablingTool: 'inspect_infrastructure_asset'` | — | **pass** | source-verified |
| Notice → state | due notice writes `lastDueNoticeYearIndex`; failure writes `lastFailureNoticeYearIndex` | lines 3424–3455 | state changes with the notice (not notice-only) | — | — | **pass** | source-verified |
| Downstream | `applyStorageNightTail` gets `newlyFailedDrainageFieldIds` for runoff stamps | lines 3547–3549 | runoff stamps bounded | — | no cash | **pass** | source-verified |
| Cross-year clock | same `infrastructureOverdueDays` | — | — | `overdueDays` inflated at year boundary | — | **FAIL** — LANE-01 | source-verified |

## Trace

1. `runNightAutomations` (automation system, Night phase) calls `advanceInfrastructureNight(state, clock, seed)` first, before drainage/waste/power night steps.
2. For every non-failed, not-already-inspected-this-year asset with `clock.day >= dueDay`, the Night pass computes `risk = min(0.9, ((100−condition)/100)*0.2 + overdue*0.002)` and draws `uniform(seed,'machinery',clock.day,\`infrastructure-night:${yearIndex}:${assetId}\`,0)` (this draw *is* year-scoped, unlike the inspection draw).
3. On failure it stamps `failed/failedYearIndex/failedDay` and applies `conditionPct = max(0, condition − 15)`.
4. It selects due-notice candidates (not failed, `lastInspectedYearIndex !== clock.yearIndex`, day ≥ dueDay, no due stamp this year), stamps `lastDueNoticeYearIndex`, and selects failure-notice candidates (failed, no failure stamp this year), stamping `lastFailureNoticeYearIndex`.
5. It emits one notice per flagged asset: `INFRASTRUCTURE_INSPECTION_DUE` (enabling tool `inspect_infrastructure_asset`) or `INFRASTRUCTURE_FAILED` (enabling tool `repair_infrastructure_asset`, `failedAssetIds: [id]`), plus a kind-specific `INFRASTRUCTURE_FAILED_LANE` notice for a lane.
6. Downstream: `applyStorageNightTail` receives the newly failed drainage field ids (lane is a `DRAINAGE_ASSET_KINDS` member), `applyPumpDependentOrderExposure` runs after.
7. Observe: the notices flow into `buildObservation` (`notices`/`allAlerts`) and `observe-alerts.ts#noticeEnablingTool` maps `INFRASTRUCTURE_FAILED` → `repair_infrastructure_asset`; `INFRASTRUCTURE_FAILED` is in `HIGH_SEVERITY_NOTICE_CODES`.

## Findings

- **LANE-01 (High):** the Night failure risk inherits the 365-day-inflated overdue value, so on the due day after a previous-year inspection a pristine lane rolls at ~0.73.
- Notices are live, non-duplicated per year, and always accompanied by a state change (no finding).

## Verdict

- **Partially functional** — the Night pass and notices are complete; the shared overdue clock makes the risk materially wrong after the first year.
- Evidence class: `source-verified`; `runtime-probed`: none.
