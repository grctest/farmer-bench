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
