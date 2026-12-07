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
