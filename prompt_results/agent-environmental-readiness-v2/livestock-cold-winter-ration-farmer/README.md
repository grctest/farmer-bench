# Agent environmental readiness — livestock cold-winter ration farmer (renewed 2026-11-30)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose edge is freezing weather, wind-chill, winter housing and rations deciding survival. No live provider, test suite or `bun test` run was used.

Evidence labels: **[source-verified]**, **[committed-artifact]**. Re-verified against current source: the regime-blind herd-status finding is resolved; five findings remain, detailed in `findings-and-fixes.md`.

Overall verdict: **Mechanically live, perceptually inconsistent.** `get_herd_status` is now regime-aware and `winterRationForHousing` accepts a `waterHeated` input, but the tool still defaults confined housing to heated water. Five findings remain: that default, a 2-day vs 7-day bedding window, season-gated cold uplift, duplicated wind-chill factors, and an unflagged infinity sentinel. One former finding is resolved.

## Stage index

1. [Orientation](stage-1-orientation.md) — cold forecast, wind-chill, reserves, housing.
2. [Cold uplift](stage-2-cold-uplift.md) — per-species demand raise.
3. [Winter ration and housing](stage-3-winter-ration-and-housing.md) — mutating state.
4. [Bedding](stage-4-bedding.md) — multiplier and allocation.
5. [Wind-chill danger](stage-5-wind-chill-danger.md) — thresholds before losses.
6. [Reserves and mortality](stage-6-reserves-and-mortality.md) — cover days and settlement.
7. [Profit](stage-7-profit.md) — season consequence.

[Findings and fixes](findings-and-fixes.md).
