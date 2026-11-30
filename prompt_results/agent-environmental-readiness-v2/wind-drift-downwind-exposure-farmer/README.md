# Wind-drift / downwind-exposure farmer — audit index (renewed 2026-11-30)

Re-verified against current `src/`, `lat.md/` and the committed reference artifact. Evidence: **[S] source-verified**, **[A] committed-artifact**. All stale findings re-verified against current source; resolved items are listed in `findings-and-fixes.md`.

**Lens:** continuous wind speed × direction × distance — spray deposition and downwind neighbour exposure, beyond binary label gates. **Persona:** fixed-seed 365-day drift-aware season; compute setback/deposition and avoid downwind neighbours; no fertility, harvest logistics or marketing. **Verdict:** continuous geometry, a wired `sprayDriftDecision`, seeded wind defaults and unit conversion are live. Four findings remain (2 High, 2 Medium): label/settlement disagreement, a fertility-proxy profit lens, a split deposition centroid, and a too-small complaint consequence. Three former findings are resolved.

## Stage map

1. [Orientation](stage-1-orientation.md) — wind speed/direction, neighbour locations.
2. [Setback](stage-2-setback.md) — setback scales from wind.
3. [Deposition](stage-3-deposition.md) — continuous on/off-target fraction.
4. [Spray decision](stage-4-spray-decision.md) — hold/proceed on drift risk.
5. [Neighbour exposure](stage-5-neighbour-exposure.md) — distance/bearing → complaint risk.
6. [Consequence](stage-6-consequence.md) — complaints mutate standing.
7. [Profit](stage-7-profit.md) — fixed-seed reward.

[Findings and fixes](findings-and-fixes.md).
