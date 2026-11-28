# Stage 5 — Drift exposure (hive-siting hazards)

**Intent.** Drift deposition should vary with site and weather and poison colonies at a bad site (`lat.md/weather.md`, `lat.md/compliance-trade.md`).

**Source-verified [S].** `weather.ts#driftDepositionFactor:1340` computes deposition from wind/direction/geometry/buffer. `bees.ts:1000-1014` multiplies the catalog `spray_drift_exposure_probability` by `deposition × (siting.driftExposureFactor ?? 1)`; `:1021-1051` rolls exposure and applies `spray_drift_health_loss_points` plus `beekeeperFallout`.

**Runtime probe [R].** `assessHiveSiting('spray_adjacent')` drift factor 0.9 at 0.5 km vs 0.2 at 5 km; deposition scales with wind via `driftDepositionFactor`. Poisoning is real where the adjacency gate opens.

**Findings.**
- **Medium (F41-02) [S]** — a `near_bloom` hive at a hazardous field can avoid the drift roll if its seam `siteKind` is not the sprayer-route code, so site geometry alone does not decide exposure.
- **Low (F41-04) [S]** — drift exposure factor absent from `get_apiary_quality`. **Fix:** add it.

**Resolved:** drift deposition is weather/site-dependent and poisons colonies — confirmed live.
