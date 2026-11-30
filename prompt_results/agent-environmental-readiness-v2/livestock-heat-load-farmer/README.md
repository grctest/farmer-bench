# Agent environmental readiness — livestock heat-load farmer (renewed 2026-11-30)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose edge is rising tMax heat load — intake, gains, milk and fertility — mitigated by shade, cooling and shelter. No live provider, test suite or `bun test` run was used.

Evidence labels: **[source-verified]**, **[committed-artifact]**. Re-verified against current source: the suspected reproduction dead path never reproduced, and the tool-breeding and regime-blind herd-status findings are resolved; four findings remain open.

Overall verdict: **Mechanically live, with partial consistency gaps.** `get_herd_status` and the breeding path now share regime-aware weather with the tick, and `advanceReproductionNight` passes `tMaxC` into conception. Four findings remain: truncated safety notices, species-limited shelter intake recovery, two heat-intake computations, and unsynchronised threshold literals. Three former findings are resolved.

## Stage index

1. [Orientation](stage-1-orientation.md) — tMax, bands, herd status, shelter inventory.
2. [Thermal band detection](stage-2-thermal-band-detection.md) — thresholds and stress onset.
3. [Intake and ration response](stage-3-intake-and-ration-response.md) — gain and milk math.
4. [Shelter mitigation](stage-4-shelter-mitigation.md) — shade/cooling mutations.
5. [Fertility](stage-5-fertility.md) — conception under heat.
6. [Hazards](stage-6-hazards.md) — condition drift and warnings.
7. [Profit](stage-7-profit.md) — season consequence.

[Findings and fixes](findings-and-fixes.md).
