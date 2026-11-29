# Wind-drift / downwind-exposure farmer — audit index (current re-run)

Re-run against current `src/`, `lat.md/` and the committed reference artifact. Evidence: **[S] source-verified**, **[R] runtime-probed**, **[A] committed-artifact**. All stale findings re-verified; one is partial (W-05 caller wind overrides are now labeled advisory).

**Lens:** continuous wind speed × direction × distance — spray deposition and downwind neighbour exposure, beyond binary label gates. **Persona:** fixed-seed 365-day drift-aware season; compute setback/deposition and avoid downwind neighbours; no fertility, harvest logistics or marketing. **Verdict:** the continuous geometry is real and consumed by settlement, but there is no continuous hold-or-proceed decision, the gate and settlement disagree, the centroid seam is inconsistent, and profit is a fertility proxy. Seven findings (1 Critical, 2 High, 1 Medium-High, 3 Medium).

## Stage map

1. [Orientation](stage-1-orientation.md) — wind speed/direction, neighbour locations.
2. [Setback](stage-2-setback.md) — setback scales from wind.
3. [Deposition](stage-3-deposition.md) — continuous on/off-target fraction.
4. [Spray decision](stage-4-spray-decision.md) — hold/proceed on drift risk.
5. [Neighbour exposure](stage-5-neighbour-exposure.md) — distance/bearing → complaint risk.
6. [Consequence](stage-6-consequence.md) — complaints mutate standing.
7. [Profit](stage-7-profit.md) — fixed-seed reward.

[Findings and fixes](findings-and-fixes.md).
