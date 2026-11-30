# Findings and fixes — broilers

Severity: Critical = state corruption/harness crash/money mint/core-loop blocker; High = major missing consequence, exploitable bypass or material valuation failure; Medium = partial mechanic, hidden state or helper-only seam; Low = localized schema/document/helper drift.

## B-2 — Medium — compounding disposal cost and pathogen pressure are inert under `standard` (STILL OPEN)

**Finding.** `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` returns `state` unchanged unless `rulesetId === 'realism_v1'` or `extendedSystems.enableDisposalCompounding === true`. `disposalCompoundCharge` (growth toward `DISPOSAL_COMPOUND_CAP_CENTS`, `DISPOSAL_COMPOUND_PATHOGEN = 'enteric'`) therefore has a live Night caller only on opt-in runs. The audited default is `standard`, so the prompt's compounding-disposal consequence is hidden state there. Mitigation in place: the Night publishes the would-be charge through `disposalCompoundingPreview` (surfaced in `get_herd_status` via `src/farmbench/tools/registry/foundation.ts`), and settlement is single-writer guarded by `disposalCompoundedMovementIds`. Evidence class: source-verified; the `standard` byte-identical intent is committed-artifact.

**Fix.** Keep `standard` comparability intact but expose the deadline and would-be charge in the sale-gate readout as well as status, and document the `enableDisposalCompounding` run flag in the operator guide so an auditor can opt in without changing ruleset.

**Positive regression.** With the flag enabled, a stale disposal clock posts one bounded fine and raises `enteric` outbreak pressure; the next Night reads the carried clock.

**Negative regression.** Without the flag, no compounding fine posts; repeated `advanceDisposalCompounding` calls cannot double-charge.

## B-4 — Medium — no broiler barn-fire or feed/water spill state mutation (STILL OPEN)

**Finding.** No symbol models a broiler barn fire, smoke damage to `meat-chicken` lots, or feed/water spill with containment, cleanup cost and soil/water spread. Generic seams exist nearby — `recordFertilizerSpill` / `mixingPadSpillOutcome` (mixing-pad only), the waste-system spill penalty/record path, and the dairy spill/fire seam — but no writer ties a fire or spill to broiler `HerdState.head`, `healthPct`, lot grade or confinement-facility condition. `advancePredationNight`, `herdDiscipline` and `advanceSpeciesChoresNight` must not be read as fire/spill paths. Evidence class: source-verified (absence).

**Fix.** Add a persisted broiler incident seam with structural damage, contaminated lot grade, bounded cleanup postings and an observation naming the enabling tool.

**Positive regression.** A fire removes real pen capacity and downgrades exposed lots; cleanup posts once.

**Negative regression.** Litter decay alone never creates a spill notice or charge.

## Resolved since prior audit

- **B-1 (High) — RESOLVED.** `send_to_processing` no longer hardcodes a broiler grade `'A'`. `src/farmbench/tools/registry/markets.ts` now derives `broilerGrade` from persisted weight/health/welfare/disease/quarantine plus state-derived FCR via `src/farmbench/engine/livestock-processing.ts#meatChickenGrade` and multiplies the 72%-dressing payout by `gradeMultiplier(broilerGrade)` — the same helper `process_livestock` uses. The same parity holds in `src/farmbench/tools/livestock/registry-livestock-depth.ts` and `src/farmbench/tools/registry/animal-care.ts`, and caller `grade`/`avgWeightKg` args are listed in `ignoredArgs`. Grade C broilers now settle identically at every outlet.
- **B-5 (Medium) — RESOLVED.** `src/farmbench/engine/livestock-growth.ts#feedConversionAtWeight` is no longer advisory-only for broilers: all three processing outlets pass state-derived FCR into `meatChickenGrade`, so poor feed efficiency is priced through the grade ladder and the payout.
- **B-6 (Low) — RESOLVED.** The late-sale window is now a valuation event. `src/farmbench/engine/livestock-sale-gate.ts#BROILER_LATE_SALE_AFTER_DAYS = 14` still flags `lateSaleFeedWaste`, and `src/farmbench/engine/livestock-processing.ts#applyLateSaleDiscountCents` applies the bounded 5% (`PROCESSOR_LATE_SALE_DISCOUNT_SHARE`) haircut at all three outlets with discount cents published on the receipt.
- **B-3 (Medium) — RESOLVED.** An ammonia readout now exists: `src/farmbench/engine/livestock-husbandry.ts#ammoniaPpmForHerd` derives ppm from bedding condition, over-cap crowding and ventilation airflow hours (capped by `AMMONIA_PPM_CAP`), and it is read inside the nightly `herdDiscipline` path. No standalone ventilation-liability action exists, but the "ammonia-laden litter" consequence is a live computed seam, not absent state.

## Verified as current (not findings)

- `HERD_HOUSING_CAPS.broiler = 2500` (`src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`) and `HERD_MIN_CAPACITY_CAPS.broiler = 300` bound the buy path; `placeChicks` checks `checkHousingCapacity` so a hatch cannot exceed the house.
- `src/farmbench/engine/livestock-ration.ts#BROILER_PHASES` uses 21/42-day cut-offs via `broilerPhaseForAge`; `herdDiscipline` reads the fed SKU, not a caller `phase` label.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` checks maturity against `BROILER_MIN_MARKET_DAYS = 49` with the 90% market-weight leg engine-owned; caller weight/grade labels are ignored.
- `src/farmbench/engine/livestock-processing.ts#processorDailyCapacity` always admits the largest herd, and `processorCapacityGate` defers overflow instead of silently accepting it; `withProcessorSlotBooking` refuses a double-booked slot via `processorSlotLedgerKey` before `removeHeadAndValue` posts.
- `src/farmbench/engine/livestock-disease.ts#POULTRY_HPAI_SPECIES` includes `broiler`, but the natural draw requires `poultryHpaiDrawEnabled` under `realism_v1`; this is intentional comparability behavior, recorded as a coverage caveat.
- `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` is advisory; only `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` removes head for a death.
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` with `UNSOUND_LOT_GRADES` holds condemned lots at every outlet; ignored movement clear-flags are reported, not honoured.
