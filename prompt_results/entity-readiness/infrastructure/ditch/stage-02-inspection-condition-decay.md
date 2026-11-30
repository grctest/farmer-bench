# Stage 2 — Inspection and condition decay (`ditch`)

Verdict: **Fully functional**. Evidence: **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Current source symbol | Result |
|---|---|---|
| Exposed | `inspect_infrastructure_asset` (infrastructure.ts:187-226); requires `context.seed` | Pass |
| Reachable | M/A/E, status tool points overdue assets to this tool | Pass |
| Executed | `inspectInfrastructureAsset` (infrastructure-assets.ts:657-709) | Pass |
| Effective | Risk `min(0.95, ((100−c)/100)×0.3 + overdue×0.002)`; failed stamps `failedYearIndex`/`failedDay`; passed draw updates `lastInspectedDay`/`YearIndex` | Pass |
| Observed | Tool returns `INSPECTION_DEFECT` on failure with the asset record | Pass |

## Complete trace

- **Public tool/action + schema**: `inspect_infrastructure_asset` / `inspect_infrastructure`, required `assetId` (alias `asset_id`); seed comes from dispatcher context, not the caller.
- **Availability predicate**: phase M/A/E; no separate state prerequisite beyond an existing asset id.
- **Handler**: rejects missing seed with `VALIDATION_ERROR`; unknown id → `UNKNOWN_ID`.
- **Engine mutation**: `uniform(seed,'machinery',day,'infrastructure:<id>',0)`; `draw < risk` sets `failed`, `failedYearIndex`, `failedDay`; otherwise only inspection stamps. The condition penalty itself is *not* applied here — it is applied at Night (`advanceInfrastructureNight`).
- **Scheduler/Night caller**: Night failure uses the same overdue authority (`infrastructureOverdueDays`, infrastructure-service.ts:95-107), which persists across year boundaries via `registeredYearIndex`/`lastInspectedYearIndex`.
- **Persisted state/invariants**: inspection dates must be a complete pair (`assertInfrastructureState:1586-1593`); failure requires a date pair (1594-1601).
- **Observation/alert**: status tool reports `overdueDays`, `daysUntilDue`, `enablingTool`; due notices are emitted at Night (see stage 3).
- **Ledger/NAV**: no cash posting on inspection; NAV unchanged unless the seeded draw fails (then failure write-down at scoring).
- **Exact source symbols**: `inspectInfrastructureAsset`, `infrastructureOverdueDays`, `uniform`, `assertInfrastructureState`.
- **Evidence class**: source-verified; runtime not re-probed.

## Finding

None at this stage. The due-day clock advances across a year boundary because `infrastructureOverdueDays` uses `(yearIndex − origin) × 365 + day − dueDay`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructureDueDay`, `advanceInfrastructureNight`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.
