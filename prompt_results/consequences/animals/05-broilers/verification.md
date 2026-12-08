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

---

## Enhancement pass

Re-verified against current source (all source-verified, no runtime):

- B-01: `processorDeliveryAcceptance` still defaults `grade` to `input.carcassGrade ?? 'A'`
  (`livestock-processing.ts:1022`) and the input field is still declared (`:943-944`). The
  grade does not feed `priceMultiplier` (`:1014-1016`); all three live callers supply
  state-derived grades (`tools/registry/markets.ts:1544-1571,1644`;
  `tools/livestock/registry-livestock-depth.ts:611-634,661,879`). Corrected to Low.
- B-02: `meatChickenGrade` FCR leg still at `livestock-processing.ts:919-926`. New arithmetic
  proof that the `>= 2.2` branch is unreachable: `feedConversionAtWeight`
  (`livestock-growth.ts:194-205`) caps at `1.8 * 1.2 = 2.16`, and every live caller passes that
  value; calibrated broiler baseline is `1.8` (`calibrated-livestock.ts:64-69`).
- B-03: `broilerPhaseForAge` still uses `<=` (`livestock-ration.ts:125`); `broilerPhaseReadout`
  shares it (`:135`).
- B-04: `allocateProportionalShares` at `livestock-reserves.ts:513`; the deprecated alias
  `allocateSequentialShares` still exists at `:546-548`, so the "non-existent symbol"
  wording was corrected.
- NEW-01: `poultryAlerts` (`poultry.ts:723`) omits `enablingTool` on the placement, hatch,
  molt, shell and photoperiod alerts (`:774-813`).
- Heat coupling: `herdDiscipline` runs `heatFactorForHerd` for every species above 32 C
  (`livestock-husbandry.ts:215-250`) and the tick consumes the multiplier
  (`livestock-tick.ts:821-839`); ammonia debits health/mortality on stale litter
  (`livestock-husbandry.ts:534-546`). This retires the README's "not verified" caveat.
- `care.ts` is present and readable in this enhancement environment
  (`careStatus` :402, `herdIsNeglected` :456, `daysSinceShear` :390, `recordCareTask` :517);
  the earlier "unreadable" note was an environment artifact, corrected in gate-06.

Could not re-verify: NAV/scoring settlement, hatchery-to-processing end-to-end, and any
365/730-day runtime outcome (no dispatcher probe authorized; runtime not re-probed).

Read/grep queries used in this pass: `processorDeliveryAcceptance|meatChickenGrade|carcassGrade`,
`broilerPhaseForAge|BROILER_PHASES|allocateSequentialShares|allocateProportionalShares`,
`COHORT_MARKET_WEIGHT_KG`, `calibratedFeedConversionRatio|SPECIES_LIFECYCLE_BASELINES`,
`ammoniaPpmForHerd\(`, `heatIntakeFactor\(`, `processingQuality`, `DELIVERY_WELFARE_FLOOR`,
plus full reads of `livestock-processing.ts:840-1079`, `livestock-ration.ts:100-179`,
`livestock-growth.ts:40-219`, `calibrated-livestock.ts:35-164`, `poultry.ts:320-379,630-719,720-879`,
`species-husbandry.ts:160-379,440-659,1000-1079`, `livestock-husbandry.ts:173-322,500-579,1955-2034`,
`livestock-tick.ts:810-869`, `markets.ts:1490-1709,1780-1909`,
`registry-livestock-depth.ts:560-689,830-909`, `registry-livestock-sales.ts:530-599`,
`grade-discounts.ts`, `market-sale-paths.ts:1-80,715-740`, `food-safety.ts:1-40,40-169,370-449`,
`care.ts:1-80`, `predation.ts:100-139,210-345,380-434`, `wellbeing-system.ts:160-314,415-451`.

Evidence-class summary for the pass: source-verified 5 findings and the heat/ammonia
coupling; committed-artifact unchanged; runtime-probed none; historical none relied on.
No finding was invalidated. Verdict unchanged: Partially functional.
