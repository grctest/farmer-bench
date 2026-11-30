# Stage 10 — Failure modes and recovery (`ditch`)

Verdict: **Partially functional**. Evidence: **source-verified**.

## Evidence matrix

| Failure mode | Gate/rejection | Result |
|---|---|---|
| Overdue inspection | Night risk draw + repeating due notice | Partial (DIT-05) |
| Failed asset | `INFRASTRUCTURE_FAILED*` notices; field block | Pass (DIT-04 limits disclosure) |
| Blocked field work | `FIELD_BLOCKED_BY_<KIND>` with `repair_infrastructure_asset` | Pass |
| Lost drainage service | Tiled fields only | Partial (DIT-07) |
| Storm damage | No live caller | Fail (DIT-01) |
| Flood exposure | Live, but protection tool rejects id | Partial (DIT-03) |
| Duplicate repair | `NO_REPAIR_NEEDED` / `NO_CONSTRUCT_REMAINING` | Pass |

## Complete trace

- **Public tool/action + schema**: `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `protect_flood_assets`, `get_infrastructure_status`, work-order tools.
- **Availability predicate**: per-tool M/A/E/phase `*` gates described in stages 1-8.
- **Handler**: all failures are `code`-bearing tool results (`VALIDATION_ERROR`, `UNKNOWN_ID`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED`, `UNKNOWN_ASSET`, `NO_FLOOD`) and leave state unchanged; no destructive rollback path was found.
- **Engine mutation**: successful recovery restores condition/failed state and service factors; a rejected repair mints neither condition nor cash (the work-order branch returns before `applyInfrastructureConstruction`, and that helper no-ops when `applied === false`).
- **Scheduler/Night caller**: Night failure and flood exposure are the automatic failure sources; scheduler pauses field work with an actionable enabling tool.
- **Persisted state/invariants**: invariant hub validates failure dates and bounded values after each night close.
- **Observation/alert**: status tool is actionable; observation/notice map gaps remain (DIT-04).
- **Ledger/NAV**: successful direct repair posts the recorded cost once; failed repairs post nothing.
- **Exact source symbols**: `repair_infrastructure_asset`, `applyInfrastructureConstruction`, `inspectInfrastructureAsset`, `infrastructureFieldGate`, `protectAssetsFromFlood`.
- **Evidence class**: source-verified; runtime not re-probed.

## Findings

DIT-01, DIT-03, DIT-04, DIT-05, DIT-07 remain open. No guard path was found to mint condition or cash on rejection.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `advanceInfrastructureNight`, `observe-alerts.ts#noticeEnablingTool`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.
