# Stage 6 — Rate pressure (v4)

**Intended behavior (lat.md).** A replacement target should express the cull/replacement rate so the agent can balance turnover cost against herd productivity (`lat.md/livestock-systems.md#Genetics and breeding`).

**Works now.** The data exists: `DEFAULT_REPLACEMENT_RATES` and `replacementRate` (`src/farmbench/engine/livestock-genetics.ts:18-23,251-267`) return species-specific rates. The seeded lactation curve now starts from an honest adult age after DCR-01.

**Broken / missing.** No tool or observation field publishes the rate; a grep of `tools/` and `observe*.ts` finds no consumer (DCR-06). `get_herd_status` exposes `breeding`, `daysOpen` and `rebreedingPressure` for bred animals, but no cull-rate or replacement-head target, so rate pressure cannot drive a decision.

**Exact fix.** Add `replacementTargetHead` to `getGeneticsStatus`/`get_herd_status` and a `replacement_due` alert in `buildObservation` keyed on current head versus target.
