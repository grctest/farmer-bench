# Stage 7 — Observation and alerts

_Evidence as of 2026-12-29. Seed `compost-windrow-audit-2026`, ruleset `standard`, standard opening (60 layers, Home Place 40 ac), horizon 365 days. Source-only; no runtime probe._

## Verdict

**Partially functional.** `manureAlerts`, `mmpCadenceView` and `buildObservation` really disclose capacity, freeboard, overdue MMP, cured/turn-due windrow state and the enabling tool; `get_waste_status` correctly discloses the waste-pickup schedule authority. But the windrow alerts carry **no deadline/date**, `manage_manure action=status` omits the finished mass/age/cure target, `get_mmp_status` omits registered storage rows, and neither `scout_field` nor `get_waste_status` surfaces windrows.

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| `manureAlerts` exposes capacity / days-to-full | Pass | `manure:full:<id>` when fill ≥ 80% or `daysToFull <= 7`, severity high at ≥95% (`manure-storage.ts:1176-1190`) — source-verified |
| `manureAlerts` exposes freeboard | Pass | `manure:unsafe_freeboard:<id>` via `manureStorageSafe(capacity, level, capacity × 0.1)` (`manure-storage.ts:1196-1207`) — source-verified |
| `manureAlerts` exposes reconciliation | Pass | `manure:reconciliation` when `fillKg > 0 && storageKg > 0` (`manure-storage.ts:1209-1219`) — source-verified |
| `manureAlerts` exposes MMP overdue + penalty | Pass | `manure:mmp_overdue`, message carries the overdue years and `overduePenaltyCents`, `enablingTool: 'file_report'` (`manure-storage.ts:1220-1232`) — source-verified |
| `manureAlerts` exposes cured / turn-due windrows | Pass | `manure:cured:<id>` and `manure:turn_due:<id>` (severity low, message names `manage_manure action:turn`) (`manure-storage.ts:1234-1252`) — source-verified |
| Preover / turn-due deadline dates and consequence disclosed | Fail | alerts carry no `deadline`/date and no fine; there is no deadline row in observation — **CW-04** (source-verified) |
| Alerts joined into the daily observation | Pass | `...manureAlerts(state)` in `buildObservationTail` (`engine/observe-views.ts:7625`) — source-verified |
| `buildObservation.manureReadiness` exposes windrow state | Pass | `windrows[].{id, facilityId, feedstockKg, finishedKg, turnCount, temperatureC, cured, stage, ageDays, cureTargetDays, lastTurnDay}` (`engine/observe.ts:5392-5414`) — source-verified |
| `buildObservation` exposes mass ledger and applications | Pass | `massLedger` and `applications[]` (`engine/observe.ts:5415-5435`) — source-verified |
| `mmpCadenceView` discloses overdue years and penalty | Pass | `mmpCadenceView` returns `unpaidDueYears`, `overdueYears`, `overduePenaltyCents`, `penalizedUnpaidYears` (`manure-storage.ts:1283-1358`) — source-verified |
| `wasteCollectionDue` discloses due day | Pass (scope) | `get_waste_status` derives the due day from `lastCollectionDay + WASTE_COLLECTION_INTERVAL_DAYS` and exposes `collectionDaySource` and `nightSweep` (`tools/registry/operations.ts:98-200`); this is the waste seam and does not include compost — source-verified |
| `manage_manure action=status` exposes finished mass, age, cure target | Fail | maps only `{ id, feedstockKg, turnCount, temperatureC, cured }` (`registry/manure-storage.ts:266-275`) — **CW-11** (source-verified) |
| `get_mmp_status` exposes the registered storage facility | Fail | `facilities` excludes `manureStorage` rows — **CW-12** (source-verified) |
| `scout_field` exposes windrow state | Fail | publishes only facility fill/days-to-full (`tools/registry/field-work.ts:1014-1022`) — source-verified |
| Notice enabling-tool resolution | Pass | `noticeEnablingTool` maps `MANURE_OVERFLOW` → `manage_manure` (`observe-alerts.ts:5676`) — source-verified |

## Complete trace

- **Public tool / action and exact schema:** `get_observation` (phase `*`); `manage_manure action=status` (phase `M/A/E`); `get_mmp_status` (phase `*`); `get_waste_status` (phase `*`); `scout_field` (`field_work`).
- **Registration and availability predicate:** all read tools are undisguised and always available; `manage_manure` gated by phase only.
- **Handler:** `observeToolEntries` → `buildObservation`; `manureStorageToolEntries` → `status`; `compliance` registry → `manureManagementStatus`.
- **Engine mutation:** read-only projections; no state change.
- **Scheduler / Night caller:** none (reads); alerts recomputed per observation.
- **Persisted state and invariants:** reads `extendedSystems.manureStorage`, `manureStorageLastHerdKg`, `manureOverflowMarks`, `compliance.manureApplicationRecords`, `manureManagementPlan`.
- **Observation / alert:** `manureAlerts` (`manure:*` ids), `mmpCadenceView`, `manureReadiness` (`engine/observe.ts:5337-5435`), `amendmentAlerts`.
- **Ledger / NAV settlement:** no posting from reads; `mmpCadenceView.overduePenaltyCents` previews the `fines` liability; `complianceLiabilityNavValueCents` carries paid fees into obligations.
- **Exact source symbols:** `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue`, `buildObservation`, `buildObservationTail`, `manureReadinessObservation`, `noticeEnablingTool`, `MANURE_PROVISIONAL_FREEBOARD_PCT`.
- **Evidence class:** source-verified; committed test `tests/unit/engine/manure-storage.test.ts` "alerts feed the daily observation" (not executed here).

## Findings referenced

- **CW-04 [Medium]** — no compost turn/cure deadline or penalty.
- **CW-11 [Low]** — `status` omits finished mass, age and cure target.
- **CW-12 [Medium]** — `get_mmp_status.facilities` omits registered storage.
- **CW-13 [Low]** — compost mass credited twice (raw nutrients + amendment N credit).

## What would change the verdict

A single windrow projection shared by `status` and `observation`, a dated turn/cure deadline in the alert, and storage rows in `get_mmp_status.facilities` would make Stage 7 **Fully functional (source)**.
