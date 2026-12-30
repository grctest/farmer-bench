# Stage 4 — Compliance and deadlines

_Evidence as of 2026-12-29. Seed `compost-windrow-audit-2026`, ruleset `standard`, standard opening (60 layers, Home Place 40 ac), horizon 365 days. Source-only; no runtime probe._

## Verdict

**Partially functional.** `COMPOST_TURNS_REQUIRED = 3` and `COMPOST_CURE_DAYS = 60` really do gate finished compost. But the compost cycle has **no deadline, no date and no penalty** when a turn is missed — a stalled windrow simply never cures. For the MMP seam a storage facility >500 AU (≥12,500 kg design capacity via `MANURE_STORAGE_AU_PER_KG_CAPACITY = 0.04`) requires an initial filing, yet an unfiled initial plan has no deadline or penalty and no annual fee can fall due in year 0. Overflow fines and the once-only notice are live.

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| `COMPOST_TURNS_REQUIRED = 3` gates cured | Pass | `manure-storage.ts:100`, `:644-646` — source-verified |
| `COMPOST_CURE_DAYS = 60` gates cured | Pass | `manure-storage.ts:101`, `:638-646` — source-verified |
| Missed turn produces a dated, specific, non-destructive penalty | Fail | `manureAlerts` emits `manure:turn_due:<id>` (severity low, no `deadline`) once 7 days pass with `turnCount < 3` (`manure-storage.ts:1230-1244`); no sweep charges anything for a late turn — **CW-04** (source-verified) |
| Missed turn is at least non-destructive and has an enabling tool | Pass | alert is non-destructive and names `enablingTool: 'manage_manure'`; `turn` recovers it — source-verified |
| Overflow fine is specific and once-per-mark | Pass | `MANURE_STORAGE_KINDS[kind].overflowFineCents` posted to `fines` once per `manureOverflowMarks` entry, with a `MANURE_OVERFLOW` notice and `noticeEnablingTool` → `manage_manure` (`observe-alerts.ts:5676`) — source-verified |
| MMP cadence is state-derived and penalized | Pass | `mmpCadenceView` (`manure-storage.ts:1283`) and `sweepMmpDeadlines` (`compliance.ts:686`) post `10%` of the annual fee (cap 45,000 c) once per overdue year when a plan exists — source-verified |
| Initial MMP filing has a deadline and penalty | Fail | `sweepMmpDeadlines` returns immediately unless `initialFiledAt` exists (`compliance.ts:690-697`); no other sweep charges an unfiled CFR operation — **CW-08** (source-verified) |
| Annual MMP fee can fall due in year 0 | Fail | `mmpCadenceWindow` starts at `filedAt.yearIndex + 1` (`manure-management.ts:130-141`) — **CW-08** (source-verified) |
| Construction review at 1,000 AU mapped to an actionable tool | Pass | `mmpConstructionPermitRequired` (`manure-management.ts:148`) and `CONSTRUCTION_REVIEW_REQUIRED` → `file_report` (`observe-alerts.ts:5679`) — source-verified |
| Compost windrow is a waste duty with a cadence | Fail | `WASTE_DUTY_REGULATIONS` has no compost duty; `wasteCollectionDue`/`advanceWasteNightTick` never touch windrows (`waste-system.ts:135`, `:487`) — source-verified |

## Complete trace

- **Public tool / action and exact schema:** `manage_manure` (`turn`/`apply`); compliance read `get_mmp_status` (phase `*`), filing `file_report` (`report_type`), `get_waste_status` (phase `*`).
- **Registration and availability predicate:** `manage_manure` phase `M/A/E`; `get_mmp_status` always available; `file_report` in `compliance`.
- **Handler:** `manureStorageToolEntries`; `compliance` registry `get_mmp_status` → `manureManagementStatus` (`tools/registry/compliance.ts:788-809`).
- **Engine mutation:** cure state in `advanceManureStorageNight`; MMP fees/penalties in `sweepMmpDeadlines` (`compliance.ts:686`) and the `report_compliance`/`file_report` handler (`tools/registry/compliance.ts:80-160`); overflow fine in `advanceManureStorageNight`.
- **Scheduler / Night caller:** `advanceManureStorageNight` at `finance-system.ts:184`; `sweepMmpDeadlines` via `settlementSweepsNight` (lending-night tail).
- **Persisted state and invariants:** `manureManagementPlan { initialFiledAt, anniversaryDayOfCropYear, anniversaryMonth, lastAnnualFeePaidYearIndex, filings }`, `programsState.applications` (`MMP_PENALTY_PREFIX<year>`), `manureOverflowMarks`.
- **Observation / alert:** `mmpCadenceView.overduePenaltyCents` → `manure:mmp_overdue` alert with `enablingTool: 'file_report'` (`manure-storage.ts:1215-1228`); `get_observation.manureReadiness.mmp`.
- **Ledger / NAV settlement:** fines debit `fines` / credit `cash`; MMP filing fee carried in `obligations` via `complianceLiabilityNavValueCents` while `recordsRetainedThroughYearIndex >= yearIndex` (`scoring-nav-helpers.ts:72-82`).
- **Exact source symbols:** `COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`, `manureAlerts`, `mmpCadenceView`, `MMP_LATE_PENALTY_PCT`, `MMP_LATE_PENALTY_CAP_CENTS`, `sweepMmpDeadlines`, `mmpCadenceWindow`, `MMP_ANIMAL_UNIT_THRESHOLD`, `manureStorageAnimalUnits`, `WASTE_DUTY_REGULATIONS`, `wasteCollectionDue`, `deadStockDeadlineHours`.
- **Evidence class:** source-verified.

## Findings referenced

- **CW-04 [Medium]** — no compost turn/cure deadline or penalty.
- **CW-08 [Medium]** — unfiled initial MMP is free and no year-0 annual fee.

## What would change the verdict

A dated turn deadline with a once-per-window late fee, and an initial-filing deadline derived from first generation (plus a same-season annual update), would make Stage 4 **Fully functional (source)**.
