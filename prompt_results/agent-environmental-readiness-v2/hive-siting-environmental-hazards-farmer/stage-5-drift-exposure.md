# Stage 5 — Drift exposure (hive-siting hazards)

**Intent.** Does `driftDepositionFactor` and apiary spray drift actually poison colonies at a bad site?

**Source-verified chain.** `weather.ts#driftDepositionFactor:1340` returns 0 inside the buffer or >60° off the target bearing, else `cos²(alignment) * distanceDecay * (0.4+0.6*windPush)`; `#driftSetbackDistanceM:1373` widens the buffer with wind. `bees.ts:1000-1014` multiplies catalog `spray_drift_exposure_probability (0.1)` by `deposition * (siting?.driftExposureFactor ?? 1)` and rolls on the `apiary` stream; drift requires `placement === 'spray_adjacent'` or `SITING_SPRAYER_ROUTE` plus an active spray order (`:1021-1039`). A hit costs `spray_drift_health_loss_points (5)` (`:1041, 1143-1148`) and triggers `beekeeperFallout` (`:1042-1050`).

**Runtime probe:** aligned wind bearing/target → deposition 0.76; opposed → 0; `assessHiveSiting('spray_adjacent',{neighbourDistanceKm:1}).driftExposureFactor = 0.8`.

**Verdict:** drift deposition and colony poisoning are live and site-dependent. Caveat (stage 4): changing `placement` without clearing `seam.siteKind` can leave the hazard factor stale.
