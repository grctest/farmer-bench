# Stage 2 — Inspection and condition decay (`culvert`)

Verdict **Fully functional**. Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**

| Gate | Source | Result |
|---|---|---|
| Exposed | `inspect_infrastructure_asset` (`infrastructure.ts:187-226`) needs `context.seed` | Pass |
| Executed | `inspectInfrastructureAsset` (`infrastructure-assets.ts:657-709`) | Pass |
| Effective | `min(0.95, ((100−c)/100)×0.3 + overdue×0.002)`; `uniform(seed,'machinery',day,'infrastructure:<id>',0)` | Pass |
| Observed | `INSPECTION_DEFECT`/`OK` with asset record | Pass |

**Complete trace**: tool (M/A/E, `assetId`, dispatcher seed) → handler rejects missing seed/unknown id → engine computes overdue via `infrastructureOverdueDays` (`infrastructure-service.ts:95-107`) and the risk formula; a failed draw stamps `failed`/`failedYearIndex`/`failedDay`, a pass stamps `lastInspectedYearIndex`/`lastInspectedDay`; the 15-point condition loss is *not* applied here but at Night (`advanceInfrastructureNight:1675`) → due clock persists across year boundaries via `registeredYearIndex` → invariants require paired inspection dates (1586-1593) and failure dates (1594-1601) → status tool reports `overdueDays` and next tool → no cash posting; NAV changes only through the failure write-down. Exact symbols: `inspectInfrastructureAsset`, `infrastructureOverdueDays`, `uniform`, `assertInfrastructureState`.

**Finding**: none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructureDueDay`, `advanceInfrastructureNight`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.
