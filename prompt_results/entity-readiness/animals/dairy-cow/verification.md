# Verification - dairy cow

## Checked

- Source-first document read.
- Current source: `animals.json` dairy row and facilities, herd caps, `SPECIES_RATIONS.dairy_cow` + `TMR_COMPONENTS`, growth curves/baselines, `BREEDING_WINDOWS`, `dairyDryOffDue`, `milkSccDiscountFactor`/`MILK_SCC_THRESHOLDS`, `milkGrade`, `milkOutletBlock`, `tankDumpNotice`, `dairyTankTick`/`nextTankTempC`, `headWeightedTankTempC`, `bulkTankObservation`, `DAIRY_ADDED_PATHOGENS`, sale gate.

## Not checked

- No test/provider/dispatcher probe. Division-III price, SCC band cents, HPAI hold, dry-off ray and second-lactation durability are unproven at runtime.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
