# Stage 7 — Observation and alerts

_Evidence as of 2026-12-29. Seed `waste-duty-audit-2026`, ruleset `standard`, standard opening, horizon 365 days. Source-only; no runtime probe._

## Verdict

**Partially functional.** The dedicated reads (`get_waste_status`, `get_spill_status`), the observation alert fan-in (`manureAlerts`), the MMP cadence view and the notice `enablingTool` map all expose capacity, due dates, fines and next tools. But `buildObservation` itself carries no waste-collection or spill block (only `manureReadiness` fenced to manure storage/MMP; waste appears via notices only), and the `get_waste_status` schema advertises a `day` argument the handler rejects.

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| `get_waste_status` discloses collection due date and source | Pass | returns `due`, `collectionDay`, `collectionDaySource` (`'caller' \| 'state_last_collection' \| 'published_interval'`), `lastCollectionDay`, `lastCollectionYearIndex` (`tools/registry/operations.ts:118-201`) — source-verified |
| `get_waste_status` discloses the Night authority + enabling tool | Pass | `nightSweep: { dueDay, dueYearIndex, due, scheduleAuthority, enablingTool: 'collect_waste' }` (`:175-198`) — source-verified |
| `get_spill_status` discloses reportability | Pass | wraps each spill with `reportStatus` from `spillReportStatus` (`:204-226`) — source-verified |
| `manureAlerts` surfaces capacity/freeboard/reconciliation/MMP/turn-due | Pass | `engine/manure-storage.ts:1162-1260`; near-capacity ≥80% or `daysToFull ≤ 7`, `manure:unsafe_freeboard`, `manure:reconciliation`, `manure:mmp_overdue`, `manure:cured`, `manure:turn_due` — source-verified |
| `manureAlerts` joins the observation fan-in | Pass | spread in `observe-views.ts:7625` — source-verified |
| `mmpCadenceView` published | Pass | `observe.ts:5347`, `manage_manure status` (`:250`), `manureAlerts` (`mmp_overdue`) — source-verified |
| `buildObservation` exposes waste collection/spill state | **Fail** | `manureReadinessObservation` returns only `mmp`, `pollutionRider`, `storageKinds`, `storage`, `windrows`, `massLedger`, `applications` (`engine/observe.ts:5337-5435`); waste is visible only in `notices` — source-verified |
| Notice codes carry enabling tools | Pass | `COLLECTION_MISSED → collect_waste`, `SPILL_PENALTY → contain_spill`, `NOTICE_FINE/WASTE_INSPECTION → get_waste_status` (`engine/observe-alerts.ts:5680-5683`) — source-verified |
| Pollution rider exposure | Pass | `pollutionRider: { active, capCents, premiumCents }` in `manureReadiness` (`observe.ts:5357-5367`) — source-verified |
| Fines disclosed in a read | Partial | `get_waste_status` does not list a fine amount; spill liability is only in notices and in `SPILL_PENALTY` message — source-verified |
| Exported schema matches handler | **Fail** | `get_waste_status` schema advertises `day`; handler rejects it (`operations.ts:89-98`) — **WD-05** (source-verified) |

## Complete trace

- **Public tool / action and exact schema:** `get_waste_status` (`phase:'*'`; `collectionDay` 1..365, generated common keys incl. `day`); `get_spill_status` (`phase:'*'`); `manage_manure action=status`; `get_observation` (`manureReadiness` + `notices`).
- **Registration and availability predicate:** `operationsToolEntries` orders 40/41; `manureStorageToolEntries` order 19.1; `get_observation` in `observeToolEntries`. No availability gate.
- **Handler:** operations inline handlers; `manureAlerts`/`mmpCadenceView`; `buildObservation` → `manureReadinessObservation`.
- **Engine mutation:** none (read tools).
- **Scheduler / Night caller:** `advanceWasteNightTick` and `advanceWasteInspectionNight` write the notices the observation surfaces.
- **Persisted state and invariants:** `extendedSystems.waste`, `extendedSystems.manureStorage`, `programsState.applications`, `notices`; `assertWasteState` and storage invariants.
- **Observation / alert:** `buildObservation.notices` (with `enablingTool`), `buildObservation.manureReadiness` (mmp/storage/windrows/applications/pollutionRider), `manureAlerts` fan-in, `get_waste_status.nightSweep`.
- **Ledger / NAV settlement:** read-only; the `pollutionRider` premium was already posted at activation.
- **Exact source symbols:** `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue`, `buildObservation`, `spillReportStatus`, `pollutionRiderFor`, `pollutionRiderPremiumCents`.
- **Evidence class:** source-verified.

## Status

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: partially verified
