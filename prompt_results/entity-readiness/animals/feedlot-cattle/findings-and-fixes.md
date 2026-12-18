# Findings and fixes - feedlot

Evidence classes: **source-verified** (read from current source), **committed-artifact** (existing test/report), **historical** (prior audit). Nothing here is runtime-probed. Ranks follow the prompt: Critical / High / Medium / Low.

## FB-F1 - High - `beef_feedlot` is advertised but never resolves

- **Evidence (source-verified):** `src/farmbench/tools/livestock/livestock.ts:111` advertises "feedlot or alias beef_feedlot". `src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES` (lines 127-149) has no `beef_feedlot` key, so `normalizeLivestockSpeciesId('beef_feedlot')` returns `beef_feedlot` and `canonicalSpeciesId` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1680-1683`) passes it straight to a catalog lookup that fails with `UNKNOWN_SPECIES` (lines 1822-1827). The provider schema's species union is `ANIMAL_IDS`, which excludes `beef_feedlot` (`src/farmbench/catalog/schemas.ts:319-329`), so a native call is rejected even earlier. `beef_feedlot` is a valid `CalibratedSpeciesId` (line 29) but `normalizeCalibratedSpeciesId('beef_feedlot')` returns undefined, so the calibrated id is not accepted by its own resolver.
- **Impact:** an advertised species name is unusable; a documented path is dead. The committed test `tests/unit/entity-readiness/animals-feedlot-cattle.test.ts:138-153` asserts the opposite and cannot be passing on current source (committed-artifact, not run).
- **Fix:** add `beef_feedlot: 'feedlot'` to `SPECIES_ID_ALIASES` in `src/farmbench/engine/calibrated-livestock.ts`; add `Type.Literal('beef_feedlot')` (or map it in the handler schema) to the `buy_livestock` species union in `src/farmbench/tools/livestock/livestock.ts`; optionally have `normalizeCalibratedSpeciesId` accept its own published calibrated ids.
- **Regression:** positive - `canonicalSpeciesId('beef_feedlot') === 'feedlot'` and `buy_livestock {species:'beef_feedlot', head:60}` returns OK with `speciesId: 'feedlot'`. Negative - an unrelated alias still returns `UNKNOWN_SPECIES` and posts no ledger entry (mirrors the existing negative at test lines 155-167).

## FB-F2 - High - The two graded-carcass outlets price different pounds

- **Evidence (source-verified):** `send_to_processing` prices `avgWeightKg x 2.20462 x 0.62 x 210 x gradeMultiplier` (`src/farmbench/tools/registry/markets.ts:1650-1695`), i.e. dressed carcass pounds. `process_livestock` mints a graded-carcass lot whose quantity is `round(head x avgWeightKg / KG_PER_LB)` - live pounds - valued at 210c/lb (`src/farmbench/engine/animal-enterprises.ts:159-195`; `src/farmbench/tools/registry/animal-care.ts:1332-1340`), and `sell_product` settles it at that quote x grade (`src/farmbench/tools/livestock/registry-livestock-sales.ts:646-701`). At 650 kg the process route is worth 1/0.62 = 1.61x the processor route for the same animal.
- **Impact:** economically exploitable and materially misleading: the agent's choice of outlet, not the animal, decides a 62% payout difference.
- **Fix:** publish one dressing basis next to `beefCarcassGrade` in `src/farmbench/engine/livestock-processing.ts` (e.g. `BEEF_CARCASS_DRESSING_SHARE = 0.62`) and use it in both `markets.ts#send_to_processing` (replacing the literal 0.62) and `animal-care.ts#process_livestock` when computing lot quantity for carcass products (or pass an explicit `weightBasisKg` into `livestockProductLotAmounts`).
- **Regression:** positive - the same 650 kg pen quotes the same pre-grade cents at both outlets. Negative - a caller `avgWeightKg`/`grade` argument still cannot shift either quote.

## FB-F3 - Medium - The purchase facility is undiscoverable and write-only

- **Evidence (source-verified):** `buy_livestock` reads `facilityId` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:2039`) and stamps `herd.facilityId` (`2235`), but its provider schema does not declare `facilityId` (`src/farmbench/tools/livestock/livestock.ts:112-147`) and no source reads `herd.facilityId`. MMP classification reads `housing.facilityId` instead (`src/farmbench/engine/manure-management.ts:214-222`). The facility capacity branch (`registry-livestock-sales.ts:2055-2070`) is unreachable for feedlot because the 60-head species cap is checked first (`1884-1897`) against facilities rated 600/1,000 head.
- **Impact:** the advertised facility choice at placement affects neither manure handling nor compliance; only a separately created housing entry does.
- **Fix:** declare `facilityId` in the `buy_livestock` schema; make the bound facility consequential by either having `manureManagementStatus` count `herd.facilityId` as an AU source (mirroring housing) or by attaching the herd to a housing instance that carries it. Document or remove the inert capacity branch.
- **Regression:** positive - buying with `facility_beef_confinement_barn` makes MMP status report the 600-AU CFO capacity; negative - buying with the open lot reports no CFO AU, and an unknown facility id is refused with `UNKNOWN_ID` before cash moves.

## FB-F4 - Medium - No pre-purchase facility/THI/pen-condition brief

- **Evidence (source-verified):** the success payload of `buyLivestock` carries herd id, species, head, costs, housing, age and lactation only (`registry-livestock-sales.ts:2376-2400`). No facility headroom, stocking density, THI band or pen-condition factor is returned before the irreversible debit. The pen-condition band is only observable after the herd exists (`src/farmbench/engine/observe-views.ts:4234-4241`).
- **Impact:** the agent commits cash, head and housing without seeing the state that will price the finish.
- **Fix:** extend `buyLivestock` result data with a `placementBrief` derived from state: housing/facility headroom, `head / HERD_HOUSING_CAPS.feedlot`, today's THI band from `weatherForRunDay`, and `penConditionGainFactor` for the chosen facility. No new authority - read the existing helpers.
- **Regression:** positive - an over-warm, near-cap placement shows a warning in the brief. Negative - a normal placement shows no warning and the state/ledger outcome is unchanged.

## FB-F5 - Medium - Age-based phase bands mismatch the 180-day finish

- **Evidence (source-verified):** `cattlePhaseForAgeDays` is by age since birth (`src/farmbench/engine/livestock-ration.ts:135-142`); purchase age is 180 (`registry-livestock-sales.ts:1961-1969`), so a full 180-day finish ends at age 360, still `grower`. `cattlePhaseGainFactor` is only applied when `feedLot.phase` is declared (`livestock-husbandry.ts:334-354`; `livestock-ration.ts:148` returns 1 for undefined). `weightAtAgeKg('feedlot', 180)` is 650 while a bought 180-day feeder weighs 380 (`livestock-growth.ts:44, 179-203`).
- **Impact:** the phase label is wrong for the actual finish stage; correct starter feeding is docked 0.8; an agent that omits the phase avoids the discipline; and the age stamp contradicts the placement weight.
- **Fix:** derive the feedlot phase from days-on-feed (`daysSinceBirth - WEAN_MIN_AGE_DAYS.feedlot`) in `cattlePhaseForAgeDays` or at its call sites, and stamp `daysSinceBirth` from `ageFromWeightDays(speciesId, FEEDLOT_PURCHASE_WEIGHT_KG)` rather than the 180-day wean floor.
- **Regression:** positive - a day-180 feeder fed a starter ration after day 90 takes the 0.8 factor. Negative - a correctly phased pen keeps factor 1, and an unweighed pen starts from its purchase weight (380), not the 650 age-curve weight.

## FB-F6 - Medium - Pen condition exists only for predation-registered herds

- **Evidence (source-verified):** `penConditionPct` defaults to 90 (`src/farmbench/engine/livestock-husbandry.ts:1839-1842`), the clean band. Bedding condition decays only inside `advancePredationNight` for herds carrying a `predation` seam (`src/farmbench/engine/predation.ts:885-908`). A feedlot with no `manage_predation register` therefore always reads `clean` and never takes the mud/wet/frozen gain penalty, whatever the weather, manure or stocking.
- **Impact:** the headline feedlot physical penalty is opt-in and disconnected from the pen's actual condition.
- **Fix:** maintain a pen-condition value on every confined feedlot herd from weather (precip, tMinC), bedding/manure and density, or default `penConditionPct` below clean when a confined pen is wet. Keep `penConditionGainFactor` as the single band authority.
- **Regression:** positive - a wet, unmanaged 60-head pen shows `muddy` and a 0.85 gain factor. Negative - a dry clean pen stays `clean` at 1.0.

## FB-F7 - Medium - `pen_cleaning` does not restore pen condition

- **Evidence (source-verified):** `applyRoutineProcedure` charges, records and adjusts health for `pen_cleaning` (`src/farmbench/engine/routine-husbandry.ts:220-367`) but never writes `predation.beddingConditionPct`; only `checkBarnHygiene` restores bedding to 95 (`src/farmbench/engine/predation.ts:782-811`).
- **Impact:** the chore named "Clean housing pen" cannot fix the pen condition that cuts gain.
- **Fix:** have the `pen_cleaning` branch in `applyRoutineProcedure` (or its caller) reset `predation.beddingConditionPct` toward 95 (capped) and clear the pen-condition band, while leaving pest counts to the paid hygiene round.
- **Regression:** positive - after `pen_cleaning`, `penConditionGainFactor` returns 1. Negative - it cannot exceed the 95 hygiene ceiling or clear pests without `manage_predation action:hygiene`.

## FB-F8 - Medium - No feedlot late-sale window

- **Evidence (source-verified):** `lateSaleFeedWaste` is set only inside the broiler maturity block (`src/farmbench/engine/livestock-sale-gate.ts:699-738`); the shared `applyLateSaleDiscountCents` (5%) is therefore never applied to a feedlot (`src/farmbench/engine/livestock-processing.ts:438-463`; `markets.ts:1834-1841`). `cullClassForHerd` marks a feedlot ready up to share 1.4 with `monthsLate: 0` (`src/farmbench/engine/livestock-cohorts.ts:1550-1572`).
- **Impact:** holding a finished pen past market burns feed at FCR >= 6 with no late-sale signal or haircut, contrary to the "too late" side of the persona.
- **Fix:** extend the maturity block to feedlot: compute days past the 180-day finish or weight share > 1.0 and set `lateSaleFeedWaste`, so the shared discount and the readiness reason both fire.
- **Regression:** positive - a pen held 30 days past finish reports late sale and takes the 5% haircut. Negative - a pen sold at finish has no haircut.

## FB-F9 - Low - Heat does not raise water demand; one heat constant is unused

- **Evidence (source-verified):** `waterNeedPerHead = dailyWater/4 x droughtMultiplier` (`src/farmbench/engine/livestock-tick-helpers.ts:354-356`); heat only scales intake (`livestock-ration.ts:936-992`). `HEAT_BANDS.heatDangerThi` (`livestock-ration.ts:839`) has no consumer; the live warning uses `heatStressDanger` from `HEAT_STRESS_TEMP_C` (`src/farmbench/engine/livestock-depth.ts:280-283`).
- **Impact:** a hot day raises drinking need in reality but not in the sim; a published constant drifts from the live rule.
- **Fix:** multiply water need by a bounded factor derived from the same THI curve (documented as provisional), and either consume `heatDangerThi` in `heatStressDanger` or delete it.
- **Regression:** positive - a 38 C day needs more water per head than a 20 C day. Negative - a moderate day is byte-identical.

## FB-F10 - Low - Manure handling wage is swine-only

- **Evidence (source-verified):** the Night pass posts `MANURE_HANDLING_CENTS_PER_HEAD_DAY` labour only for `herd.speciesId === 'swine'` (`src/farmbench/engine/livestock-tick.ts:1689-1714`), while the comment above the accrual says the published per-head wage is posted at Night (`1651-1653`).
- **Impact:** a feedlot pen's daily manure handling is free labour, so its economics are understated relative to swine.
- **Fix:** apply the handling wage to every housed species that accrues manure (or rename the constant and the comment to make the swine scope explicit).
- **Regression:** positive - a feedlot Night posts `head x 1c` of labour. Negative - the same herd is not charged twice in one Night.

## Not re-reported (resolved or not defects)

- The phase gain penalty is **not** dormant: `cattlePhaseGainFactor` is consumed by `herdDiscipline` (`src/farmbench/engine/livestock-husbandry.ts:334-354`).
- The grass-only grade cap is **live** and is a feature, not a defect (`src/farmbench/engine/livestock-processing.ts:316-330`).
- Facility capacity (600/1,000) is enforced where it can bind (housing), though it is inert at the 60-head feedlot purchase gate.
