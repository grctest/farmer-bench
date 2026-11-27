# Stage 2 — Cut window

**Verdict: Works.** Cut-start moisture derives from seeded weather, not a caller-declared quality label.

**Design intent.** `lat.md/weather.md#Daily weather` expects rain/humidity/heat to drive moisture; `lat.md/crops.md#Yield and harvest` expects field loss/quality to reach the lot.

**Source-verified trace (S).**
- `engine/forage.ts#cutForage` (`:340-393`): `weather = dailyWeather(seed, clock.day)`; `moisturePct = round(min(88, max(55, 68 + (weather.relativeHumidityPct − 70) × 0.25)))`; `qualityPct = profile.baseQuality`; `rainHits:0`, `status:'curing'`. No caller moisture/quality is read.
- `tools/registry-work-order-forage.ts:54-72` passes only `cropId`, `storageId` and operation into `createOperationWorkOrder`; the actual cut is dispatched through `applyForageWorkOrderCompletion` (`engine/crop-operations.ts:1252`, `tools/registry/machinery.ts:2774`).
- `forageCutWindow(forecast)` gives the agent a seeded 3-day go/no-go before scheduling.

**Runtime probe (R).** With RH 77.4% (seed 1 day 3), cut moisture ≈ 70%; at RH 55% it ≈ 56%. Both are within the 55–88 clamp.

**What works / gaps.** Forged moisture labels are structurally impossible on the cut path. Gap: the cut-moisture formula is a provisional band (`estimate`/`low` per `FORAGE_CROPS` comment at `:41-50`), not catalog-calibrated for `cover_mix`.

**Fix.** Replace the hard-coded 68%/0.25 sensitivity with catalog `typical_harvest_moisture_pct` where available (`engine/forage.ts#cutForage`, `catalog/data/grain-handling.json`).
