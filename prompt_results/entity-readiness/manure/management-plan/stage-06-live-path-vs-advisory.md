# Stage 6 — Live path versus advisory

**Verdict: Fully functional (source-verified).**

`manureManagementStatus` returns `mmp_required` / `safo_exempt` with explicit filing and annual-update status, and it is the single live authority behind `get_mmp_status`, `apply_manure`'s `applicationRules.planRequired`, `mmpCadenceStatus`, `mmpCadenceView` and the alerts. Every documented helper named by the prompt has a live caller except the two duplicate helpers in MMP-18.

## Authority map

| Readout field | Producer | Live? | Evidence |
|---|---|---|---|
| `classification: 'mmp_required'|'safo_exempt'` | `manureManagementStatus` (`manure-management.ts:204`) | yes — `get_mmp_status`, `apply_manure` | `source-verified` |
| `initialFilingStatus` | `manureManagementStatus` (`:263`) | yes — `get_mmp_status` | `source-verified` |
| `annualUpdateStatus` | `manureManagementStatus` (`:276`) | yes — `get_mmp_status` | `source-verified` |
| `annualUpdateCadence` | `mmpCadenceStatus` (`:152`) called inside `manureManagementStatus` | yes | `source-verified` |
| `initialFilingFeeQuoteCents` / `annualFeeQuoteCents` / `annualFeeDueCents` / `annualFeeDueYearIndices` | `manureManagementStatus` + `manureManagementAnnualFeeCents` (`:328`) + `manureManagementAnnualFeeDueYears` (`:344`) | yes — `fileManureManagementPlan` consumes the due arrays | `source-verified` |
| `constructionPermitReviewRequired` / `constructionPermitFeeQuoteCents` | `mmpConstructionPermitRequired` (`:148`), `mmpConstructionPermitFeeCents` (`:375`) | yes — initial filing adds it; `sweepMmpDeadlines` flag | `source-verified` |
| `pIndexUpdateYears` / `soilTestYears` / `soilSampleAcres` / `recordRetentionYears` | `MMP_CALIBRATED_FRAMEWORK` (`:63`), `mmpCadenceStatus` | yes | `source-verified` |
| `syntheticNThresholdEnforcement: 'disabled'` | `syntheticNmpThresholdEnforcementStatus` (`:446`) | yes | `source-verified` |
| `feeCollection: 'implemented_provisional_simulation_only'`, `filingWorkflow: 'simulation_recorded_unverified'`, `externalSubmission: 'not_performed'` | `manureManagementStatus` | honestly labelled | `source-verified` |
| `mmpCadenceView` (`manure-storage.ts:1283`) | `manureAlerts` (`:1206`), `manage_manure status` (`registry/manure-storage.ts:254`), `manureReadinessObservation` (`observe.ts:5347`) | yes | `source-verified` |
| `mmpCadenceWindow` (`manure-management.ts:98`) | `mmpCadenceStatus`, `manureManagementAnnualFeeDueYears`, `manureManagementStatus`, `mmpCadenceView`, `sweepMmpDeadlines`, `complianceRequirements`, `fileManureManagementPlan` | yes | `source-verified` |
| `mmpOverduePenaltyCents` (`manure-storage.ts:1356`) | none in `src/` | **no** — wrapper over `mmpCadenceView(...).overduePenaltyCents` | `source-verified` → MMP-18 |
| `CONSTRUCTION_REVIEW_AU_THRESHOLD` (`compliance.ts:632`) | none in `src/` — enforcing value is `MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold` | **no** | `source-verified` → MMP-18 |
| `manureStorageAnimalUnits` (`manure-management.ts:45`) | `manureManagementStatus`, `applyFinishedCompost` winter gate | yes | `source-verified` |
| `manureReconciliation` (`manure-storage.ts:445`) | `advanceManureStorageNight`, `daysToFull`, `manureAlerts`, `manage_manure status` | yes | `source-verified` |
| `manureStorageSafe` (`waste-system.ts:450`) | `manureAlerts` (freeboard) and `apply_manure` (unsafe store gate) | yes | `source-verified` |
| `pollutionLiabilityCents` (`waste-system.ts:929`) | `wasteInspectionOutcome` (`:1079`) → `advanceWasteNightTick` and `automation.ts` | yes | `source-verified` |
| `deadStockDeadlineHours` (`waste-system.ts:379`) | `advanceWasteNightTick` dead-stock check and `deadStockCompliance` | yes | `source-verified` |
| `wasteCollectionDue` (`waste-system.ts:135`) | `get_waste_status` (`operations.ts`) | yes | `source-verified` |
| `manureAlerts` (`manure-storage.ts:1162`) | `observe-views.ts:7625` (observation tail) and `manage_manure status` | yes | `source-verified` |
| `manureManagementStatus.facilities` storage coverage | omits registered `manureStorage.facilities` | partial | `source-verified` → MMP-06 |

## Boundary parity spot-check

| Tool | Registered | Provider-visible | Schema admission | Dispatcher |
|---|---|---|---|---|
| `get_mmp_status` | 1 (`compliance.ts:788`) | yes (no placeholder) | declared/generated read schema | `invokeToolCore` |
| `file_report` | 1 (`compliance.ts:483`) | yes | closed JSON schema, `report_type` accepted | `invokeToolCore` |
| `manage_manure` | 1 (`manure-storage.ts:125`) | yes | explicit closed schema with `action`/`verb` alternatives; `aliasExpandedSchema` admits snake aliases | `invokeToolCore` |
| `apply_manure` | 1 (`manure.ts:842`) | yes | generated closed schema from `input-schema-fallbacks.json` | `invokeToolCore` |
| `get_waste_status` | 1 (`operations.ts:79`) | yes | generated read schema; rejects caller `day` | `invokeToolCore` |
| `get_manure_applications` | 1 (`observe.ts:1217`) | yes | generated read schema | `invokeToolCore` |

No duplicate registration exists for any of these tool names (grep count = 1 each). `TOOL_BY_NAME` (`registry.ts`) throws on duplicate at load.
