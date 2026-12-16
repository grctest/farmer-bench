# Stage 4 - Diversified versus concentrated exposure

## What works (source-verified)

- Because every field correlates against the same daily cell, two fields 1 km
  apart share `exp(-1/8.5) = 0.89` of the convective factor while fields 30 km
  apart share `exp(-30/8.5) = 0.03`. Spreading acreage across the map really does
  decorrelate rain exposure, and the effect reaches soil water, ponding, work
  windows and yield.
- The mechanism is symmetric: a field near the cell gets up to `1.8x`
  convective rain, one far away `0.2x`, so a diversified farm trades flood risk
  for a mix of wet and dry fields.

## Gaps for an agent

- **No conservation / no disclosure.** `fieldWeather` multiplies the regional
  precipitation per field; nothing renormalises across fields. The expected
  convective factor is `0.2 + 1.6 * E[correlation]`, which is below 1 for any
  spread of fields (mean correlation < 1), so adding distant fields lowers the
  farm's total rain rather than redistributing it. An agent optimising
  diversification is also optimising a hidden attenuation bias (Medium).
- No tool compares a diversified footprint with a concentrated one; the agent
  must reason from field ids and the (unpublished) centroids (Medium).
- Field count is fixed by the opening farm plus land purchases; there is no
  in-run way to relocate fields, so diversification is a land-acquisition
  decision, not a per-season one (design fact, not a bug).

## Verdict

**Functional mechanism, weak decision support.** The correlation is real; the
agent's ability to evaluate it is not.
