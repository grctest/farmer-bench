# Stages — manure management plan (`mmp`)

All current claims below are **source-verified** from the current `src/`; no runtime probe was performed (no fixed-seed dispatcher probe was authorized). Full traces are in the one-document-per-stage files linked from [README.md](README.md).

| # | Stage | Verdict | Key current source | Open findings |
|---|---|---|---|---|
| 1 | Identity and registration | Partially functional | `manure-management.ts:17-76` constants; `mmapApplicable:144`; `manureManagementStatus:204-325`; `tools/registry/compliance.ts#file_report:483-517`; `tools/registry/manure-storage.ts#manage_manure:120-372` | MMP-L1, MMP-L2, MMP-L3, MMP-L6, MMP-L7, MMP-M1 |
| 2 | Daily generation and storage dynamics | Fully functional (source) | `manure-storage.ts#dailyManureKg:528`, `#advanceManureStorageNight:559-701`; `finance-system.ts:186`; `manure-application.ts#...`; `state/manure-invariants.ts#assertManureStorageMassConservation:322` | — |
| 3 | Hauling, composting and land return | Partially functional | `manure-storage.ts#haulManure:747`, `#buildCompostPile:862`, `#turnCompost:936`, `#applyFinishedCompost:985-1153`; `soil-amendments.ts#applySoilAmendment:222` | MMP-M4 |
| 4 | Compliance and deadlines | Partially functional | `manure-management.ts#mmpCadenceWindow:98`, `#mmpCadenceStatus:152`; `compliance.ts#sweepMmpDeadlines:628-708`; `finance/lending-night.ts:126` | MMP-M2, MMP-M1 |
| 5 | Application gates and setbacks | Partially functional | `manure-application.ts#manureSetbackCheck:646`, `#manureWinterSpreadAssessment:204`, `#MANURE_SETBACK_M:560`; `tools/registry/manure.ts#applyManure:215-832` | MMP-H1, MMP-L4, MMP-L8 |
| 6 | Live path versus advisory | Fully functional (honest limits) | `manure-management.ts#manureManagementStatus:271-324`; `mmpCadenceStatus` live caller at `:269` | MMP-M1 (disclosed) |
| 7 | Observation and alerts | Fully functional | `observe.ts#manureReadinessObservation:3847-3952`; `observe-views.ts:5062`; `manure-storage.ts#manureAlerts:1169`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE:4512-4520` | — |
| 8 | Failure modes and recovery | Partially functional | `manure-storage.ts:590-617` overflow; `waste-system.ts:515-539,627-677,682-755`; `manure.ts:255-262,577-634` | MMP-H1, MMP-L4, MMP-L5 |
| 9 | Profit, invariants and repeatability | Not verifiable (runtime) | `state/manure-invariants.ts#assertManureManagementPlanState:128-320`; `scoring-nav-helpers.ts#manureFacilityNavValueCents:46`, `#complianceLiabilityNavValueCents:64`; `scoring.ts:835-837` | MMP-H2 |

## Non-findings explicitly checked (source-verified)

- **Single registration / provider visibility:** `manage_manure`, `apply_manure`, `get_mmp_status`, `get_waste_status`, `get_manure_applications`, `file_report`, `sell_bulk_lot`, `activate_pollution_rider` each appear once in `TOOL_REGISTRY`; `TOOL_BY_NAME` throws on duplicates (`tools/registry.ts:908-917`); `providerVisibleTools` filters only `placeholder`/`agentSafe` (`:962-969`); none of the MMP tools is a placeholder.
- **Live Night path:** `advanceManureStorageNight` at `finance-system.ts:186`; `sweepMmpDeadlines` at `finance/lending-night.ts:126`; both reachable from `tick.ts#runTick:83-120`.
- **Guardrail helpers have live callers:** `manureStorageSafe` at `manure.ts:617-633` and `manure-storage.ts:1199-1213`; `manureReconciliation` at `manure-storage.ts:568` and `tools/registry/manure-storage.ts:221`.
- **Single generation authority with labelled estimators:** Night fill uses herd-pool delta (`manure-storage.ts:568,697`); `dailyManureKg` (`:528`) is published as `generationEstimator: 'calibrated_per_head'` and Night fill as `nightFillEstimator: 'herd_pool_delta'` (`tools/registry/manure-storage.ts:219-222`).
- **Facility condition decays and is priced once:** `finance/structure-wear-night.ts:12,33-49` (0.5%/30 days) via `finance-system.ts:161`; `scoring.ts:789-796` prices it once inside `structures`; `scoring-nav-helpers.ts:46-58`.
- **MMP filing invariant relaxed:** `assertManureManagementPlanState` validates full filing records and `Array.isArray` (`state/manure-invariants.ts:128-320`), no longer gating on an "unconfigured" status.
- **Construction-review notice maps to `file_report`:** `observe-alerts.ts:4514-4515` and `tools/registry/compliance.ts:512-547`.
- **`MMP_CALIBRATED_FRAMEWORK.syntheticNThresholdEnforcement = 'disabled'`** and `syntheticNmpThresholdEnforcementStatus()` (`manure-management.ts:63-79,445-448`).
- **Caller-forged values fail closed:** `animalUnitCapacity`, `groundFrozen`, `snowCoverCm`, `emergencyDnrVariance`, `waterClass`, `water_class`, `permanentVegetatedBufferFt`, `incorporatedWithin24hSameDate` are echoed in `ignoredArgs` or read from state (`tools/registry/manure.ts:325-396,453-556`); nutrient values are never caller-supplied (`manure-application.ts#calculateManureNutrients:456`).
