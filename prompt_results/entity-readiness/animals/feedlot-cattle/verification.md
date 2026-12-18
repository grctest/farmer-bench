# Verification - feedlot

## Basis

- **Fixed persona:** seed string `farmbench`, ruleset `realism_v1`, opening `buildStartingState(catalog)` at `standard` difficulty (10,000,000 cents), horizon 365 days / 1,460 ticks.
- **No runtime probe.** No `bun test`, no dispatcher call, no provider. A probe would need explicit operator authorization; none was given. Runtime claims are therefore marked not re-probed / unproven.
- **Documents read:** all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus `README.md` and `CHANGELOG.md`.
- **Source read:** `src/farmbench/catalog/animals.ts`, `catalog/schemas.ts`, `catalog/data/animals/animals.json`, `engine/calibrated-livestock.ts`, `engine/livestock-constants.ts`, `engine/livestock.ts`, `engine/livestock-tick.ts`, `engine/livestock-tick-helpers.ts`, `engine/livestock-ration.ts`, `engine/livestock-husbandry.ts`, `engine/livestock-growth.ts`, `engine/livestock-cohorts.ts`, `engine/livestock-disease.ts`, `engine/livestock-health.ts`, `engine/livestock-welfare.ts`, `engine/livestock-processing.ts`, `engine/livestock-sale-gate.ts`, `engine/livestock-detail-tick.ts`, `engine/livestock/call-vet.ts`, `engine/care.ts`, `engine/routine-husbandry.ts`, `engine/predation.ts`, `engine/manure-management.ts`, `engine/manure-storage.ts`, `engine/automation-effects.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `engine/tick.ts`, `engine/scoring.ts`, `engine/state/invariants-livestock.ts`, `tools/livestock/livestock.ts`, `tools/livestock/registry-livestock-sales.ts`, `tools/livestock/registry-livestock-husbandry.ts`, `tools/livestock/registry-livestock-followups.ts`, `tools/registry/markets.ts`, `tools/registry/animal-care.ts`, `tools/registry/housing.ts`, `tools/registry/manure.ts`, `tools/registry/predation.ts`.

## Evidence-class tally

- **source-verified:** all stage traces and findings above.
- **committed-artifact:** `tests/unit/entity-readiness/animals-feedlot-cattle.test.ts` (asserts the `beef_feedlot` alias works; contradicted by current source and not run); prior audit files in this folder (Dec 16), read only as historical leads.
- **historical:** the prior audit's stage summaries and finding ids F-F1..F-F6; every one was re-derived from source rather than trusted.
- **runtime-probed:** none.

## What was checked

- Catalog row identity (`feedlot`, `Feedlot`, units `0-60`, 120000c, 10 kg feed, 40 L water, 20 kg manure) and the two beef manure facilities (600 CFO, 1,000 non-CFO).
- `parseAnimalCatalog` duplicate and species-reference checks; `ANIMAL_IDS`.
- `buy_livestock` registration, schema, handler, caps, cash check, ledger, herd id high-water, starter reserve.
- `HERD_CAPACITY_CAPS` and `HERD_HOUSING_CAPS` agreement (60).
- `createLivestockSystem` is the tick system.
- `SPECIES_RATIONS.feedlot`, `evaluateRation`, `rationSwitchPenalty`, `heatIntakeFactor`, `cattlePhaseForAgeDays`, `cattlePhaseGainFactor`, and their consumers in `herdDiscipline`/`advanceHerdForTick`.
- `SPECIES_GROWTH_CURVES.feedlot`, `weightAtAgeKg`, `FEEDLOT_PURCHASE_WEIGHT_KG`, `ageFromWeightDays`, `CALIBRATED_*_WEIGHT_KG`, `cohortGrowthPotentialKg`, `settleMortality`.
- `cullClassForHerd`, `livestockSaleGate`, `beefCarcassGrade(ForHerd)`, `processorDeliveryAcceptance`, `processorWeightBounds`, `gradeMultiplier`, `GRADE_DISCOUNTS`, and the two carcass outlets.
- `recordTreatment`, `withdrawalTicksRemaining`, `saleGateForHerd`, `advanceHerdDisease`, `herdWelfare`, `callVetLivestock`, clinical sickness.
- `CARE_TASK_SPECS`, `ROUTINE_PROCEDURES`, `applyRoutineProcedure`, `penConditionBand/GainFactor`, `checkBarnHygiene`.
- Manure pool, storage Night pass, `apply_manure` winter/setback/incorporation rules, MMP status, AU capacity.
- `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` existence and wiring.

## What was not checked

- Any executed run, tick, tool call or text search over a live index.
- The year-boundary persistence of NAV, receivables and manure; the second-cycle durability; exact once-only behavior of the depopulation indemnity and disposal duties.
- The actual yield of a Pen at seed `farmbench` (the 180-day 380->650 path is arithmetic, not a measured run).
- The committed test suite - deliberately not run.

## Residual risk

- The carcass-outlet discrepancy (FB-F2) makes every economic statement about this pen depend on which outlet the agent chooses.
- If the `beef_feedlot` alias is restored but the schema union is not, provider calls still fail; both halves of FB-F1 must be fixed together.
- A facility bound at purchase may begin to matter if another subsystem later starts reading `herd.facilityId`; today it does not.
