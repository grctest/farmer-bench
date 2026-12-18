# Stage 4 - Diversified versus concentrated exposure

## What works (source-verified)

- Because every field correlates against the same daily cell, two fields 1 km
  apart share `exp(-1/8.5) = 0.89` of the convective factor while fields 30 km
  apart would share 0.03 (the draw is only +/-5 km, so realistic separations
  top out near 14 km and `exp(-14/8.5) = 0.19`). Spreading acreage across the
  map really does decorrelate rain exposure, and the effect reaches soil water,
  ponding, work windows and yield.
- `get_spatial_exposure` (`src/farmbench/tools/registry/quotes.ts` 947-999,
  registered at 1215) now gives the agent per-field centroids, every pairwise
  distance and correlation, and an `averageCorrelation` concentration index.
  This closes the previous M2 finding, and the committed reference artifact
  `docs/reference/tools/observe-6.json` documents the tool.
- The mechanism is symmetric: a field near the cell gets up to `1.8x`
  convective rain, one far away `0.2x`, so a diversified farm trades flood risk
  for a mix of wet and dry fields.

## Gaps for an agent

- **No conservation / no disclosure (S7).** `fieldWeather` multiplies regional
  precipitation per field; nothing renormalises across fields. The farm-wide
  factor is `E[0.2 + 1.6 * r(d)]`, which is not 1 and varies with footprint
  geometry, so changing the footprint changes total water supply as well as
  risk sharing. (The previous report's claim that the mean falls below 1 is not
  guaranteed at typical distances; non-conservation is the defensible defect.)
- **No day-level exposure readout (S12).** The new tool is geometry-only: no
  storm centroid, no distance/correlation for today, no realized rain. It also
  silently returns every field for an unknown field id, and its
  `averageCorrelation` is unweighted by acres.
- **Geometry is not a farm fact (S6).** Parcels carry no location; a purchased
  field's centroid is a hash of a post-purchase id; and `set_field_microclimate`
  can move it arbitrarily at no cost. Diversification is therefore an arbitrary
  coordinate choice, not a consequence of where the agent actually farms.
- **The daily cell is i.i.d.** `convectiveCellForDay` depends only on
  `(seed, day)` (weather.ts 384-396), so each day's storm is independent. Over
  ~100 wet days the per-field seasonal totals regress toward the mean, and the
  diversification value is mostly variance reduction on extreme days rather
  than a durable annual-total edge.
- Field count is fixed by the opening farm plus land purchases (`buy_land`,
  leases.ts 768-1040), so diversification is a land-acquisition decision; the
  previous report's "no in-run way to relocate" is now outdated because
  `set_field_microclimate` exists (its schema gap is S4).

## Verdict

**Functional mechanism, improved decision support, still weak evidence.** The
correlation is real and now partly readable; the attenuation and the
agent-authored geometry mean an agent cannot yet verify a diversification
benefit before committing capital.
