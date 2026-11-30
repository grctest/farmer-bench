# Stage 3 — Night failure and notices (`ditch`)

Verdict: **Partially functional** (failure itself live; due notice repeats nightly). Evidence: **source-verified**.

## Evidence matrix

| Gate | Current source symbol | Result |
|---|---|---|
| Exposed | No dedicated tool; Night system `automation.ts:22,385` | Pass (Night-only) |
| Executed | `advanceInfrastructureNight` (infrastructure-assets.ts:1644-1746) | Pass |
| Effective | Risk `min(0.9, ((100−c)/100)×0.2 + overdueDays×0.002)`; loss `max(0, c−15)` | Pass |
| Observable | `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_FAILED_DITCH`, `INFRASTRUCTURE_INSPECTION_DUE` notices | Partial (DIT-04, DIT-05) |

## Complete trace

- **Public tool/action + schema**: none (Night-only); agent observes via `get_observation`/`get_infrastructure_status`.
- **Availability predicate**: runs whenever the seam exists and has assets (`infrastructure-assets.ts:1649-1650`).
- **Handler**: N/A; engine Night pass.
- **Engine mutation**: for uninspected overdue assets with a non-empty seed, seeded `machinery` draw `infrastructure-night:<year>:<id>`; on failure sets `failed`, `failedYearIndex`, `failedDay` and reduces `conditionPct` by 15 (floor 0).
- **Scheduler/Night caller**: `automation.ts#runNightAutomations` line 385; one call per night tick.
- **Persisted state/invariants**: `assertInfrastructureState` validates failure dates; `applyInfrastructureServiceDerates` propagates drainage factor changes on mutation.
- **Observation/alert**: notice ids via `uniqueNoticeId`; failure notices carry `failedAssetIds` and `enablingTool:'repair_infrastructure_asset'` in state, but `buildObservation` derives enabling tools only from `NOTICE_TOOL_BY_CODE` (DIT-04). Due notices are re-emitted every night from day 90 (DIT-05).
- **Ledger/NAV**: no direct cash posting; failed asset reduces NAV through `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (stage 9).
- **Exact source symbols**: `advanceInfrastructureNight`, `infrastructureOverdueDays`, `uniqueNoticeId`, `infrastructureFailureCode`.
- **Evidence class**: source-verified; runtime not re-probed.

## Findings

DIT-04 (Medium, observation enabling tools), DIT-05 (Medium, repeated due notice). Both re-derived from current source; open.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `advanceInfrastructureNight`, `observe-alerts.ts#noticeEnablingTool`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.
