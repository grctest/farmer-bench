# Agent environmental readiness — field-microclimate farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose edge is per-field frost pockets, elevation, hail multiplier and drydown rate making identical regional weather produce different outcomes. No live provider was invoked.

Evidence labels: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**. The stale frost-gate finding is resolved; the other five remain open, detailed in `findings-and-fixes.md`.

Overall verdict: **Partially functional.** Stable per-field locations, hail swaths, frost-pocket offsets and a resolved profile helper are live, and `get_field_microclimate` / `set_field_microclimate` exist. But the drydown symbol cited by the prompt is the wrong mechanism, harvest settlement uses only the explicit seam, the grid/cell path drops the profile, general observation hides implicit profiles, and only one shipped field is profiled.

## Stage index

1. [Orientation](stage-1-orientation.md) — per-field profiles and reads.
2. [Field resolution](stage-2-field-resolution.md) — regional -> field weather.
3. [Frost and elevation](stage-3-frost-and-elevation.md) — night temp and stand risk.
4. [Hail exposure](stage-4-hail-exposure.md) — per-field swath damage.
5. [Drydown](stage-5-drydown.md) — moisture trajectory toward equilibrium.
6. [Differential harvest](stage-6-differential-harvest.md) — sequencing and settlement.
7. [Profit](stage-7-profit.md) — season consequence.

[Findings and fixes](findings-and-fixes.md).
