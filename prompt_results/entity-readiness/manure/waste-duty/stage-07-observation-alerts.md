# Stage 7 — Observation and alerts — Waste duty

Verdict: **Partially functional**. All evidence **source-verified** against current `src/`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Observation | `buildObservation` composes `observationViews`; `observe-views.ts:2679` appends `...manureAlerts(state)`. | source-verified |
| Alerts | `manureAlerts` (`manure-storage.ts:1033-1120`) emits fill/freeboard/reconciliation/mmp-overdue/cured/turn-due with severity and enabling tool. | source-verified |
| Cadence | `mmpCadenceView` (`:1139-1212`) computes due/overdue years and `overduePenaltyCents` from `MMP_LATE_PENALTY_PCT = 0.1` (`:1173-1176`). | source-verified |
| Notices | `wasteCollectionDue`, `deadStockDeadlineHours`, `noticeEnablingTool` disclose deadlines and next tools; review codes mapped (M-01 fixed). | source-verified |
| Gap | No field-scout surface reads the facility seam (M-04); `manage_manure action:status` is the sole direct facility read. | source-verified |
| Recoverable | Alerts publish specific next tools; no hidden deadline. | source-verified |

Findings: **M-04** (Medium). Now fixed: **M-01** (`observe-alerts.ts:2310-2311`).

Anchors: `observe-views.ts:2679`; `manure-storage.ts#manureAlerts`, `#mmpCadenceView`; `waste-system.ts#wasteCollectionDue`, `#deadStockDeadlineHours`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — M-04 no scout_field facility read**. Current authority/authorities: `tools/registry/manure-storage.ts action:status`, `observe-alerts.ts (scout_field gap)`. No dispatcher probe, live provider, `bun test` or full suite was run.
