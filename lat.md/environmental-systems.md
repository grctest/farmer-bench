# Environmental systems

Manure, nutrient plans, waste handling, and worker safety add regulatory and biological constraints.

These systems impose real costs and legal exposure, and they feed nutrient accounting and compliance. See [[compliance-trade#Compliance filings]] and [[crops#Nutrients and fertilizer]].

## Manure management

Large animal operations require nutrient management plans, fees, and status tracking.

[[src/farmbench/engine/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD]] sets the threshold and [[src/farmbench/engine/manure-management.ts#manureManagementStatus]] reports standing. [[src/farmbench/engine/manure-management.ts#manureManagementAnnualFeeCents]] prices fees, and [[src/farmbench/engine/state/manure-state.ts#ManureApplicationRecord]] stores applications. Above the threshold an operation owes [[src/farmbench/engine/manure-management.ts#MMP_INITIAL_FILING_FEE_CENTS]] plus an annual fee bounded by [[src/farmbench/engine/manure-management.ts#MMP_ANNUAL_FEE_MIN_CENTS]] and [[src/farmbench/engine/manure-management.ts#MMP_ANNUAL_FEE_CAP_CENTS]], due in [[src/farmbench/engine/manure-management.ts#manureManagementAnnualFeeDueYears]].

## Manure application

Application converts manure into nutrients, subject to setback and winter-ban rules.

[[src/farmbench/engine/manure-application.ts#calculateManureNutrients]] derives N/P/K, and [[src/farmbench/engine/manure-application.ts#manureSetbackCheck]] enforces distances from [[src/farmbench/engine/manure-application.ts#MANURE_SETBACK_M]]. [[src/farmbench/engine/manure-application.ts#isWithinProvisionalWinterManureBan]] blocks unsafe timing. [[src/farmbench/engine/manure-application.ts#isManureApplicationMethod]] and [[src/farmbench/engine/manure-application.ts#manureProfileIdForSpecies]] select the method and species profile, and [[src/farmbench/engine/manure-application.ts#manureIncorporationTiming]] cuts efficacy when surface broadcast is left unincorporated.

## Waste handling

Waste collection, spills, and dead-stock deadlines are scheduled obligations with penalties.

[[src/farmbench/engine/waste-system.ts#WASTE_COLLECTION_INTERVAL_DAYS]] sets cadence and [[src/farmbench/engine/waste-system.ts#wasteCollectionDue]] schedules pickups. [[src/farmbench/engine/waste-system.ts#nextCollectionDay]] plans ahead, and [[src/farmbench/engine/waste-system.ts#WASTE_SPILL_BASE_PENALTY_CENTS]] prices spills. [[src/farmbench/engine/waste-system.ts#WASTE_DUTY_REGULATIONS]] and [[src/farmbench/engine/waste-system.ts#wasteDutyCostCents]] price each duty; a reportable spill must be contained within [[src/farmbench/engine/waste-system.ts#SPILL_RESPONSE_HOURS]], dead stock gets a severity-scaled [[src/farmbench/engine/waste-system.ts#deadStockDeadlineHours]], and a notice-to-comply accrues [[src/farmbench/engine/waste-system.ts#noticeFineCents]] past its deadline. [[src/farmbench/engine/waste-system.ts#pollutionLiabilityCents]] nets a penalty against rider cover, and [[src/farmbench/engine/waste-system.ts#wasteInspectionOutcome]] reports the seeded sample.

## Worker safety

Safety certifications, hazard rates, and incident records gate dangerous work.

[[src/farmbench/engine/safety.ts#SAFETY_CERTIFICATIONS]] lists required certifications, and [[src/farmbench/engine/safety.ts#evaluateWorkSafety]] gates assignment. [[src/farmbench/engine/safety.ts#safetyHazardRate]] and [[src/farmbench/engine/safety.ts#recordSafetyIncident]] price and record incidents. `bin_entry` enforces confined-space gates with [[src/farmbench/engine/drying.ts#binEntryAllowed]] and records denied entries; [[src/farmbench/engine/drying.ts#mycotoxinRiskIndex]] supplies a dust/fire-risk readout. [[src/farmbench/engine/safety.ts#SAFETY_INSPECTION_INTERVAL_DAYS]] sets a 90-day cadence driven by [[src/farmbench/engine/safety.ts#safetyInspectionDue]], and [[src/farmbench/engine/safety.ts#certifiedRateMultiplier]] halves the hazard rate for certified operators. `get_safety_status` exposes required certifications, worker coverage, incident count, and recent safety and regulatory notices through [[src/farmbench/tools/registry/observe.ts#observeToolEntries]].
