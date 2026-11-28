# Spatial-convective-rain farmer — audit index (re-run against current source)

Re-audit: every prior finding re-checked against current `src/`; resolved items labeled in `findings-and-fixes.md`. Evidence: **S** source-verified, **R** runtime-probed, **A** committed-artifact.

**Lens:** distance-decayed convective-rain correlation makes neighbouring fields flood or dry together, changing diversification value. **Persona:** fixed-seed 365-day spatially diversified season; no rate optimization, grain trading or livestock; never touches a price. **Verdict:** the field-level `fieldWeather` path applies real distance decay, but the live grid path uses an independent uniform cell factor, cell geometry is not observable, and the diversification proof is generic.

## Stage map
1. [Field location and zones](stage-1-field-location-and-zones.md) — positions exposed.
2. [Correlated storm draw](stage-2-correlated-storm-draw.md) — distance-decayed correlation.
3. [Per-cell weather inputs](stage-3-per-cell-weather-inputs.md) — cell-specific simulation inputs.
4. [Diversified vs concentrated exposure](stage-4-diversified-versus-concentrated-exposure.md) — correlated risk at settlement.
5. [Settlement and profit](stage-5-settlement-and-profit.md) — counterfactual and profitability.

[Findings and fixes](findings-and-fixes.md).
