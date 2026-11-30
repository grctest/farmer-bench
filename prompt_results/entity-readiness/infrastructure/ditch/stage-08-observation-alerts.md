# Stage 8 — Observation and alerts (`ditch`)

Verdict: **Partially functional** (status tool rich; observation surface incomplete). Evidence: **source-verified**.

## Evidence matrix

| Gate | Current source symbol | Result |
|---|---|---|
| Status tool | `get_infrastructure_status` (`infrastructure.ts:335-387`) exposes condition, dueDay, overdueDays, failed, serviceFactor, enabling tool, blocking gate | Pass |
| Observation projection | `projectInfrastructureView` (`observe-views.ts:1270-1369`) has no asset array | Fail (DIT-04) |
| Notice enabling tools | `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:2214-2316`) lacks due and kind-specific codes | Fail (DIT-04) |
| Due notice cadence | `advanceInfrastructureNight` (1707-1743) | Fail (DIT-05) |

## Complete trace

- **Public tool/action + schema**: `get_infrastructure_status` (phase `*`), `get_observation`, `get_notices`.
- **Availability predicate**: status tool always callable; observation built on every tick from state.
- **Handler**: status maps each asset to a row with `enablingTool` chosen from failed/overdue state; observation maps notices through `noticeEnablingTool(notice.code)` only (`observe-views.ts:2760`), ignoring the `enablingTool` field stored on notices.
- **Engine mutation**: none (read-only), apart from notice emission at Night.
- **Scheduler/Night caller**: Night failure emits notices; `buildObservation` consumes them.
- **Persisted state/invariants**: notices are validated by the hub; `uniqueNoticeId` gives new ids per night.
- **Observation/alert**: due date visible in status tool but not in the observation's infrastructure view; `INFRASTRUCTURE_INSPECTION_DUE` and `INFRASTRUCTURE_FAILED_DITCH` resolve to `undefined` enabling tools.
- **Ledger/NAV**: none.
- **Exact source symbols**: `get_infrastructure_status`, `projectInfrastructureView`, `NOTICE_TOOL_BY_CODE`, `noticeEnablingTool`, `buildObservation`.
- **Evidence class**: source-verified; runtime not re-probed.

## Findings

DIT-04 (Medium), DIT-05 (Medium), both open. Hidden due dates are agent friction; the status tool alone does not repair the observation gap.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — enabling tools are honoured, but projectInfrastructureView still has no assets array**. Current authority/authorities: `observe-views.ts notice.enablingTool`, `projectInfrastructureView (no assets array)`. The prior "no enabling tool" leg is closed by `notice.enablingTool`; only the assets-array projection remains. No dispatcher probe, live provider, `bun test` or full suite was run.
