# Stage 3 — Off-target drift (beekeeper coordination)

**Intent.** Drift from a neighboring spray must reach adjacent hives.

**Source-verified chain.** `weather.ts#driftDepositionFactor:1340` computes deposition from wind speed/direction, source/target positions and buffer: zero inside the buffer or >60° off the target bearing, otherwise `directional * distanceDecay * (0.4 + 0.6*windPush)`. `#driftSetbackDistanceM:1373` widens the label buffer by `max(0, windMs-5)*6` m. `bees.ts:1000-1014` multiplies the catalog `spray_drift_exposure_probability` by `deposition * siting.driftExposureFactor`; failure falls back to the catalog probability when geometry is unavailable (`:1015-1017`).

**Runtime probe:** aligned wind bearing 90° to a target at bearing 90°, wind 8 m/s, 100 m, 30 m buffer → deposition 0.76; opposed bearing 270° → 0. Geometry is live and directional.

**Finding (Medium).** `siting.driftExposureFactor` is nonzero only for a `spray_adjacent` placement or `SITING_SPRAYER_ROUTE` seam (`apiary-quality.ts#assessHiveSiting:675`, `bees.ts:1011-1014`). A hive adjacent in physical space but registered as `near_bloom` gets no drift scaling, and the fallback keeps the full catalog probability — so "adjacency" is a label/seam, not a measured distance. **Fix:** derive `driftExposureFactor` from `driftDepositionFactor` using seeded hive/field locations for every placement.
