# Stage 6 - Harvest and grade

## What works (source-verified)

- `harvestApiaryHoney` creates a saleable lot (one per apiary day), `honeyGrade` grades it, `harvestCapacity` and `buyerStanding` bound it, and `honeyTradeBlocked` holds risky honey.
- Drought-depressed nectar reduces the quantity available to harvest (through colony stores), so it reaches extractable honey and cash.
- Residue/withdrawal gates and smoke taint are priced.

## Gaps for an agent

- Grade is not weather-driven (see the bee-foraging audit M3), so a desiccating drought changes quantity but not grade (Low).
- The drought's effect on floral purity (fewer species in bloom) is not modelled; purity defaults from bloom activity only (Low).

## Verdict

**Functional** for quantity and settlement.
