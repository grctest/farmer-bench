# Findings and fixes — broilers

Severity: Critical = state corruption/harness crash/money mint/core-loop blocker; High = major missing consequence, exploitable bypass or material valuation failure; Medium = partial mechanic or hidden state; Low = localized schema/document/helper drift.

## B-1 — High — `send_to_processing` bypasses `meatChickenGrade` for broilers

**Finding.** `src/farmbench/tools/registry/markets.ts#send_to_processing` computes `const carcassGrade = species === 'feedlot' ? beefCarcassGradeForHerd(herd) : 'A'` and pays broilers `Math.round(weightLb * 0.72 * priceFor('meat-chicken'))`, with no `gradeMultiplier(carcassGrade)` leg. By contrast `src/farmbench/tools/registry/animal-care.ts#process_livestock` calls `meatChickenGrade({ avgWeightKg, healthPct, welfareScore, diseaseActive, quarantined })`, stamps `processingQuality` on the lot, and `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` regrades from that snapshot. Caller chain: `TOOL_REGISTRY` → `send_to_processing` → `livestockSaleGate` → `processorDeliveryAcceptance` → fixed-price receivable. Persisted before/after: a 300-head herd at `healthPct = 60`, `welfareScore` below the premium floor and no disease/quarantine is blocked by neither outlet, but `process_livestock` grades C (0.72 multiplier) while `send_to_processing` pays full weight value. Ledger/NAV effect: two different cash outcomes from one persisted truth; the weaker outlet is a material valuation bypass of the documented grade ladder. Evidence class: source-verified.

**Fix.** In `send_to_processing`, replace the `'A'` fallback with `meatChickenGrade({ avgWeightKg, healthPct: herd.healthPct ?? 100, welfareScore: welfare.score, diseaseActive: herd.disease !== undefined, quarantined: herd.disease?.quarantined === true })` and apply `gradeMultiplier(carcassGrade)` to the broiler payout, matching `process_livestock`.

**Positive regression.** A low-health broiler batch processed through either outlet yields the same cash and the same grade C receipt; `computeNav` agrees across outlets.

**Negative regression.** A caller `grade` or `avgWeightKg` argument cannot restore grade A; a quarantined or withdrawn batch remains refused by both outlets with the same gate code.

## B-2 — Medium — compounding disposal cost and pathogen pressure are inert under `standard`

**Finding.** `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` returns `state` unchanged unless `rulesetId === 'realism_v1'` or `extendedSystems.enableDisposalCompounding === true`. `disposalCompoundCharge` (growth toward `DISPOSAL_COMPOUND_CAP_CENTS = 30,000`, `DISPOSAL_COMPOUND_PATHOGEN = 'enteric'`) therefore has a live caller only in opt-in runs. The audited default is `standard`, so the prompt's compounding-disposal consequence is hidden state. Evidence class: source-verified; the `standard` byte-identical intent is committed-artifact via `README.md#Rulesets`.

**Fix.** Keep `standard` comparability intact but expose the deadline and would-be charge in the standard observation and sale-gate readout, and add a documented `enableDisposalCompounding` run flag so an auditor can opt in without changing ruleset.

**Positive regression.** With the flag enabled, a stale disposal clock posts one bounded fine and raises `enteric` outbreak pressure; the next Night reads the carried clock.

**Negative regression.** Without the flag, no compounding fine posts; repeated `advanceDisposalCompounding` calls cannot double-charge.

## B-3 — Medium — no ammonia state behind "ammonia-laden litter"

**Finding.** No `ammonia`, `NH3` or ppm symbol exists in `src/farmbench/engine` or `src/farmbench/tools`. The wet-litter consequence is `SpeciesDetailState.litterConditionPct` decayed by `advanceSpeciesChoresNight`; there is no separate atmospheric ammonia measurement, ventilation threshold or worker-exposure liability. Evidence class: source-verified (absence).

**Fix.** Add a persisted per-herd `ammoniaPpm` seam driven by litter condition, stocking density and ventilation, with a paid ventilation action and a health/mortality factor consumed by `herdDiscipline`.

**Positive regression.** A crowded, wet house raises ppm past a published threshold and health/gain drop until a paid ventilation round clears it.

**Negative regression.** A caller `ammoniaPpm` argument cannot clear the reading; no ppm effect appears on an unregistered flock with no litter seam.

## B-4 — Medium — no brooder/barn fire or feed/water spill state

**Finding.** No symbol models a broiler barn fire, smoke damage to `meat-chicken` lots, or feed/water spill with containment, cleanup cost and soil/water spread. `advancePredationNight`, `herdDiscipline` and `advanceSpeciesChoresNight` must not be read as fire/spill paths. Evidence class: source-verified (absence).

**Fix.** Add a persisted broiler incident seam with structural damage, contaminated lot grade, bounded cleanup postings and an observation naming the enabling tool.

**Positive regression.** A fire removes real pen capacity and downgrades exposed lots; cleanup posts once.

**Negative regression.** Litter decay alone never creates a spill notice or charge.

## B-5 — Medium — FCR is an advisory readout, not a priced consequence

**Finding.** `src/farmbench/engine/livestock-growth.ts#feedConversionAtWeight` is called only by `#speciesStageReport` (line 347), whose callers are `src/farmbench/engine/livestock-cohorts.ts#sireEpdHerdProjection` and `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`; no sale or penalty path multiplies cash by FCR. Feed efficiency actually reaches state through `herdDiscipline.gainMultiplier` and `evaluateRation.outputMultiplier`. The prompt's "feed-conversion loss" is therefore observable but not separately settled. Evidence class: source-verified.

**Fix.** Publish FCR on `processingQuality` and consume it in `meatChickenGrade`/payout, or document it explicitly as an advisory proxy in the tool readout.

**Positive regression.** A poor-FCR batch shows a lower realized payout per kg feed consumed.

**Negative regression.** A caller cannot pass a better FCR label to raise payout.

## B-6 — Low — late-sale window is a warning, not a valuation event

**Finding.** `src/farmbench/engine/livestock-sale-gate.ts#BROILER_LATE_SALE_AFTER_DAYS = 14` only sets `lateSaleFeedWaste: true` on an otherwise `OK` gate; weight bounds in `processorWeightBounds` (`[0.6, 1.4] × 3.5 kg`) may still admit an over-market bird. No direct haircut is applied for the wasted feed window. Evidence class: source-verified.

**Fix.** Apply a bounded late-sale payout discount in both processing outlets when `lateSaleFeedWaste` is true, and publish it in the receipt.

**Positive regression.** Selling after the window pays less than selling at day 49–63 with the same health/weight.

**Negative regression.** A fresh batch is never marked late by a prior batch's age stamp.

## Verified as current (not findings)

- `HERD_HOUSING_CAPS.broiler = 2500` (`src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`) and `HERD_MIN_CAPACITY_CAPS.broiler = 300` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_MIN_CAPACITY_CAPS`) bound the buy path; `placeChicks` checks `checkHousingCapacity` so a hatch cannot exceed the house.
- `src/farmbench/engine/livestock-ration.ts#BROILER_PHASES` uses 21/42-day cut-offs; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` reads the fed SKU, not a caller `phase` label.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` checks maturity last so an immature but quarantined batch is still refused with the quarantine code; `BROILER_MIN_MARKET_DAYS = 49` and the 90% market-weight leg are engine-owned.
- `src/farmbench/engine/livestock-processing.ts#processorDailyCapacity` always admits the largest herd, and `#processorCapacityGate` defers overflow instead of silently accepting it.
- `src/farmbench/engine/livestock-disease.ts#POULTRY_HPAI_SPECIES` includes `broiler`, but the natural draw requires `poultryHpaiDrawEnabled` under `realism_v1`; this is intentional comparability behavior, recorded as a coverage caveat.
- `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` is advisory; only `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` removes head for a death.
