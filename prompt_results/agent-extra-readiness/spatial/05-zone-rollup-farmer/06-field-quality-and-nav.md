# Stage 6 — Field quality and NAV

Question: changing one zone's quality, does field quality and total NAV move by the correctly weighted amount in the same seeded run?

## What works

- **source-verified** NAV includes zone stand value scaled by zone quality (`zoneCropValues`,
  stage 5) and field-level production values; `computeNav` sums the component breakdown and
  `assertNavBreakdownReconciles` checks it against the published total (`scoring.ts:1440-1460`).
- **source-verified** `qDayRollup` weights zones by acres for the field quality, and
  `gridQualityFactorFor` applies the field/zone quality factor to crop quality.
- **source-verified** a zone's acreage is the weight in `zoneCropValues` (`zone.acres`), so a
  small high-quality zone contributes proportionally to its acres, not equally.

## Gaps

- There is no direct test of the sensitivity "one zone quality down by X moves NAV by acres-weighted Y"; the chain is assembled from separately tested helpers.

## Fix

- Add a scoring test with two zones of different acreage and quality, asserting the NAV delta equals `acres_i * valuePerAcre_i * deltaQuality_i` within rounding.
