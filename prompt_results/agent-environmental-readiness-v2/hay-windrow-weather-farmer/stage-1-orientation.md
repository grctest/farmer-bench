# Stage 1 — Orientation

**Verdict: works.** Status exposes seeded windrows, moisture, quality, storage lots and capacity, forecast cut window, feed budget and alerts before a cut is chosen. **[source-verified]**

**Design intent.** `lat.md/crops.md#Forage enterprise` expects bands and capacity to be visible; `lat.md/weather.md#Forecasts` expects a pre-cut forecast.

**Current source trace.**
- `tools/registry-work-order-forage.ts#forageToolEntries` `status` (~109-208) returns per-windrow `fieldId`, `cropId`, `moisturePct`, `qualityPct`, `rainHits`, `status`, `targetMoisturePct`, `safeMoistureBandPct`, `cutMoistureBandPct`, `moistureBandReason`, `cureAdvice`; per-lot quantity/moisture/combustion risk; `cutWindow` from `forageCutWindow` over 3 forecast days; `availableKg`, `coverDays`, `budget`, `alerts: forageAlerts(...)` and published bands.
- `forage.ts#forageAlerts:1145` surfaces moisture/combustion alerts; `observe-views.ts` merges them (~2936); `observe.ts:499-500` publishes `eligibleCrops: Object.keys(FORAGE_CROPS)` and storage bands.
- `manage_forage` has a fallback schema key. **[committed-artifact]**

**Runtime probe.** `FORAGE_STORAGE` = barn 0.5%/month, field 4%, bag 1.5%, bunker 2.5%; capacities `{barn:60000, field:25000, bag:35000, bunker:80000}` kg; combustion cap 0.2. **[runtime-probed]**

**What works / gaps.** Full pre-cut orientation with an enabling tool. Gap: `FORAGE_CROPS:51-74` exposes only `alfalfa` and `cover_mix`, while `FORAGE_COMPATIBLE_STANDS:85-91` also lists clover/vetch/cereal_rye; those stands can be cut by the engine but are rejected by the tool's `isForageCropId` check (`registry-work-order-forage.ts:56`). **[source-verified]**

**Fix (Medium).** Add the compatible stand ids to `FORAGE_CROPS` with catalog-derived bands, or validate against `FORAGE_COMPATIBLE_STANDS` in the tool.
