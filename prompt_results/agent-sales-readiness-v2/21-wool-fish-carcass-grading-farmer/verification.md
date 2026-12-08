# Verification - 21 wool / fish / carcass grading

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
No dispatcher probe or live model provider was run; runtime behaviour is **not re-probed**.

## What was verified

- All prompt-cited symbols exist in current source and have callers: `WOOL_CENTS_PER_LB`
  (`animal-enterprises.ts:31`), `fishGrade` (`:386`), `gradeMultiplier`/`GRADE_MULTIPLIERS`
  (`market-sale-paths.ts:725-740`), `processorDeliveryAcceptance`
  (`livestock-processing.ts:964`).
- Grade and welfare multipliers feed settlement revenue and the ledger posting.
- Fish grade reaches cash at harvest and at sale.
- Caller price/grade arguments are ignored or rejected (`registry-livestock-sales.ts:411-447`,
  `markets.ts:1612-1622`).

## What could not be verified

- The catalog product rows (wool/fish/carcass prices) were not independently read in this
  environment, so catalog membership and the exact wool base price are unconfirmed.
- The realised seed-1 cash gap between high and low grade/yield lots (no probe authorized).

## Queries used

- `rg 'WOOL_CENTS_PER_LB|fishGrade|gradeMultiplier|GRADE_MULTIPLIERS' src/farmbench`
- `rg 'processorDeliveryAcceptance|stoneBruiseDockagePct|rockIngestionOutcome' src/farmbench`
- `rg 'wool' src/farmbench`
- `rg 'dressing' src/farmbench`

## Evidence-class summary

source-verified: all technical claims above. committed-artifact: none. runtime-probed: none.
historical: none.

## Enhancement pass

Re-verified this pass, against current source only (no bun test, harness, dispatcher probe or
lat CLI):

- `WOOL_CENTS_PER_LB` (`animal-enterprises.ts:31`), wool lot stamping (`:285-289`,
  `animal-care.ts:633-638`), wool cash pricing (`registry-livestock-sales.ts:1102-1109`) and
  the reported unit price (`:1403`) - all still at the cited symbols.
- `fishGrade` (`animal-enterprises.ts:386`), fish grade reads (`:1370`, `:1627`),
  `FISH_GRADE_MULTIPLIER` (`:108-112`) and `GRADE_MULTIPLIERS`/`gradeMultiplier`
  (`market-sale-paths.ts:725-740`) - all still live.
- `processorDeliveryAcceptance` (`livestock-processing.ts:964-1024`) and the markets payout
  (`markets.ts:1712-1727`): the acceptance multiplier is still not applied there; but
  under/over-weight is refused, and the welfare premium is already applied once through
  `processorTransportSettlement` (`livestock-processing.ts:1136-1141`).
- Catalog read this pass: `catalog/data/products/livestock.json` has wool at 113 c/lb
  (`:83-89`), pork (`:99`), graded-carcass (`:163`), lamb (`:211`), meat-chicken (`:227`);
  there is **no** `fish` product row (fish is explicitly an out-of-catalog id,
  `catalog/schemas.ts:343-348`, priced provisionally via `catalog/provisional.ts:829`).
  This resolves the original "catalog rows not read" gap for wool and clarifies fish.

What could not be re-verified: the realised seed-1 cash gap between grade/yield lots (no
dispatcher probe authorized); runtime remains **not re-probed** (seed 42, standard diversified
farm, 365 days would be the fixed setup).

Queries used in this pass:

- `rg 'WOOL_CENTS_PER_LB|FISH_GRADE_MULTIPLIER|export function fishGrade|fishGrade\(' src/farmbench`
- `rg 'GRADE_MULTIPLIERS|export function gradeMultiplier' src/farmbench`
- `rg 'processorDeliveryAcceptance|priceMultiplier' src/farmbench/engine/livestock-processing.ts`
- `rg 'processorDeliveryAcceptance|priceMultiplier|transportOutcome|processorStanding' src/farmbench/tools/registry/markets.ts`
- `rg 'priceMultiplier' src/farmbench/tools/livestock/registry-livestock-depth.ts`
- `rg 'WOOL_KG_PER_HEAD|WOOL_LB_PER_SHEEP_SHEARING|shearingYield' src/farmbench`
- `rg 'shearWool|sellFish\(' src/farmbench`
- `rg 'fishLotConsumptionBlock|productId === .fish.' src/farmbench`
- `rg 'dressing' src/farmbench`
- `rg '"id": "(fish|wool|pork|graded-carcass|lamb|meat-chicken)"' catalog/data/products`

Evidence-class summary for the pass: source-verified - all dispositions and both new findings;
committed-artifact - catalog JSON rows read directly; runtime-probed - none; historical - none.
