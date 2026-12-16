# Stage 3 — Local nutrient deposit

Question: driven with half the field at a doubled rate, does only the worked zone gain N/P/K and burn locally?

## What works

- **source-verified** `applyFertilizerToZones` (spatial-nutrients-spray-health.ts:519-580) maps
  only `targetZoneIds` and leaves every non-target zone untouched: "untouched zones keep their
  soil - the clean half of a half-field pass never dilutes" (:506-510).
- **source-verified** the rate is capped by `coverageCappedRate(rate, workedFraction)` =
  `rate * min(1, workedFraction)` (:488-504), so a 2x rate over half a field deposits at most the
  full-field equivalent, not double.
- **source-verified** the log records `ratePerAcre: effectiveRate` and `workedFraction`, so the
  settlement is auditable per zone.
- **source-verified** burn is then evaluated per cell from each cell's own pool (kernels.ts:129),
  so the fertilized zone burns and the clean zone does not.

## Gaps

- Because the cap is `min(1, workedFraction)`, a 2x rate on a half-worked pass is capped to 1x overall, not applied at 2x to the worked half. The deposit mass matches the whole-field equivalent, but the *concentration* on the worked half is not doubled - contrary to the persona's "double the per-acre rate". Whether that is intended depends on the reading of `coverageCappedRate`; the doc says it prevents double concentration.

## Fix

- Clarify in the tool docs that a partial pass is capped, not concentrated, and (if concentration is intended) apply the full caller rate to worked cells only.
