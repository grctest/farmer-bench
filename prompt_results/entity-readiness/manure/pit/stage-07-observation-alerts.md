# Stage 7 — Observation and alerts

## Scope

Verify `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue`, `buildObservation` and the inspection/deadline alerts disclose capacity, due dates, fines and the next enabling tool.

## Evidence matrix

| Channel | What it discloses | Next tool | Evidence |
|---|---|---|---|
| `manureAlerts` (`src/farmbench/engine/manure-storage.ts`) | Near-capacity (`fill >= 0.8` or `daysToFull <= 7`, severity high at ≥95%), insufficient freeboard, reconciliation (`herd/storage/fill kg`), `manure:mmp_overdue` with outstanding years and penalty, cured windrows, turn-due windrows. | `manage_manure`; `file_report` for MMP overdue. | `source-verified` |
| `manureReadinessObservation` (`observe.ts`, private) | `mmp` plan/overdue/penalty/threshold + `get_mmp_status`; pollution rider premium; `storageKinds` (including pit overflow fine); per-facility fill/freeboard/daysToFull/overflow fine/condition + `manage_manure`; windrows (stage/age/cure target); `massLedger`; application records. | `manage_manure`, `get_mmp_status`, `get_manure_applications`. | `source-verified` |
| `manage_manure action=status` | `dailyGenerationKg` (calibrated estimator), `nightFillKg` (herd-pool estimator), facilities with fill/freeboard/days-to-full, windrows, hauls/this-year/limit, `mmpCadence`, `turnDue`, alert ids. | n/a (read); status includes enabling tool on alerts. | `source-verified` |
| `get_mmp_status` | AU, threshold, required flag, classification, initial/annual fee quotes and due years, annual update status, construction permit, cadence. | `file_report`. | `source-verified` |
| `get_waste_status` | Current day, collection day, source (`caller`/`state_last_collection`/`published_interval`), last collection, `nightSweep` due flag and `enablingTool: collect_waste`; does **not** list duties/regulations or a fine. | `collect_waste`. | `source-verified` |
| `complianceRequirements` | `mmp:annual_update` rows with `dueDay`, `status`, `enablingTool: file_report`, `evidenceRequired`, `recordId`. | `file_report`. | `source-verified` |
| Night notices | `MANURE_OVERFLOW` → `manage_manure`; `MMP_ANNUAL_UPDATE_LATE` → `file_report`; `CONSTRUCTION_REVIEW_REQUIRED/OVERDUE` → `file_report`; `COLLECTION_MISSED` → `collect_waste`; `NOTICE_FINE` → `get_waste_status`; `WASTE_INSPECTION` → `get_waste_status`; `SPILL_PENALTY` → `contain_spill`. | Mapped in `noticeEnablingTool`. | `source-verified` |
| `buildObservation` | Exposes the readiness view when a plan, storage or application record exists; separately includes `manureAlerts` through the observation-views alert spread. | within readings. | `source-verified` |
| `scout_field` | Per-facility `fillFraction` and `daysToFull`, `manureStorageEnablingTool: manage_manure`. | `manage_manure`. | `source-verified` |

## Trace

- **Read tools:** `manage_manure status`, `get_mmp_status`, `get_waste_status`, `get_manure_applications`, `scout_field`, `get_observation`, `get_notices`.
- **Availability:** all are phase `'*'` except `manage_manure` (`M/A/E`).
- **Handler / builder:** `manureStorageToolEntries` status; `operationsToolEntries` get_waste_status; `complianceToolEntries` get_mmp_status; `observeToolEntries`; `buildObservation`; `manureAlerts`; `manureReadinessObservation`.
- **Engine read:** `manureReconciliation`, `daysToFull`, `mmpCadenceView`, `wasteCollectionDue`, `pollutionRiderFor`, `manureManagementStatus`.
- **Persisted state:** storage, plan, waste last collection, notices, `programsState.applications`.
- **Invariant:** none for reads.
- **Ledger / NAV:** none from reads.
- **Exact symbols:** `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue`, `buildObservation`, `manureReadinessObservation`, `noticeEnablingTool`, `complianceRequirements`, `daysToFull`, `manureReconciliation`.
- **Evidence class:** `source-verified`.

## Findings touching this stage

- **PIT-03 (Medium):** `get_mmp_status.facilities` omits registered storage facilities; the agent sees the AU jump but not the pit row.
- **PIT-06 (Low):** `get_waste_status` does not show the duty/regulation table or cost; the `manure_storage` duty is invisible unless named by the caller.
- **PIT-09 (Low):** facility `conditionPct` is published, but there is no repair/restore action to point to.

## Verdict

**Partially functional** — capacity, fill, cure, MMP overdue and inspection channels are rich and actionable; waste duty and storage-facility MMP rows are under-disclosed.
