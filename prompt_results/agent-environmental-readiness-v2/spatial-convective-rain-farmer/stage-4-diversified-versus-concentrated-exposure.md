# Stage 4 — Diversified versus concentrated exposure

**Verdict: EXPOSURE IS REAL; DIVERSIFICATION IS NOT AN AGENT LEVER IN THIS LENS.**

- Because `fieldWeather` scales rain by distance to a common cell (`weather.ts:750-784`), two fields with nearby hash centroids receive similar convective factors while distant fields diverge — the dilution that diversification would exploit is physically represented. Flood/dry exposure then flows to `agronomy-field-weather.ts` soil water and `agronomy.ts:945-970` trafficability, and to yield via `etDeficitYieldFactor`.
- **Finding:** the agent cannot "spread fields" through the public tool surface in this lens: field locations are hash-derived (`weather.ts#fieldLocationFromId:1253-1265`) and the tools to acquire/lease land are outside the lens scope guardrails (and out of the prompt's price boundary). The observable correlation is therefore factual rather than actionable here.
- **Finding:** no read tool reports the pairwise correlation of a field set or which fields share a storm cell, so even a passive diversification decision cannot be priced from the public surface. `locationM` is available (`observe-views.ts:1918-1934`), but the cell centroid (`convectiveCellForDay`) is not exposed.
- **Finding:** in `realism_v1`, `cellDelta`'s uncorrelated jitter (`weather-field.ts:127-128`) breaks the shared-storm assumption, so a diversified footprint would not change correlated risk at all in that ruleset.

Design intent: `lat.md/spatial-realism.md#Parallel determinism and caching`; `lat.md/precision-agronomy.md#Variable rate`.
