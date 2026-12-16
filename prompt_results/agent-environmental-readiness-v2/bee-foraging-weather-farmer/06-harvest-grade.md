# Stage 6 - Harvest and grade

## What works (source-verified)

- `harvestApiaryHoney` records one successful harvest per apiary day, rejects same-day retries and zero-capacity attempts, and creates a saleable lot; `harvestCapacity` and `buyerStanding` bound it.
- `honeyGrade` grades from moisture, floral purity and crystallisation, with residue violations or >=25% smoke taint forcing `processing`; `BUYER_BAND_PREMIUM_PCT` is one band table shared by gate and sale.
- `honeyTradeBlocked` is the shared hold every outlet calls; honey withdrawal blocks sales.
- Extraction labour is priced from real wages or the owner rate.

## Gaps for an agent

- **Honey grade is not weather-driven**: the weather-depressed nectar reduces *quantity*, but grade depends on moisture/purity/crystallisation/taint, not on the season's forage weather (Medium - the prompt's caveat).
- Harvest is once per apiary day with no partial-lot readout of the remaining capacity (Low).

## Fix

Feed weather-derived storage conditions (humidity/temperature from the season) into the moisture used by `honeyGrade`, or explicitly document that grade is post-harvest-storage-only.

## Verdict

**Functional**: depressed nectar reduces extractable honey and settlement.
