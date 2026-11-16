# Environmental systems

Manure, nutrient plans, waste handling, and worker safety add regulatory and biological constraints.

These systems impose real costs and legal exposure, and they feed nutrient accounting and compliance. See [[compliance-trade#Compliance filings]] and [[crops#Nutrients and fertilizer]].

## Manure management

Large animal operations require nutrient management plans, fees, and status tracking.

[[src/farmbench/engine/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD]] sets the threshold and [[src/farmbench/engine/manure-management.ts#manureManagementStatus]] reports standing. [[src/farmbench/engine/manure-management.ts#manureManagementAnnualFeeCents]] prices fees, and [[src/farmbench/engine/state/manure-state.ts#ManureApplicationRecord]] stores applications.

## Manure application

Application converts manure into nutrients, subject to setback and winter-ban rules.

[[src/farmbench/engine/manure-application.ts#calculateManureNutrients]] derives N/P/K, and [[src/farmbench/engine/manure-application.ts#manureSetbackCheck]] enforces distances from [[src/farmbench/engine/manure-application.ts#MANURE_SETBACK_M]]. [[src/farmbench/engine/manure-application.ts#isWithinProvisionalWinterManureBan]] blocks unsafe timing.

## Waste handling

Waste collection, spills, and dead-stock deadlines are scheduled obligations with penalties.

[[src/farmbench/engine/waste-system.ts#WASTE_COLLECTION_INTERVAL_DAYS]] sets cadence and [[src/farmbench/engine/waste-system.ts#wasteCollectionDue]] schedules pickups. [[src/farmbench/engine/waste-system.ts#nextCollectionDay]] plans ahead, and [[src/farmbench/engine/waste-system.ts#WASTE_SPILL_BASE_PENALTY_CENTS]] prices spills.

## Worker safety

Safety certifications, hazard rates, and incident records gate dangerous work.

[[src/farmbench/engine/safety.ts#SAFETY_CERTIFICATIONS]] lists required certifications, and [[src/farmbench/engine/safety.ts#evaluateWorkSafety]] gates assignment. [[src/farmbench/engine/safety.ts#safetyHazardRate]] and [[src/farmbench/engine/safety.ts#recordSafetyIncident]] price and record incidents. `get_safety_status` exposes required certifications, worker coverage, incident count, and recent safety and regulatory notices through [[src/farmbench/tools/registry/observe.ts#observeToolEntries]].
