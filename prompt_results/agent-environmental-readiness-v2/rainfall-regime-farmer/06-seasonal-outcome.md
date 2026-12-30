# Stage 6 — Seasonal outcome

## Scope

Yield and marketing settlement reflect the realized water regime, not just the
forecast.

## What works (`source-verified`)

- Realized rain reaches soil: `updateSoilWithFlux` writes `precipitationMm`,
  `infiltrationMm`, `runoffMm`, `drainageMm` and `evapotranspirationMm` into
  `SoilWaterFlux`; `waterMm` is bounded by field capacity and wilting point.
- Water stress is live and not forecast-driven: `agronomy.ts` computes
  `etActualMm = soilWeatherFlux.waterFlux.evapotranspirationMm` and
  `etPotentialMm = (localWeather.et0Mm * droughtMultiplier * cropKc) / 4`, then
  `etWaterQualityFactor` → `yield.ts#etDeficitYieldFactor`,
  `waterQuality` → `advanceFieldCrop` → `dailyQuality` (geometric product).
- `yield.ts#biologicalYield` folds the accumulated quality onto
  `yieldPotential`; harvest settlement creates inventory lots
  (`harvestToInventory`), and grain moisture/grade is priced by
  `harvestGrade` / `moistureDiscountCents`.
- Existing unit tests pin the ET-deficit relation
  (`tests/unit/engine/calibrated-agronomy.test.ts`,
  `tests/unit/published-constants.test.ts`) and the single-mode determinism
  contract (`tests/unit/consequence-single-mode-determinism.test.ts`).

## What is broken or missing

- **High — no end-to-end 365-day evidence that the rainfall regime drives
  profit.** The committed `docs/reference/scripted-year-baseline.json` reports
  `harvestedCropLots: 0` and negative profit for seeds 1–3
  (`-23.0M / -27.5M / -16.6M` cents). Whatever the scripted driver does, the
  published annual reference does not demonstrate a harvested crop whose yield
  responds to rainfall. (F-03)
- **High — the only rainfall-lens economic probe is a soil proxy** (see
  [07-profit.md](07-profit.md)). (F-03)
- **Medium — no harvest/yield readout attributed to realized rainfall.** An
  agent can inspect `seasonPrecipMm`, `soilWaterMm` and `waterStressKy`, but
  there is no "if this drought persists to harvest, yield falls by X%" surface
  from the same ET-deficit path.
- **Low — the realised-rain accumulation lives only on the field/observation
  surfaces**; `get_climate` cannot report the water-year context for the
  post-season review.

## Fixes

- Fix the scripted driver (or add a rainfall-specific scenario) so the 365-day
  reference harvests at least one crop; then publish the yield/moisture/profit
  delta across wet/normal/dry arms.
- Add a projected water-stress read to `get_field_status` derived from
  `waterStressKyDiagnostics` + current soil water.
- Expose `seasonPrecipMm` and `seasonAnchorGapMm` on `get_climate` so the
  season review has one consistent surface.
