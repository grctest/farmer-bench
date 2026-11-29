# Sunlight / day-length farmer — audit index (current re-run)

Re-run against current `src/` and `lat.md/` (direct reads) plus the committed reference artifact. Every stale finding was re-verified; resolved items are marked in `findings-and-fixes.md`. Evidence: **[S] source-verified**, **[R] runtime-probed** (Node 26 type-stripping, seeds 1–3), **[A] committed-artifact**.

**Lens:** solar radiation and day length as the pacemakers of the season — day length, GDD, photoperiod and vernalization deciding whether light and thermal time pace development. **Persona:** fixed-seed 365-day light-paced season; no fertility, pest control or marketing; never treats temperature alone as the sole development driver. **Verdict:** GDD/vernalization/photoperiod helpers are real and observed, but solar never paces development, a light-sensitive winter crop cannot finance in-year, and photoperiod is a one-way brake — nine findings (2 Critical, 3 High, 2 Medium-High, 1 Medium, 1 Low), none resolved this pass.

## Stage map

1. [Orientation](stage-1-orientation.md) — latitude/day length, solar, GDD, base temps.
2. [Planting for thermal time](stage-2-planting-for-thermal-time.md) — stands accrue GDD from sowing.
3. [GDD accumulation](stage-3-gdd-accumulation.md) — daily heat units with base/cutoff.
4. [Vernalization](stage-4-vernalization.md) — winter chill gate.
5. [Photoperiod](stage-5-photoperiod.md) — day-length response.
6. [Development pacing](stage-6-development-pacing.md) — stage transitions change quality/harvest.
7. [Profit](stage-7-profit.md) — fixed-seed reward and counterfactual.

[Findings and fixes](findings-and-fixes.md).
