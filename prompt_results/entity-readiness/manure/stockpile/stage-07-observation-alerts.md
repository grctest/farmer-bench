# Stage 7 — Observation and alerts

## Scope

Verify `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue`, `buildObservation` and the inspection/deadline alerts disclose capacity, due dates, fines and the next enabling tool.

## Trace

| Item | Evidence (current source) | Class |
|---|---|---|
| Observation block | `manureReadinessObservation` (`src/farmbench/engine/observe.ts:5337-5450`) published as `Observation.manureReadiness` (`:5524,6033`): `mmp` (planFiled, annualUpdateDue/Overdue, overduePenaltyCents, thresholdAu, enablingTool `get_mmp_status`), `pollutionRider`, `storageKinds` (kind, label, overflowFineCents), `storage[]` (capacityKg, levelKg, fillPct, freeboardKg, daysToFull, overflowFineCents, conditionPct, enablingTool `manage_manure`), `windrows[]` (feedstockKg, finishedKg, turnCount, temperatureC, cured, stage, ageDays, cureTargetDays), `massLedger`, `applications[]` | source-verified |
| Alert tail | `manureAlerts` (`manure-storage.ts:1162-1280`) appended to `buildObservationTail` (`observe-views.ts:7625`) | source-verified |
| Alert content | near-capacity (`fill ≥ 0.8` or `daysToFull ≤ 7`, medium/high) → `manage_manure`; insufficient freeboard (`manureStorageSafe`) → `manage_manure`; reconciliation (herd/storage/fill) → `manage_manure`; MMP overdue (with penalty cents and standing) → `file_report`; cured windrow → `manage_manure`; turn due → `manage_manure` | source-verified |
| Cadence | `mmpCadenceView` (`manure-storage.ts:1283`) reads persisted `manureManagementPlan`, plan applications and `mmpCadenceWindow`, publishing `annualUpdateDue`, `annualUpdateOverdue`, `unpaidDueYears`, `overdueYears`, `overduePenaltyCents`, `penalizedUnpaidYears`; also returned by `manage_manure status` (`mmpCadence` key) and `manureReadiness.mmp` | source-verified |
| Collection due | `wasteCollectionDue` (`waste-system.ts:135`) is used by `get_waste_status` (`operations.ts:149-157`) alongside the state-derived pickup due day and echoes `nightSweep.due`, `dueDay`, `dueYearIndex`, `scheduleAuthority` and `enablingTool: 'collect_waste'` | source-verified |
| Notice mapping | `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:5676-5683`): `MANURE_OVERFLOW → manage_manure`, `MMP_ANNUAL_UPDATE_LATE → file_report`, `CONSTRUCTION_REVIEW_OVERDUE|REQUIRED → file_report`, `COLLECTION_MISSED → collect_waste`, `SPILL_PENALTY → contain_spill`, `NOTICE_FINE → get_waste_status`, `WASTE_INSPECTION → get_waste_status`; mapped in observation at `observe-views.ts:7748-7760` (allNotices) | source-verified |
| Field view | `get_field_status` publishes `manureStorage` per facility (`fillFraction`, `daysToFull`) with `manureStorageEnablingTool: 'manage_manure'` (`registry/field-work.ts:1012-1024`) | source-verified |
| MMP status | `get_mmp_status` (`registry/compliance.ts:788`) returns `manureManagementStatus` incl. `facilities`, `annualUpdateCadence` (`mmpCadenceStatus`), fee quotes and construction-review flags | source-verified |
| Waste status | `get_waste_status` (`registry/operations.ts:79`) returns due flags, caller vs state authority, last pickup, and the Night sweep verdict | source-verified |

## Gaps found in this stage

- **STK-05 (Medium):** `get_mmp_status.facilities` omits the registered stockpile; the agent sees its AU only inside the aggregate `animalUnitCapacity`.
- **STK-10 (Medium):** `get_waste_status` exposes no duty list, cost or `WASTE_DUTY_REGULATIONS` entry; `collect_waste` defaults to `container_return` even when a stockpile is full.
- **STK-03 (High):** no producer creates a `NOTICE_TO_COMPLY`, so the overdue-notice dimension of the observation never appears.
- **STK-17 (Low):** the `apply` action's response drops the engine's nutrient/cost data; the observation only covers `apply_manure` records, not compost applications.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `manureReadiness`, `manureAlerts`, `get_mmp_status`, `get_waste_status`, `get_field_status` |
| Reachable | Pass | every read is phase `*` |
| Executed | Pass | all reads are pure projections of persisted state |
| Effective | Pass | fill, freeboard, fines, cure state, due dates are disclosed |
| Observable / recoverable | Partial | `get_mmp_status` omits storage facilities; no duty list; apply drops result |
| Settled / durable | Pass | alerts are re-derived per call, no state write |
| Repeatable | Pass | deterministic ids and dedupe |

## Verdict

**Partially functional** (source-only) — observations and alerts disclose capacity, freeboard, cure, fines, due dates and enabling tools; the MMP facility list and waste-duty disclosure remain incomplete.
