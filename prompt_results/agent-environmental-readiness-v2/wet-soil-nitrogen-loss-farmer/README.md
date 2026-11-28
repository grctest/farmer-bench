# Wet-soil nitrogen loss farmer — audit index (re-run against current source)

Re-audit: every prior finding re-checked against current `src/`; resolved items labeled in `findings-and-fixes.md`. Evidence: **S** source-verified, **R** runtime-probed, **A** committed-artifact.

**Lens:** saturated warm soils mineralize, denitrify and leach nitrate so rainfall-driven N loss rewrites the fertility budget. **Persona:** fixed-seed 365-day loss-aware season; no variety chasing, grain trading or livestock; no MRTN rate optimization. **Verdict:** mineralization/denitrification/leaching are computed and applied, but wet-spring retention is stored without being consumed, the mass-balance checker has no production caller, and leaching is missing from observation.

## Stage map
1. [Soil N pool orientation](stage-1-soil-n-pool-orientation.md) — mineral N and saturation reads.
2. [Weather-driven mineralization](stage-2-weather-driven-mineralization.md) — warm wet N release.
3. [Wet-spring denitrification and leaching](stage-3-wet-spring-denitrification-and-leaching.md) — real nitrate removal.
4. [Drainage interaction](stage-4-drainage-interaction.md) — tile waterlogging and loss timing.
5. [Mass-balance reconciliation](stage-5-mass-balance-reconciliation.md) — applied minus loss versus pool.
6. [Yield and profit](stage-6-yield-and-profit.md) — counterfactual and profitability.

[Findings and fixes](findings-and-fixes.md).
