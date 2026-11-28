# Soil-texture water physics farmer — audit index (re-run against current source)

Re-audit: every prior finding re-checked against current `src/`; resolved items labeled in `findings-and-fixes.md`. Evidence: **S** source-verified, **R** runtime-probed, **A** committed-artifact.

**Lens:** inherent soil texture sets field capacity, wilting point, infiltration and hydraulic conductivity, changing irrigation need and drought risk. **Persona:** fixed-seed 365-day physics-aware season; no variety chasing, grain trading or livestock; never sets a fertilizer rate or price. **Verdict:** texture-derived limits are computed and exposed, but the live soil update bypasses texture-limited infiltration with a flat 50 mm cap.

## Stage map
1. [Field soil texture orientation](stage-1-field-soil-texture-orientation.md) — texture and derived properties.
2. [Infiltration of a rain event](stage-2-infiltration-of-a-rain-event.md) — texture-limited entry and runoff.
3. [Water holding and stress onset](stage-3-water-holding-and-stress-onset.md) — available water and stress.
4. [Trafficability and irrigation decisions](stage-4-trafficability-and-irrigation-decisions.md) — work windows and water need.
5. [Yield and profit](stage-5-yield-and-profit.md) — counterfactual and profitability.

[Findings and fixes](findings-and-fixes.md).
