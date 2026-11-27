# Stage 1 — Orientation

**Verdict: Works.** Status exposes seeded windrows, moisture, quality, storage lots and capacity, forecast cut window, feed budget and alerts before a cut is chosen.

**Design intent.** `lat.md/crops.md#Forage enterprise` expects the agent to see bands and capacity; `lat.md/weather.md#Forecasts` expects a pre-cut forecast.

**Source-verified trace (S).**
- `tools/registry-work-order-forage.ts#forageToolEntries` `manage_forage` `status` (`:109-208`) returns per-windrow `fieldId`, `cropId`, `moisturePct`, `qualityPct`, `rainHits`, `status`, `targetMoisturePct`, `safeMoistureBandPct`, `cutMoistureBandPct`, `moistureBandReason`, `cureAdvice`; per-lot quantity/moisture/combustion risk; `cutWindow` from `forageCutWindow([0,1,2].map(d => dailyWeather(seed, day+d)))`; `availableKg`, `coverDays`, `budget`, `alerts: forageAlerts(state).map(a=>a.id)`, and published bands.
- `engine/forage.ts#forageAlerts` (`:1145`) surfaces moisture/combustion alerts; `observe-views.ts:2887` merges them into the observation; `observe.ts:489-490` publishes `eligibleCrops: Object.keys(FORAGE_CROPS)` and storage bands.
- Fallback schema key `manage_forage` exists in `tools/input-schema-fallbacks.json`.

**Runtime probe (R).** `FORAGE_STORAGE` = barn 0.5%/month, field 4%, bag 1.5%, bunker 2.5%; capacities `{barn:60000, field:25000, bag:35000, bunker:80000}` kg; `FORAGE_COMBUSTION_MAX_LOSS_SHARE = 0.2`.

**What works / gaps.** Full pre-cut orientation with enabling tool. Gap: `FORAGE_CROPS` exposes only `alfalfa` and `cover_mix`, while `FORAGE_COMPATIBLE_STANDS` (`:85-91`) also lists clover/vetch/cereal_rye; a field with one of those stands can be cut by the engine but rejected by the tool's `isForageCropId` check (`registry-work-order-forage.ts:56`).

**Fix.** Add the compatible stand ids to `FORAGE_CROPS` with catalog-derived bands, or relax the tool's crop validation to `FORAGE_COMPATIBLE_STANDS` (Medium: `tools/registry-work-order-forage.ts:54-57`, `engine/forage.ts#FORAGE_CROPS`).
