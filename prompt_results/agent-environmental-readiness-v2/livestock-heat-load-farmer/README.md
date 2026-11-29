# Agent environmental readiness — livestock heat-load farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose edge is rising tMax heat load — intake, gains, milk and fertility — mitigated by shade, cooling and shelter. No live provider was invoked.

Evidence labels: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**. The prompt's suspected reproduction dead path (`tMaxC` into conception) is live and the stale tool-breeding finding is resolved; five other findings remain open.

Overall verdict: **Mechanically live, perceptually split.** `heatIntakeFactor`, `thermalBandsForDay`, `shelterThermalRelief`, `mitigateThermalLoad` and `heatFertilityFactor` exist, the nightly tick applies thermal load, and `advanceReproductionNight` passes regime-aware `tMaxC` into conception. But `get_herd_status` is regime-blind, safety notices are truncated, shelter recovery is dairy/sheep-only, heat intake is computed twice per tick, and the thresholds are unsynchronised literals.

## Stage index

1. [Orientation](stage-1-orientation.md) — tMax, bands, herd status, shelter inventory.
2. [Thermal band detection](stage-2-thermal-band-detection.md) — thresholds and stress onset.
3. [Intake and ration response](stage-3-intake-and-ration-response.md) — gain and milk math.
4. [Shelter mitigation](stage-4-shelter-mitigation.md) — shade/cooling mutations.
5. [Fertility](stage-5-fertility.md) — conception under heat.
6. [Hazards](stage-6-hazards.md) — condition drift and warnings.
7. [Profit](stage-7-profit.md) — season consequence.

[Findings and fixes](findings-and-fixes.md).
