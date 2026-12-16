# Stage 4 — Quality

Question: do `potatoBlightQuality` and the timing adjustment reach harvest grade and cure outcome?

## What works

- **source-verified** `potatoBlightQuality(pressure)` = `clamp(1 − 0.6 × pressure, 0.4, 1)` is multiplied into the stand's daily/harvest quality in the agronomy pass (`agronomy.ts:1758`), so it reaches biological yield and the harvest quality overlay.
- **source-verified** `potatoCureOutcome({soilTempC, daysDelayed, blightPressure, cumulativeQuality, daysBeforeMaturity, excessNitrogenFactor})` returns storability 0.45–0.95 and curing days, and is consumed by the potato grade path (`crop-quality.ts:229`, `:965`) with a grade cap for early lifting.
- **source-verified** the timing adjustment returns its own grade at harvest, so a missed window can force sample grade independently of the quality product.

## Gaps

- Two grade authorities (the timing adjustment's `grade` and `potatoCureOutcome`'s grade) are combined at harvest without a published worst-of rule; the lot can carry different grades from different readers.
- Cure days depend on soil temperature but storability loss per 30 days is computed once; warm storage after curing is the separate root-cellar multiplier.

## Fix

- Publish one worst-of potato grade resolution at harvest and cite both sources in the lot provenance.
