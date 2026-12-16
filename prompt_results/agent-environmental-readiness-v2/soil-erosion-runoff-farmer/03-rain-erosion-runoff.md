# Stage 3 - Rain-driven erosion and nutrient runoff

## What works (source-verified)

- The agronomy Night pass computes
  `erosionRateKgHa = erosionLossKgHaPerYear({slopePct, annualRainMm: 900 + precip*10, coverPct, residueKgHa}) * tillagePolicyFor(field).erosionMultiplier`
  (`src/farmbench/engine/agronomy.ts` lines 1508-1516).
  `erosionLossKgHaPerYear` scales 2,000 kg/ha by slope (0.2 + slope*0.12), rain
  (rain/800) and a protection term (1 - 0.7*cover - 0.25*residue, floor 0.05).
- Waterway sediment is added when tile exists:
  `waterwaySedimentLossForField` (`tile-drainage.ts` line 644) prices a degraded
  grassed waterway from runoff, slope and condition, discounted by conveyance.
- The Night debit is real and pool-capped:
  `nightlySoilLossKgHa = erosionLossKgHa / 365`, then
  `applyErosionSoilDebit(soil, nightly, 2, min(0.002, nightly/100000))` removes
  organic matter and N/P/K with surface enrichment (soil.ts line 1484).
- P/K runoff is settled every tick through
  `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`:
  `runoffForField({field, precipMm: runoffDepthMm, ...})` where runoff depth is
  `max(precip/4, waterFlux.runoffMm)` (drought suppressed), then
  `applyNutrientFlux` removes the P/K. `phosphorusPotassiumRunoffKgHa` is
  threshold-based (P above 12 kg/ha, K above 90) with transport from depth,
  slope and cover.
- Tile drainage is the real relief and is itself a route:
  `tileDrainageForSoilWater` writes soil water through
  `src/farmbench/engine/soil.ts#updateSoilWithFlux`.

## Gaps for an agent

- **Bare unmanaged ground is exempt.** `managedField` (agronomy-field-weather.ts
  line 153 and soil.ts line 1400) requires a crop stand, residue record or prior
  erosion record. A bare, freshly worked field with no residue record - the most
  erodible state - accrues no erosion and no runoff.
- **"Annual" rain is a per-day synthesis.** `annualRainMm: 900 + localWeather.precipMm * 10`
  means a 20 mm day reads as 1,100 mm/year and a dry day as 900 mm/year; the
  erosion rate reacts to one day's rain, not the season's total or the Ames
  anchor.
- Runoff depth on non-Night phases uses `precip/4` (a quarter of a day's rain
  applied per tick, four times), which is consistent by construction, but the
  P/K transport saturates at 25 mm depth so heavy storms are indistinguishable
  above that.

## Verdict

**Exposed, reachable and functional** with real state mutation. The exemptions
and the rain input weaken the externality's physical fidelity.
