# Findings and fixes — dryland water-stress farmer

Source-first v2 re-audit against the **current** source. `[source-verified]` = current-tree file/symbol evidence; `[runtime-probed]` = probes executed with Node 26 type-stripping (no `bun`); `[committed-artifact]` = checked-in reference file. No live provider; no source/`lat.md/`/golden/reference changes. Findings that no longer reproduce are explicitly marked **RESOLVED** in the last section.

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| W-01 | **Critical** | Drought never fires on the audit seed | OPEN | 3,5,7 |
| W-02 | **High** | Proxy counterfactual and no profit floor | OPEN | 7 |
| W-03 | **High** | ET demand is crop-agnostic | OPEN | 1,3 |
| W-04 | **Medium-High** | Irrigation flag inert | OPEN | 5 |
| W-05 | **Medium** | Flat infiltration cap in live flux | OPEN | 2 |
| W-06 | **Medium** | Silent Ky fallback | OPEN | 4,6 |
| W-07 | **Medium** | ET flux and dry-spell outlook absent from observation | OPEN | 1,2 |

## W-01 — Critical — Drought never fires on the audit seed (OPEN)

- **Evidence [runtime-probed]:** 0 drought triggers on seed "1" across 365 days × 4 phases (catalog p=0.12). [source-verified] `agronomy.ts:792,1437` gates `et0 × (drought?1.5:1)` and `agronomy-field-weather.ts:252` zeroes rain on `isEventActive`; `droughtActiveForState` (`events.ts:117-125`) is observation-only.
- **Why it blocks:** The defining dry spell is dormant, so the stage-weighted drought edge cannot be exercised or rewarded.
- **Fix:** Add a seeded drought scenario/arming tool or run-config pack, or route the crop ET path through `droughtActiveForState`; assert the flux sees drought on the audit seed.

## W-02 — High — Proxy counterfactual and no profit floor (OPEN)

- **Evidence [committed-artifact]:** Seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812, all `profitable:false`; `soilLens("dryland-water-stress-farmer", …)` (`runner/lifecycle-drivers-environmental.ts:748-754`).
- **Why it blocks:** The priced delta is fertility, not water stress.
- **Fix:** Real ET/Ky counterfactual with paired drought/control arms and a fixed-seed profitability floor.

## W-03 — High — ET demand is crop-agnostic (OPEN)

- **Evidence [source-verified]:** `weather.ts#dailyWeather:354` sets `et0Mm = max(0.5,(tMean+10)/5+0.5·u1)`; `agronomy.ts:1437` uses ET0 directly as ETm potential with no `Kc(stage)`.
- **Why it blocks:** A crop coefficient cannot make demand stage-sensitive; only the yield response is weighted.
- **Fix:** Derive ETm from `et0 × cropCoefficient(cropId, stage)` with published bands; keep ungated legacy runs byte-identical.

## W-04 — Medium-High — Irrigation flag inert (OPEN)

- **Evidence [source-verified]:** `etWaterQualityFactor` declares `irrigated?: boolean` (`agronomy.ts:149`) but never references it; caller passes it from irrigation events (`:1438-1442`).
- **Why it blocks:** Rainfed isolation is assumed, not enforced.
- **Fix:** Consume the flag or delete it; add a rainfed-vs-irrigated counterfactual.

## W-05 — Medium — Flat infiltration cap in live flux (OPEN)

- **Evidence [source-verified]:** `soil.ts:501-508` uses texture capacity × `hours` only when supplied, else flat `50`; `agronomy-field-weather.ts:266-272` omits `hours`.
- **Why it blocks:** Texture capacity never governs live infiltration.
- **Fix:** Pass `hours: 0.25` (or phase fraction) from the settlement.

## W-06 — Medium — Silent Ky fallback (OPEN)

- **Evidence [source-verified]:** `waterStressStageFor` returns undefined for unmapped stages (`yield.ts:240-276`); `kyForCropStage` falls back to `overall` (`:288-289`) without a flag.
- **Why it blocks:** An agent cannot tell a calibrated stage from a silent fallback.
- **Fix:** Publish numeric Ky and an explicit `kyStageFallback` flag with band tests.

## W-07 — Medium — ET flux and dry-spell outlook absent from observation (OPEN)

- **Evidence [source-verified]:** `FieldObservation:713-824` has soil water, rain, `etDeficitFactor`, `waterStressKyStage` but no ETa/ETm/demand or multi-day outlook; `get_climate` absent from fallback JSON; observation uses `dailyWeather`.
- **Why it blocks:** The agent cannot see the flux that creates the deficit before yield is lost.
- **Fix:** Add flux/outlook fields and `waterStressAlerts()` with `enablingTool: plant_field`; use regime-aware weather; add `get_climate` to fallback JSON.
## Previously reported — now resolved (verified in current source)

- Ky overlay is gated by real crop/stage mapping rather than a bare `Math.min` (`agronomy.ts:149-167`, `yield.ts:240-309`); `etDeficitFactor`/`waterStressKyStage` are observed.
- Tile drainage reaches soil water through `updateSoilWithFlux` (`agronomy-field-weather.ts:266-272`) with a one-time nightly notice.
- `waterStressFactor` is explicitly documented as advisory in `lat.md/crops.md#Yield and harvest`.
- NEW this pass: `droughtActiveForState` (`events.ts:117-125`) detects drought from a declared event OR the climate regime — but only in observation; the crop ET branch still uses `isEventActive`, so W-01 still reproduces.

## Recommended fix order

1. W-01 — make drought fire on the audit seed; W-02 — real counterfactual and seed floor.
2. W-03, W-05 — crop-aware ET demand and texture-driven infiltration.
3. W-04, W-06, W-07 — enforce isolation, expose numeric Ky/flux/outlook.
