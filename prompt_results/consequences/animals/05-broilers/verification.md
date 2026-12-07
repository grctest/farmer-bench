# Verification — broilers

## Fixed identity
seed `1` (repeats 2, 3 intended), ruleset `standard`, opening "standard diversified farm",
observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`, horizon `365` days (`730` for batch carry-over). **Runtime not
re-probed**; no tests/lint/typecheck/`lat check`/provider were run.

## Verified from source (file:line)
- `livestock-ration.ts`: `BROILER_PHASES` (:113), `broilerPhaseForAge` (:120),
  `broilerPhaseReadout` (:130), `BUNK_CM_PER_HEAD` (:719), `assessBunkSpace` (:743),
  `heatIntakeFactor` (:925), `thermalBandsForDay` (:1110), `rationSwitchPenalty` (:460),
  `sizeWater` (:490), `assessColdWetNewborn` (:1273), `assessCreepZone` (:700).
- `livestock-processing.ts`: `swineCarcassGrade` (:357), `sheepCarcassGrade` (:402),
  `applyLateSaleDiscountCents` (:446), `PROCESSOR_LATE_SALE_DISCOUNT_SHARE` (:439),
  `meatChickenGrade` (:891), `processorDeliveryAcceptance` (:964),
  `withProcessorSlotBooking` (:227), `processorCapacityGate` (:110),
  `cullSettlementCents` (:589), `auctionSale` (:677).
- `livestock-sale-gate.ts`: `BROILER_MIN_MARKET_DAYS` 49 (:105),
  `BROILER_LATE_SALE_AFTER_DAYS` 14 (:107), late flag (:670-673), gate (:405).
- `poultry.ts`: growout 63 (:25), hatchery (:260), placement cap (:330-392),
  Night phase/age (:636-720), alerts (:723), next actions (:878).
- `species-husbandry.ts`: chores (:177), `performSpeciesChore` (:275), Night (:928).
- `animal-enterprises.ts#livestockProductLotAmounts` (:159).

## Queries used (rg patterns)
- `export (function|const) (BROILER_PHASES|broilerPhaseForAge|SPECIES_RATIONS|evaluateRation|rationSwitchPenalty|assessBunkSpace|sizeWater|thermalBandsForDay|heatIntakeFactor|BUNK_CM_PER_HEAD|...)`
- `BROILER_MIN_MARKET_DAYS|BROILER_LATE_SALE_AFTER_DAYS|LIVESTOCK_SALE_GATE_CODES|export function livestockSaleGate|CLINICAL_SICK_CODE|UNREPORTED_MOVEMENT_EVASION_FINE_CENTS`
- `export function (swineCarcassGrade|sheepCarcassGrade|...|meatChickenGrade|applyLateSaleDiscountCents|processorDeliveryAcceptance|...)`
- `"id": "(layer|broiler|sheep|swine)"` in `catalog/data/animals/animals.json`

## Could not verify
- Heat/ammonia coupling into broiler health (`ammoniaPpmForHerd` caller), hatchery→processing
  settlement, NAV/scoring, `care.ts` (unreadable in this environment), opening scenario
  (`engine/scenario.ts` unreadable) and `animals.json` (unreadable). These are recorded as
  **unverified**, not defects.
- Per-bird claims above the sentinel cap are bounded and not exercised.

## Evidence-class summary
source-verified: phase windows, grade derivation, processor gate, late discount, slot booking,
chore guards, reserve tiers.
committed-artifact: within-batch prevalence, disposal compounding, auction/processing fees,
calibrated FCR.
runtime-probed: none.
historical: opening herd absence (prompt-supplied).
