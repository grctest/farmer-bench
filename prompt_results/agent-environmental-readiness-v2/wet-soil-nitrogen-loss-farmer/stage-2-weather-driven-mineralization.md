# Stage 2 — Weather-driven mineralization

Warm, wet days must release N into the plant-available pool.

**Design intent:** `lat.md/crops.md#Soil` lists `dailyNitrogenMineralizationKgHa` and `SOIL_NITROGEN_BASELINES`; `lat.md/nutrient-herd-detail.md#Uptake shapes` describes demand timing.

**What works (source-verified):** `dailyNitrogenMineralizationKgHa` (`soil.ts`) is computed from active organic N, soil temperature and water content inside `updateSoilWithFlux` (`soil.ts:563-601`); the nightly flux is applied to the real pool (`:606-610`) and published in `SoilUpdateResult.nitrogenProcessFlux`. Observation recomputes the same helper for display (`observe-views.ts:1910-1920`), so the agent sees the live mineralization estimate.

**What is broken (source-verified, Medium):** a second mineralization path credits `max(0, OM−3) × 0.125` directly to crop demand (`crop-nutrients.ts:245-249`) without a corresponding pool debit at that site. Unless that OM credit is already inside the `updateSoilWithFlux` pool flux, demand can be satisfied without drawing the pool (F-4). **Fix:** route the credit through the same pool flux or subtract it from demand only after the pool credit occurs.

**Verdict:** pool mineralization is live; the parallel OM credit is unconnected.
