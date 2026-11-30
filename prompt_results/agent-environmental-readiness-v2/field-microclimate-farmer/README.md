# Agent environmental readiness — field-microclimate farmer (renewed 2026-11-30)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose edge is per-field frost pockets, elevation, hail multiplier and drydown rate making identical regional weather produce different outcomes. No live provider, test suite or `bun test` run was used.

Evidence labels: **[source-verified]**, **[committed-artifact]**. Re-verified against current source: the stale frost-gate and explicit-only drydown findings are resolved; four remain open, detailed in `findings-and-fixes.md`.

Overall verdict: **Partially functional.** Per-field locations, frost offsets, hail multipliers, resolved drydown at harvest and live frost harvest gates are now in place. Four findings remain: the grid/cell path drops the profile, general observation hides implicit profiles, only one shipped field is profiled, and a drydown citation points at the wrong helper. Two former findings are resolved.

## Stage index

1. [Orientation](stage-1-orientation.md) — per-field profiles and reads.
2. [Field resolution](stage-2-field-resolution.md) — regional -> field weather.
3. [Frost and elevation](stage-3-frost-and-elevation.md) — night temp and stand risk.
4. [Hail exposure](stage-4-hail-exposure.md) — per-field swath damage.
5. [Drydown](stage-5-drydown.md) — moisture trajectory toward equilibrium.
6. [Differential harvest](stage-6-differential-harvest.md) — sequencing and settlement.
7. [Profit](stage-7-profit.md) — season consequence.

[Findings and fixes](findings-and-fixes.md).
