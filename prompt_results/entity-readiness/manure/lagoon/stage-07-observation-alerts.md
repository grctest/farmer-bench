# Stage 7 — Observation and alerts

**Outcome: Partially functional (source-only).** The lagoon is observable through `get_observation.manureReadiness`, `manage_manure action=status`, `scout_field`, and alerts with enabling tools. Gaps: `get_mmp_status.facilities` omits the lagoon (LAG-04); `manage_manure action=status` omits the overflow fine and condition; the pre-registration observation has no `storageKinds` readout; and no explicit "next enabling tool" exists inside `manureAlerts` for the freeboard/fill alerts beyond `manage_manure`.

## Trace

| Observation surface | Exact fields | Source | Evidence |
|---|---|---|---|
| `get_observation.manureReadiness` (`buildObservation`) | Present when a plan, storage seam or application records exist. `mmp.{planFiled, annualUpdateDue, annualUpdateOverdue, overduePenaltyCents, recordCount, thresholdAu, enablingTool}`, `pollutionRider.{active, capCents, premiumCents}`, `storageKinds[].{kind,label,overflowFineCents}`, `storage[].{id,kind,label,capacityKg,levelKg,fillPct,freeboardKg,daysToFull,overflowFineCents,conditionPct,enablingTool}`, `windrows[].{id,facilityId,feedstockKg,finishedKg,turnCount,temperatureC,cured,stage,ageDays,cureTargetDays,lastTurnDay,lastTurnYearIndex}`, `massLedger`, `applications[]` | `manureReadinessObservation` (`src/farmbench/engine/observe.ts:5337`), added at `:6033` | `source-verified` |
| `manage_manure action=status` | `dailyGenerationKg`, `generationEstimator`, `nightFillKg`, `nightFillEstimator`, `facilities[].{id,kind,capacityKg,levelKg,fillFraction,freeboardKg,daysToFull}`, `windrows[].{id,feedstockKg,turnCount,temperatureC,cured}`, `hauls`, `haulsThisYear`, `haulLimitPerYear`, `mmpCadence`, `turnDue[]`, `alerts[]` (ids only) | `manureStorageToolEntries` (`src/farmbench/tools/registry/manure-storage.ts:211`) | `source-verified` |
| `scout_field` | `manureStorage[].{facilityId,fillFraction,daysToFull}`, `manureStorageEnablingTool: 'manage_manure'` | `src/farmbench/tools/registry/field-work.ts` | `source-verified` |
| `get_mmp_status` | `animalUnitCapacity`, `herdAnimalUnits`, `effectiveAnimalUnits`, `thresholdAu`, `mmpRequired`, `classification`, `facilities` (catalog only), `initialFilingStatus`, per-fee quotes, `annualFeeDueYearIndices`, `annualUpdateStatus`, `annualUpdateCadence`, `constructionPermitReviewRequired`, `constructionPermitFeeQuoteCents`, `facilityWarnings` | `manureManagementStatus` (`src/farmbench/engine/manure-management.ts:204`) | `source-verified` |
| `get_waste_status` | `due`, `day`, `collectionDay`, `collectionDaySource`, `lastCollectionDay`, `lastCollectionYearIndex`, `nightSweep.{dueDay, dueYearIndex, due, scheduleAuthority, enablingTool: 'collect_waste'}` | `src/farmbench/tools/registry/operations.ts:79` | `source-verified` |
| `get_manure_applications` | retained `ManureApplicationRecord[]`, optional `year_index` filter | `src/farmbench/tools/registry/observe.ts:1217` | `source-verified` |

## Alerts (§ `manureAlerts`, `src/farmbench/engine/manure-storage.ts:1162`)

| Alert id | Trigger | Severity | Enabling tool | Notes |
|---|---|---|---|---|
| `manure:full:<facilityId>` | `fill ≥ 0.8` or `daysToFull ≤ 7` | high if `fill ≥ 0.95` else medium | `manage_manure` | states near capacity |
| `manure:unsafe_freeboard:<facilityId>` | `!manureStorageSafe(capacity, level, capacity × 0.1)` | medium | `manage_manure` | independent of the full alert |
| `manure:reconciliation` | `fillKg > 0 && storageKg > 0` | low | `manage_manure` | prints herd/storage/fill kg |
| `manure:mmp_overdue` | `overduePenaltyCents > 0` or `penalizedUnpaidYears` non-empty | high | `file_report` | prints outstanding years and unpaid penalty |
| `manure:cured:<windrowId>` | `windrow.cured` | low | `manage_manure` | ready to apply |
| `manure:turn_due:<windrowId>` | not cured, `turnCount < 3`, ≥ 7 days since last turn | low | `manage_manure` | names `action:turn` |

Night notices also map through `noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts`):

| Notice code | Enabling tool |
|---|---|
| `MANURE_OVERFLOW` | `manage_manure` |
| `AUTOMATION_NO_MANURE_STORAGE` | `manage_manure` |
| `MMP_ANNUAL_UPDATE_LATE` | `file_report` |
| `CONSTRUCTION_REVIEW_REQUIRED` / `CONSTRUCTION_REVIEW_OVERDUE` | `file_report` |
| `COLLECTION_MISSED` | `collect_waste` |
| `SPILL_PENALTY` | `contain_spill` |
| `NOTICE_FINE` / `WASTE_INSPECTION` | `get_waste_status` |
| `DEAD_STOCK_OVERDUE` | `manage_predation` |

The alert fan-in in `observe-views.ts:7625` merges `manureAlerts(state)` into `allAlerts` used by `buildObservationTail`, and `MANURE_OVERFLOW` is in `HIGH_SEVERITY_NOTICE_CODES` (`observe-alerts.ts:5776`) so it sorts as high severity.

## Gaps

1. **LAG-04** — `get_mmp_status.facilities` never lists the lagoon; the only place its AU contribution is visible is the aggregate `animalUnitCapacity`.
2. `manage_manure action=status` returns `alerts[]` as bare ids rather than messages/enabling tools; the rich alert objects are only in `get_observation.alerts`.
3. The observation only exposes `storageKinds` (including the 18,000¢ lagoon fine) once a seam/plan/record exists; before registration the agent cannot discover the fine from an observation read.
4. The fill/freeboard alerts name `manage_manure` but not the specific action/args (`haul`/`pile`); the detail must be inferred from the message and status.
5. No alert fires for a **required initial MMP filing** (LAG-02) or for a construction review when no plan is filed, so the observation under-reports the compliance state of a >500 AU lagoon in that case.
