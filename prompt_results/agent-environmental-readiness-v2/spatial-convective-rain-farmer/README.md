# Spatial-convective-rain farmer readiness audit

Narrow-lens audit of FarmBench agentic readiness: distance-decayed convective rain makes neighbouring fields flood or dry together, changing the value of spatial diversification over a full 365-day season through the public tool surface.

- Seed: `--seed 1` (fixed-seed reasoning; no live model provider invoked).
- Scope: correlated rain exposure only. No fertilizer optimization, grain trading or livestock.
- Docs read: `README.md`, `lat.md/weather.md`, `lat.md/spatial-realism.md`, `lat.md/precision-agronomy.md`, `lat.md/crops.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.

## Verdict

**Partial.** Distance-decayed convective-rain correlation is live and reaches per-cell soil water, and pairwise correlation is exposed through `get_spatial_exposure`. But correlated temperature/solar is asserted rather than modeled, one alternate per-cell path is dead, correlation is absent from the default observation, and there is no settlement mechanism that rewards a diversified footprint over a concentrated one.

Original verdict -> enhanced verdict: **Partial -> Partial** (unchanged).

### Enhancement pass

Re-verified against current source: 6 findings confirmed, 1 corrected (M-3: field `locationM` is in the default observation; only pairwise correlation is missing), 0 invalidated, 1 new (NEW-01, Medium: the grid cell precip factor ignores the stratiform/convective split used by `fieldWeather`). The prompt's note that the M-4 counterfactual gap is resolved at artifact level was checked and is not supported - the environmental counterfactual for this lens patches soil water/N, not a diversified versus concentrated footprint.

## Finding counts

- Critical: 0
- High: 0
- Medium: 5 (was 4; NEW-01 added)
- Low: 3

## Stage documents

1. [Field location and zones](stage-1-field-location-zones.md) - can the agent see where each field sits?
2. [Correlated storm draw](stage-2-correlated-storm-draw.md) - convective cells produce distance-decayed rain.
3. [Per-cell weather inputs](stage-3-per-cell-weather-inputs.md) - each field consumes its own cell rain.
4. [Diversified vs concentrated exposure](stage-4-diversified-vs-concentrated.md) - does spreading fields change correlated risk?
5. [Settlement and profit](stage-5-settlement-and-profit.md) - does a 365-day year reward diversification?

Full severity-ranked list with exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
