# Stage 3 — Night failure and notices (`fence`)

**Verdict: Partially functional** (failure live; notices incomplete). Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**: Night caller — `automation.ts:22,385` → `advanceInfrastructureNight` (`infrastructure-assets.ts:1644-1746`): Pass. Effective — risk `min(0.9, ((100−c)/100)×0.2 + overdue×0.002)`, loss `max(0,c−15)`: Pass. Observable — `INFRASTRUCTURE_FAILED*`/`INFRASTRUCTURE_INSPECTION_DUE`: Partial (FEN-04/05).

**Complete trace**: no public tool (Night-only) → engine draws seed `machinery`/`infrastructure-night:<year>:<id>` for uninspected overdue assets, stamps failure and reduces condition by 15 → `assertInfrastructureState` validates failure dates → notices via `uniqueNoticeId` carry `failedAssetIds`/`enablingTool` in state, but `buildObservation` resolves only `NOTICE_TOOL_BY_CODE` (`observe-views.ts:2760`), missing `INFRASTRUCTURE_INSPECTION_DUE` and `INFRASTRUCTURE_FAILED_FENCE` → due notice repeats nightly from day 140 → no cash posting; NAV reduced once via the live pricer; theft exposure rises via the live `theftExposureFactor`. Exact symbols: `advanceInfrastructureNight`, `infrastructureFailureCode`, `uniqueNoticeId`, `noticeEnablingTool`.

**Findings**: FEN-04, FEN-05 (Medium each).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `advanceInfrastructureNight`, `observe-alerts.ts#noticeEnablingTool`, `lastDueNoticeYearIndex`. Theft consequence is live via `THEFT_UPLIFT_BY_ASSET.fence` and `theftExposureFactor`. No dispatcher probe, live provider, `bun test` or full suite was run.
