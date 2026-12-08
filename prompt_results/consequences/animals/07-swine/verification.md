# Verification — swine

## Fixed identity
seed `1` (repeats 2, 3 intended), ruleset `standard`, opening "standard diversified farm",
observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`, horizon `365` days (`730` for persistent herd/carcass state).
**Runtime not re-probed**; no tests/lint/typecheck/`lat check`/provider were run.

## Verified from source (file:line)
- `livestock-processing.ts`: `swineCarcassGrade` (:357), `swineCarcassGradeForHerd` (:382),
  `sheepCarcassGrade` (:402), `applyLateSaleDiscountCents` (:446), `DELIVERY_WELFARE_FLOOR`
  (:481), `cullSettlementCents` (:589), `auctionSale` (:677), `meatChickenGrade` (:891),
  `processorDeliveryAcceptance` (:964-1023), `withProcessorSlotBooking` (:227),
  `processorCapacityGate` (:110).
- `species-husbandry.ts`: `detailKindFor` (:265-272), `performSpeciesChore` (:275-303),
  `SPECIES_CHORES` (:177-241), `advanceSpeciesChoresNight` (:928).
- `livestock-reserves.ts`: `conditionDrift` (:138), `dailyMortality` (:196),
  `hungerTierForShare` (:435), `thirstTierForShare` (:445).
- `grazing.ts`: swine manure 1.5 kg (:143), `MANURE_CAPTURE_SHARE` (:147), `penManureKgPerDay`
  (:595), `penManureZoneSpread` (:642).
- `livestock-ration.ts`: `BUNK_CM_PER_HEAD` (:719), `assessBunkSpace` (:743),
  `herdRationStatus` (:1534), `rationSwitchPenalty` (:460), `sizeWater` (:490),
  `heatIntakeFactor` (:925), `assessColdWetNewborn` (:1273), `assessCreepZone` (:700).
- `livestock-breeding.ts#advanceHerdGestation` (:241).
- `compliance.ts#sweepMmpDeadlines` (:632), `#INSPECTION_FINE_CENTS` (:816), `#recordViolation` (:906).
- `livestock-sale-gate.ts#livestockSaleGate` (:405), `#LIVESTOCK_SALE_GATE_CODES` (:67).
- `tools/registry/foundation.ts:350` calls `assessBunkSpace`.

## Queries used (rg patterns)
- `export (function|const) (SPECIES_RATIONS|evaluateRation|herdRationStatus|BUNK_CM_PER_HEAD|assessBunkSpace|sizeWater|rationSwitchPenalty|FEED_HAZARD_CODES|assessFeedHazard|heatIntakeFactor|heatFactorForHerd|assessColdWetNewborn|assessCreepZone|cullPriceCurve)`
- `export function (swineCarcassGrade|sheepCarcassGrade|...|processorDeliveryAcceptance|...)`
- `export (function|const) (grazePaddock|...|penManureKgPerDay|penManureZoneSpread|...)`
- `lamenessScoreForHerd|fleeceConditionGrade|applyMineralTick|penManureZoneSpread|assessBunkSpace`

## Could not verify
- `src/farmbench/engine/care.ts` (unreadable here): `careStatus`, `daysSinceFed`,
  `daysSinceWater`, `PEN_CLEANING_INTERVAL_DAYS`, `penCleaningDueDays`, `herdIsNeglected`
  are treated as **unverified**.
- `advanceHerdForTick` / `settleMortality`, gestation farrowing callers, piglet cold-wet
  callers, and NAV/scoring were not re-read.
- `engine/scenario.ts` and `catalog/data/animals/animals.json` are unreadable here, so the
  catalog row (aliases, feeds, cap) is prompt-supplied.
- A grep anomaly was observed (a call site in a readable file was not returned for one
  symbol), so "no caller" is never asserted from grep alone.

## Evidence-class summary
source-verified: pork carcass grade, processor acceptance/reasons, manure constants,
bunk space, condition/mortality clamps, species-chore rejection of swine.
committed-artifact: pen-to-pen disease, stamp migration, processing fees, pen remediation.
runtime-probed: none.
historical: catalog aliases and cap, prior audit context (none present).

---

## Enhancement pass

Re-verified against current source (source-verified, no runtime):

- P-01: `detailKindFor` returns `null` for swine (`species-husbandry.ts:265-272`) and
  `performSpeciesChore` rejects before the `mortality_pickup` exemption (`:288-292`).
  The claim "no recovery path" was corrected: `husbandry_task task=dispose` is reachable
  (`animal-care.ts:683-758`) and clears the disposal clock for a fee.
- P-02: `swineCarcassGradeForHerd` passes only `quarantined` (`livestock-processing.ts:382-390`);
  the processor gate also refuses clinical sickness/quarantine/withdrawal
  (`:964-998`). Both live outlets run `livestockSaleGate` first
  (`markets.ts:1419`, `animal-care.ts:1293`), so the severity was re-graded to Low.
- P-03: `grade: input.carcassGrade ?? 'A'` (`livestock-processing.ts:1022`) confirmed;
  the grade is not part of `priceMultiplier` (`:1014-1016`) and all callers pass
  state-derived grades (`markets.ts:1644`, `registry-livestock-depth.ts:661,879`).
  Re-graded Low; duplicate of 05-broilers B-01.
- P-04: `COHORT_MARKET_WEIGHT_KG.swine` is `140` (`livestock-health.ts:282-287`), so the
  underweight guard at `livestock-processing.ts:373-377` is live today.
- `care.ts` was read in this pass (`daysSinceFed` :318, `daysSinceWater` :323,
  `PEN_CLEANING_INTERVAL_DAYS` :346, `penCleaningDueDays` :348, `herdIsNeglected` :456),
  retiring the earlier "unreadable" caveat.

Could not re-verify: gestation/farrowing runtime callers, manure-zone settlement, NAV/scoring,
and any 365/730-day runtime outcome (runtime not re-probed).

Read/grep queries in this pass: `livestockSaleGate|clinicalSick|withdrawalActive|quarantined`,
`swineCarcassGrade|processorDeliveryAcceptance|carcassGrade`, `dispose`,
`recordCareTask|lastWaterCheck`, `COHORT_MARKET_WEIGHT_KG`; full reads of
`livestock-processing.ts:300-459,840-1079`, `livestock-health.ts:275-314`,
`species-husbandry.ts:160-379`, `animal-care.ts:520-759,1290-1430`,
`registry-livestock.ts:410-566,1760-1999`, `livestock-sale-gate.ts:600-692`,
`care.ts:1-80`, `grade-discounts.ts`, `predation.ts:260-345`.

Evidence-class summary for the pass: source-verified 4 findings; runtime-probed none;
committed-artifact unchanged; no finding invalidated. Verdict unchanged: Partially
functional.
