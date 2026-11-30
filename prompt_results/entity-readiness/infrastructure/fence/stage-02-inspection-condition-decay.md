# Stage 2 — Inspection and condition decay (`fence`)

**Verdict: Fully functional.** Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**: Exposed — `inspect_infrastructure_asset` (`infrastructure.ts:187-226`), requires dispatcher `context.seed`: Pass. Executed — `inspectInfrastructureAsset` (`infrastructure-assets.ts:657-709`): Pass. Effective — risk `min(0.95, ((100−c)/100)×0.3 + overdue×0.002)`, draw `uniform(seed,'machinery',day,'infrastructure:<id>',0)`: Pass. Observed — `INSPECTION_DEFECT`/`OK`: Pass.

**Complete trace**: tool (M/A/E) → handler rejects missing seed/unknown id → engine computes overdue via `infrastructureOverdueDays` (`infrastructure-service.ts:95-107`), stamps `lastInspectedYearIndex`/`lastInspectedDay` on pass or `failed`/`failedYearIndex`/`failedDay` on a failed draw; the 15-point loss is applied at Night (`advanceInfrastructureNight:1675`), not here → year-boundary persistence via `registeredYearIndex` → invariants require paired inspection/failure dates (1586-1601) → status tool reports overdue and next tool → no cash posting; NAV moves only via the failure write-down. Exact symbols: `inspectInfrastructureAsset`, `infrastructureOverdueDays`, `uniform`, `assertInfrastructureState`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructureDueDay`, `advanceInfrastructureNight`, `lastDueNoticeYearIndex`. Theft consequence is live via `THEFT_UPLIFT_BY_ASSET.fence` and `theftExposureFactor`. No dispatcher probe, live provider, `bun test` or full suite was run.
