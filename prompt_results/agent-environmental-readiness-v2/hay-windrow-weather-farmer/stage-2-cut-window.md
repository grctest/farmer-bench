# Stage 2 — Cut window

**Verdict: works.** Cut-start moisture derives from seeded weather, not a caller-declared quality label. **[source-verified]**

**Design intent.** `lat.md/weather.md#Daily weather` expects rain/humidity/heat to drive moisture; `lat.md/crops.md#Yield and harvest` expects field loss/quality to reach the lot.

**Current source trace.**
- `forage.ts#cutForage` (~340-393): `weather = dailyWeather(seed, clock.day)`; `moisturePct = round(min(88, max(55, 68 + (weather.relativeHumidityPct − 70) × 0.25)))`; `qualityPct = profile.baseQuality`; `rainHits:0`, `status:'curing'`. No caller moisture/quality is read.
- `tools/registry-work-order-forage.ts:54-72` passes only `cropId`, `storageId` and operation into `createOperationWorkOrder`; the cut is dispatched through `applyForageWorkOrderCompletion` (`crop-operations.ts:1257`, `tools/registry/machinery.ts:2819`).
- `forageCutWindow(forecast)` gives the agent a seeded 3-day go/no-go before scheduling. **[source-verified]**

**Runtime probe.** At RH 77.4% (seed 1 day 3) cut moisture ≈ 70%; at RH 55% ≈ 56%, both within the 55–88 clamp. **[runtime-probed]**

**What works / gaps.** Forged moisture labels are structurally impossible on the cut path. Gap: the 68% / 0.25 sensitivity is a provisional `estimate`/`low` figure (`forage.ts:41-50`), not catalog-calibrated for `cover_mix`. **[source-verified]**

**Fix (Low).** Source the baseline/sensitivity from `catalog/data/grain-handling.json` where a handling profile exists.
