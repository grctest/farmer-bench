# Verification - fish pond

## Checked

- Source-first document read.
- Current source: `animal-enterprises.ts` constants (`POND_CAPITAL_CENTS_PER_ACRE`, `FINGERLING_COST_CENTS`, `FISH_FEED_CENTS_PER_FINGERLING`, `FISH_GROWTH_DAYS`, `FISH_CENTS_PER_LB`, `FISH_GRADE_MULTIPLIERS`, `MAX_FISH_PONDS`, `MAX_FINGERLINGS_PER_ACRE`, season days), `fishGrade`, `fishProvisionalPrice`, `fishLotConsumptionBlock`, pond harvest/sale handlers, `PROVISIONAL_REGISTER` fish row, `ANIMAL_IDS` absence.

## Not checked

- No test/provider/dispatcher probe. Water demand, 0.005 mortality, grade-to-cash, and second-cycle durability are unproven at runtime.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
