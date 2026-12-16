# Stage 6 - Harvest and grade

## What works (source-verified)

- `harvestApiaryHoney` requires the evening phase, excludes colonies rented for pollination, records one harvest per apiary day, and creates a saleable lot; `harvestCapacity` and `buyerStanding` bound the lot.
- `honeyGrade` grades A/B/C/processing from moisture, floral purity and crystallisation, with residue/smoke forcing processing; `honeyTradeBlocked` and withdrawal gates hold sales.
- Floral purity defaults derive from bloom activity (92/88/80%), so bloom state does reach grade inputs (calibrated-livestock/`settleApiaryWinterAndStorage` doc in lat.md).

## Gaps for an agent

- The bloom-derived purity defaults are flat per class rather than tied to the actual pollen sources in range, so grade only loosely reflects the bloom calendar (Low).
- Harvest is capped daily; no partial-lot remaining-capacity readout (Low).

## Verdict

**Functional**: bloom-driven flow changes extractable honey and settlement.
