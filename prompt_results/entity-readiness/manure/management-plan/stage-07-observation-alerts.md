# Stage 7 — Observation and alerts — MMP compliance

Verdict: **Partially functional**. All evidence **source-verified** against current `src/`.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Observation | `buildObservation` composes `observationViews`; `observe-views.ts:2679` appends `...manureAlerts(state)` so fill/turn/cure/cadence alerts reach the agent. | source-verified |
| Alerts | `manureAlerts` (`manure-storage.ts:1033-1120`) emits `manure:full:<id>`, `manure:unsafe_freeboard:<id>`, `manure:reconciliation`, `manure:mmp_overdue` (enabling tool `file_report`, `:1088-1095`), `manure:cured`, `manure:turn_due`, each with severity and enabling tool. | source-verified |
| Cadence | `mmpCadenceView` (`:1139-1212`) computes `annualUpdateDue`, `overdueYears`, `overduePenaltyCents` from stored filing years and `MMP_PENALTY_PREFIX` markers; penalty uses `MMP_LATE_PENALTY_PCT = 0.1` (`:1173-1176`). | source-verified |
| Notices | `wasteCollectionDue`, `deadStockDeadlineHours` and `noticeEnablingTool` disclose deadlines and next tools; review codes mapped (M-01 fixed). | source-verified |
| Gap | No field-scout surface reads the facility seam (M-04); `manage_manure action:status` remains the only direct facility read. | source-verified |
| Recoverable | Alerts publish specific enabling tools; no hidden deadline. | source-verified |

## Findings touching this stage

- **M-04 (Medium, open)** — no field-scout read of the facility seam.

### Now fixed

- **M-01 (was High):** `observe-alerts.ts:2310-2311` maps both review codes to `file_report`.

## Source anchors

`observe-views.ts:2679`; `manure-storage.ts#manureAlerts`, `#mmpCadenceView`; `observe-alerts.ts#noticeEnablingTool`.

Persona/evidence: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — M-04 no scout_field facility read**. Current authority/authorities: `tools/registry/manure-storage.ts action:status`, `observe-alerts.ts (scout_field gap)`. No dispatcher probe, live provider, `bun test` or full suite was run.
