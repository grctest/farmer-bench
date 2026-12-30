# Verification — manure management plan (MMP)

Static verification for the audit prompt `prompts/plan-prompt/manure-05-manure-management-plan.md`, re-derived from the current tree on **2026-12-29**. No runtime probe, test suite or full check chain was run (`bun test` deliberately not executed; no live provider).

## Evidence classes

| Class | Used for | Notes |
|---|---|---|
| `source-verified` | every claim in this report | read from the current `src/` and `lat.md/` tree in this pass |
| `committed-artifact` | not used to establish current status | only referenced as existing test/doc pointers where cited |
| `historical` | previous-caveat cross-check | prior IDs M-01, M-02, M-03, M-05, M-06, MMP-04 |
| `runtime-probed` | **none** | no fixed-seed dispatcher probe executed |

## Docs read

- `lat.md/environmental-systems.md` (Manure management, Manure application, Waste handling, Manure storage and valorization)
- `lat.md/compliance-trade.md` (Compliance filings, finance/certification authority)
- `lat.md/finance-night.md` (Night settlement order, settlement sweep wiring)
- `lat.md/scoring.md` (NAV buckets, audit serialization, optional NAV producers)
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `lat.md/crops.md`, `lat.md/land-water.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md` (manure nutrient credits, herd yield, soil/land-return context)
- `README.md`, `CHANGELOG.md`

## Source files and symbols resolved

| File | Symbols verified present (and live-callers checked) |
|---|---|
| `src/farmbench/engine/manure-management.ts` | `MMP_ANIMAL_UNIT_THRESHOLD`, `MMP_INITIAL_FILING_FEE_CENTS`, `MMP_ANNUAL_FEE_CENTS_PER_AU`, `MMP_ANNUAL_FEE_MIN_CENTS`, `MMP_ANNUAL_FEE_CAP_CENTS`, `MMP_RECORD_RETENTION_YEARS`, `MANURE_STORAGE_AU_PER_KG_CAPACITY`, `manureStorageAnimalUnits`, `MMP_CALIBRATED_FRAMEWORK`, `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT`, `mmpCadenceWindow`, `mmpApplicable`, `mmpConstructionPermitRequired`, `mmpCadenceStatus`, `manureManagementStatus`, `manureManagementAnnualFeeCents`, `manureManagementAnnualFeeDueYears`, `mmpConstructionPermitFeeCents`, `mmpPIndexUpdateDue`, `mmpSoilTestDue`, `mmpSoilSamplesRequired`, `mmpAnniversaryMonthDue`, `syntheticNmpThresholdEnforcementStatus` |
| `src/farmbench/engine/manure-storage.ts` | `MANURE_STORAGE_KINDS`, `COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`, `COMPOST_FINISHED_SHARE`, `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS`, `MANURE_KG_PER_LOAD`, `registerManureFacility`, `manureFacilityRegistrationCostCents`, `herdManureKg`, `removeManureFromPool`, `manureReconciliation`, `drawManureFromStorage`, `dominantManureSpecies`, `dailyManureKg`, `advanceManureStorageNight`, `daysToFull`, `haulsForYear`, `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `MANURE_PROVISIONAL_FREEBOARD_PCT`, `manureAlerts`, `mmpCadenceView`, `mmpOverduePenaltyCents` |
| `src/farmbench/engine/manure-application.ts` | `MANURE_PROFILE_BANDS`, `MANURE_PROFILES`, `MANURE_WINTER_RULES`, `MANURE_SETBACK_M`, `MANURE_SETBACK_FT`, `isWithinProvisionalWinterManureBan`, `manureVarianceActive`, `issueManureVariance`, `manureWinterSpreadAssessment`, `manureVolatilizationLossFraction`, `validateManureProfile`, `validateManureApplicationRecordUnits`, `calculateManureNutrients`, `manureSetbackMetres`, `manureSetbackCheck`, `manureIncorporationTiming` |
| `src/farmbench/engine/waste-system.ts` | `WASTE_COLLECTION_INTERVAL_DAYS`, `WASTE_SPILL_BASE_PENALTY_CENTS`, `NOTICE_TO_COMPLY_DAYS`, `NOTICE_TO_COMPLY_DAILY_FINE_CENTS`, `SPILL_RESPONSE_HOURS`, `deadStockDeadlineHours`, `deadStockCompliance`, `noticeFineCents`, `wasteCollectionDue`, `nextCollectionDay`, `collectionMissed`, `wasteDutyCostCents`, `chargeWasteDuty`, `pollutionLiabilityCents`, `pollutionRiderFor`, `activatePollutionRider`, `manureStorageSafe`, `wasteDutyRegulation`, `WASTE_DUTY_REGULATIONS`, `wasteInspectionOutcome`, `advanceWasteNightTick`, `wasteNightLiabilityAccrualCents` |
| `src/farmbench/engine/soil-amendments.ts` | `AMENDMENT_PROFILES`, `AMENDMENT_OUT_OF_WINDOW_STAGES`, `MAX_AMENDMENTS_PER_FIELD`, `applySoilAmendment`, `amendmentAlerts` |
| `src/farmbench/engine/compliance.ts` | `MMP_ANNUAL_UPDATE_GRACE_DAYS`, `MMP_LATE_PENALTY_PCT`, `MMP_LATE_PENALTY_CAP_CENTS`, `MMP_PENALTY_PREFIX`, `CONSTRUCTION_REVIEW_AU_THRESHOLD`, `CONSTRUCTION_REVIEW_PENALTY_CENTS`, `sweepMmpDeadlines`, `complianceRequirements`, `recordViolation`, `recordConstructionReview`, `constructionReviewPassed` |
| `src/farmbench/engine/finance-system.ts` | `createFinanceSystem` Night order (`advanceManureStorageNight` at line 184) |
| `src/farmbench/engine/finance/lending-night.ts` | `settlementSweepsNight` → `sweepMmpDeadlines` (line 173), `advanceWasteNightTick` (line 237) |
| `src/farmbench/engine/finance/structure-wear-night.ts` | `MANURE_FACILITY_MONTHLY_WEAR_PCT`, `structuresWearNight` |
| `src/farmbench/engine/state/invariants.ts` | `assertManureStorageState`, `assertManureStorageMassConservation` registered (`:205-209`), `assertManureManagementPlanState` (`:724`) |
| `src/farmbench/engine/state/invariants-extra.ts` | `assertManureStorageState` (`:1500`) |
| `src/farmbench/engine/state/manure-invariants.ts` | `assertManureApplicationRecords`, `assertManureManagementPlanState`, `assertManureStorageMassConservation` |
| `src/farmbench/engine/state/manure-state.ts` | `ManureManagementPlanState`, `ManureManagementPlanFiling`, `ManureApplicationRecord`, `ManureFacilityInstanceState` |
| `src/farmbench/engine/observe.ts` | `manureReadinessObservation` (`:5337`), call (`:5524`), spread (`:6033`), `ManureReadinessObservation` (`:5101`) |
| `src/farmbench/engine/observe-views.ts` | `manureAlerts(state)` spread (`:7625`) |
| `src/farmbench/engine/observe-alerts.ts` | enabling-tool map entries (`MANURE_OVERFLOW`, `MMP_ANNUAL_UPDATE_LATE`, `CONSTRUCTION_REVIEW_*`, `COLLECTION_MISSED`, `SPILL_PENALTY`, `NOTICE_FINE`, `WASTE_INSPECTION`, `DEAD_STOCK_OVERDUE`) |
| `src/farmbench/engine/scoring.ts` | `manureFacilityNavCents` (`:882`), `complianceLiabilityNavCents` (`:940`), `obligations` (`:942`), `environmentalQualityBreakdown` (`:596`), `SOIL_QUALITY_CENTS_PER_ACRE` |
| `src/farmbench/engine/scoring-nav-helpers.ts` | `manureFacilityNavValueCents` (`:54`), `complianceLiabilityNavValueCents` (`:72`) |
| `src/farmbench/engine/active-domains.ts` | `activeDomains` (`manure` domain row) |
| `src/farmbench/engine/tick.ts` | `runTick` (`:83`), `assertStateInvariants` (`:122`) |
| `src/farmbench/engine/scenario.ts` | canonical opening: 60 layers, cash 10,000,000¢, `facility_swine_finisher_small` / `facility_apiary_yard`, 40-acre field, no `waste`/`manureStorage` seam |
| `src/farmbench/engine/livestock-tick.ts` | per-tick manure accrual (`:1665`) |
| `src/farmbench/engine/livestock.ts` | `manureKg` accumulation (`:321`) |
| `src/farmbench/engine/calibrated-livestock.ts` | `SPECIES_LIFECYCLE_BASELINES`, `manureForDays` (`:323`) |
| `src/farmbench/engine/freight.ts` | `freightCostCents` (`:47`), `TRUCK_PAYLOAD_LB`, `PROVISIONAL_FREIGHT_CENTS_PER_KM` |
| `src/farmbench/tools/registry/manure.ts` | `applyManure`, `sellBulkLot`, `manureToolEntries` (`apply_manure`, `issue_dnr_variance`, `activate_pollution_rider`, `sell_bulk_lot`) |
| `src/farmbench/tools/registry/manure-storage.ts` | `manureStorageToolEntries` (`manage_manure`) |
| `src/farmbench/tools/registry/compliance.ts` | `fileManureManagementPlan`, `file_report` (`:483`), `get_mmp_status` (`:788`) |
| `src/farmbench/tools/registry/operations.ts` | `get_waste_status` (`:79`), `collect_waste` (`:231`), `record_spill` (`:326`), `contain_spill` (`:402`) |
| `src/farmbench/tools/registry/observe.ts` | `get_manure_applications` (`:1217`) |
| `src/farmbench/tools/registry.ts` | `TOOL_REGISTRY`, `availableToolsForState` (`:1092`), `providerVisibleTools`, `exportToolSchemas`, `aliasExpandedSchema` (`:430`) |
| `src/farmbench/runner/dispatcher.ts` | `invokeToolCore` (`:1124`), `validateToolArgs` call (`:1402`), `assertStateInvariants` rejection (`:1662`) |
| `src/farmbench/runner/tool-validation.ts` | `validateToolArgs` (`:252`), `normalizeToolArgKeys` (`registry-types.ts:354`) |
| `src/farmbench/catalog/data/products/soil_amendment.json` | `compost` 4,200¢/acre |
| `src/farmbench/catalog/data/products/livestock.json` | `manure` 2¢/kg |
| `src/farmbench/catalog/data/animals/animals.json` | manure facility design capacities, `daily_manure_kg_per_head` (layer 0.025, feedlot 20) |

## Checks executed (commands)

- `rg`/`grep` for the named constants and symbols across `src/farmbench/` (all resolve; the two zero-caller helpers in MMP-18 confirmed unique to their declarations).
- registry name count for `manage_manure`, `get_mmp_status`, `get_waste_status`, `file_report`, `get_manure_applications`, `apply_manure`, `issue_dnr_variance`, `activate_pollution_rider`, `sell_bulk_lot`, `collect_waste`, `record_spill`, `contain_spill` → 1 each (no duplicate/shadow registration).
- `node` read of `src/farmbench/tools/input-schema-fallbacks.json` to confirm the generated argument keys for `apply_manure`, `manage_manure`, `file_report`, `get_mmp_status`, `get_waste_status`, `collect_waste`, `get_manure_applications`.
- Confirmation that `manureManagementStatus`, `mmpCadenceView`, `manureAlerts`, `wasteCollectionDue`, `advanceManureStorageNight`, `advanceWasteNightTick`, `sweepMmpDeadlines` each have at least one live caller in `src/`.
- No `bun test`, no `bun run` check chain, no model provider, no dispatcher probe.

## Known limits of this verification

- Source-derived arithmetic can show a deadline is unreachable or a cost is dominated; it cannot show a dispatcher path returns `OK`.
- No fixed-seed 365-day run was executed, so the "second season repeats" and "terminal state" claims are source-level only.
- Sibling entity reports (`manure/lagoon`, `manure/pit`, `manure/stockpile`, `manure/compost-windrow`, `manure/waste-duty`) were read only for finding vocabulary and were not treated as evidence; every claim here was re-derived from `src/`.
