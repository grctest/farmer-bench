# Stage 7 — Observation and alerts — MMP compliance

Verdict: **Partially functional**. Entity: `manure management plan`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Observation | `buildObservation` (`observe.ts:2377`) composes `observationViews`; `observe-views.ts:2938` appends `...manureAlerts(state)` so fill/turn/cure/cadence alerts reach the agent. | source-verified |
| Alerts | `manureAlerts` (`manure-storage.ts:942-1029`) emits `manure:full:<id>`, `manure:unsafe_freeboard:<id>`, `manure:reconciliation`, `manure:mmp_overdue` (with `file_report`), `manure:cured`, `manure:turn_due`, each with severity and enabling tool. | source-verified |
| Cadence | `mmpCadenceView` (`:1048-1121`) computes `annualUpdateDue`, `overdueYears` and `overduePenaltyCents` from stored filing years and exclusion markers. | source-verified |
| Notices | `wasteCollectionDue`, `deadStockDeadlineHours` and `noticeEnablingTool` disclose deadlines and next tools; review codes now mapped (M-01 fixed). | source-verified |
| Gap | No field-scout surface reads the facility seam (M-04); `manage_manure action:status` remains the only direct facility read. | source-verified |

## Findings touching this stage

- **M-04 (Medium, open)** — No scouting/status surface beyond `manage_manure action:status`. Fix: Add facility fill/days-to-full to `scout_field`, or document `manage_manure action:status` as the sole facility read in `lat.md/environmental-systems.md`.

### Now fixed

- **M-01 (was High)** — Construction-review penalty had no mapped enabling tool at observation time. No code fix needed: current `src/farmbench/engine/observe-alerts.ts:2309-2310` maps both `CONSTRUCTION_REVIEW_OVERDUE` and `CONSTRUCTION_REVIEW_REQUIRED` to `file_report`, and `noticeEnablingTool` validates the reference against the registered name set (`:2318-2324`).

## Source anchors

- `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` (manure management plan: 18,000 (largest storage kind)c fine, per parent facility kindc/kg capacity)
- `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` / `#haulManure` / `#applyFinishedCompost`
- `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`
- `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState`; `src/farmbench/engine/state/manure-invariants.ts#assertManureManagementPlanState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (two catalog manure facility instances, optional `manureStorage` seam registered by the agent), horizon one 365-day crop year with a second-year replay for durability. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, source mtimes 2026-11-28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs and suggest probes; they do not establish current status. Success at runtime is never claimed from source alone.
