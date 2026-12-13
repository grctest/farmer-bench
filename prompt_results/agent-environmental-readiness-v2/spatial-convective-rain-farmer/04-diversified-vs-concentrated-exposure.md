# Stage 4 - Diversified versus concentrated exposure

Goal: before settlement, the agent can compare a spatially diversified footprint against a
concentrated one and decide which carries less correlated flood/dry risk.

Status: **partially works; comparison is geometric only.**

## What works

- `get_spatial_exposure` is a read-only `observe` tool available in every phase (order 75.6,
  `src/farmbench/tools/registry/quotes.ts:947`). It resolves each field's centroid from the
  persisted profile or the id-derived hash (`quotes.ts:961`-`966`), returns every field pair
  with `distanceKm` and `correlation`, and an `averageCorrelation` (`quotes.ts:968`-`993`).
- `get_field_microclimate` (order 1.9, `src/farmbench/tools/registry/observability.ts:2377`)
  publishes each field's profile, resolved location, local rain/temperature/wind versus
  regional, and the work-window verdict - the per-field exposure read.
- `set_field_microclimate` (order 75.7, `quotes.ts:1001`) lets the agent move a field's
  persisted centroid on a ±5,000 m plane, bounded, so a "what-if" footprint can be explored.
- Field locations are also in the observation (`observe-views.ts:3169`), so a text-only agent
  can compute its own pairwise distances.

## What is broken or missing for an AI agent

1. **No realized exposure.** The tool reports geometric correlation only - not today's storm
   cell, per-field distance/intensity, or the resulting precipitation factor. The agent cannot
   see which fields are actually under the cell today, which is the actionable input for
   prioritizing a field or moving water. See SCR-06.
2. **No risk or value aggregation.** Pairs and an average are published, but there is no
   per-field exposure score, no portfolio variance/profit proxy, and no "diversified vs
   concentrated" verdict. The agent must model the decision itself.
3. **`set_field_microclimate` is described as "priced" but posts nothing.** The handler
   (`quotes.ts:1010`-`1091`) writes `field.microclimate` with no ledger entry or work order;
   only the values are bounded. A free geometry mutation is weaker than the description
   implies. See SCR-07.
4. **The published counterfactual lens is a proxy.** `spatial-convective-rain-farmer` is
   declared as a `soilLens` over `soil.waterMm + N` with arms `even-rain`/`convective-patch`
   (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1094`-`1100`). It does not vary
   the field footprint or the correlation, so it does not measure the diversification edge.
   See SCR-08.

## Fix

- Extend `getSpatialExposure` with a read-only current-day block: `convectiveCellForDay`
  position/intensity, each field's `distanceKm`, and the field-level `precipFactor` computed
  from the same blend as `fieldWeather` (no new draws).
- Add an optional `footprint` summary: mean correlation, worst pair, and a per-field
  "correlated neighbors" count, clearly labelled advisory.
- Either charge a real cost for `set_field_microclimate` (a small operations fee through
  `postLedgerEntry`) or correct its description to say it is a free bounded mutation.
- Add a real lens (or document the proxy) that compares a dispersed footprint with a
  clustered one on the same seed, pricing the NAV delta through the existing paired harness.

Positive regression: an agent can choose between two footprints using realized exposure and a
measured NAV delta.

Negative regression: existing `fields`/`pairs`/`averageCorrelation` keys are unchanged and the
new block adds no RNG draw.
