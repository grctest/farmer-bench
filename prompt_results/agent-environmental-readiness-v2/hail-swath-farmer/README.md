# Hail-swath farmer — audit index (current re-run)

Re-run against current `src/`, `lat.md/` and the committed reference artifact. Evidence: **[S] source-verified**, **[R] runtime-probed**, **[A] committed-artifact**. All stale findings re-verified; two are partial (H-01 arming reachability, H-04 perception).

**Lens:** wind-driven hail swaths — swath geometry and per-field multipliers deciding which fields are struck and how hard. **Persona:** fixed-seed 365-day spatial hail season; use per-field exposure to focus scouting/replant; no fertility, irrigation or marketing. **Verdict:** swath geometry is real and per-field, and a public arming tool now exists, but the default seed is dormant, a background floor mutes clean fields, and profit is a proxy. Seven findings (2 High, 4 Medium, 1 Medium-High→Medium; Critical downgraded to High/partial).

## Stage map

1. [Orientation](stage-1-orientation.md) — wind direction, field locations, threat.
2. [Swath geometry](stage-2-swath-geometry.md) — directional band per day.
3. [Per-field intensity](stage-3-per-field-intensity.md) — position × exposure multiplier.
4. [Damage](stage-4-damage.md) — intensity → stand damage.
5. [Response](stage-5-response.md) — scout/replant/claim.
6. [Settlement](stage-6-settlement.md) — field-specific losses into bushels/revenue.
7. [Profit](stage-7-profit.md) — fixed-seed swath consequence.

[Findings and fixes](findings-and-fixes.md).
