# Stage 3 - Rain-driven erosion and nutrient runoff

## What works (source-verified)

- The agronomy pass computes
  `erosionRateKgHa = erosionLossKgHaPerYear({slopePct, annualRainMm: 900 + localWeather.precipMm * 10, coverPct, residueKgHa}) * tillagePolicyFor(field).erosionMultiplier`
  (`src/farmbench/engine/agronomy.ts`, lines 1508-1515).
  `src/farmbench/engine/soil.ts#erosionLossKgHaPerYear` (lines 1246-1260) scales
  2,000 kg/ha by slope (0.2 + slope*0.12), rain (rain/800) and a protection term
  (1 - 0.7*cover - 0.25*residue, floor 0.05).
- Waterway sediment is added when tile exists:
  `waterwaySedimentLossForField` (`src/farmbench/engine/tile-drainage.ts`, lines
  644-659) prices a grassed waterway from runoff, slope and condition,
  discounted by conveyance (`#waterwayConveyanceShare`, lines 362-366).
- The Night debit is real and pool-capped:
  `nightlySoilLossKgHa = erosionLossKgHa / 365`, then
  `applyErosionSoilDebit(soil, nightly, 2, min(0.002, nightly/100000))`
  (agronomy.ts lines 1527-1540; `src/farmbench/engine/soil.ts#applyErosionSoilDebit`,
  lines 1487-1547) removes organic matter and N/P/K with surface enrichment.
- P/K runoff is settled every tick through
  `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  (lines 351-373): `runoffForField({field, precipMm: runoffDepthMm, ...})` where
  runoff depth is `max(precip/4, waterFlux.runoffMm)`, then `applyNutrientFlux`
  removes the P/K. `phosphorusPotassiumRunoffKgHa`
  (`src/farmbench/engine/soil.ts`, lines 1435-1471) is threshold-based (P above
  12 kg/ha, K above 90) with transport from depth, slope and cover. Opening
  fields start at P 38 / K 200 (`src/farmbench/engine/scenario.ts`, lines
  107-108), so the loss is live.
- Tile drainage is the real relief and is itself a route:
  `tileDrainageForSoilWater` writes soil water through
  `src/farmbench/engine/soil.ts#updateSoilWithFlux` (agronomy-field-weather.ts
  lines 309-326, `hours: 6`).

## Gaps for an agent

- **Bare unmanaged ground is exempt.** `managedField` (agronomy-field-weather.ts
  lines 153-156, used at line 355) requires a crop stand, residue record or
  prior erosion record; the same gate is in `runoffForField`
  (soil.ts lines 1407-1412), and agronomy.ts lines 1508-1530 zero the erosion
  rate and the nightly debit for unmanaged fields. A bare, freshly worked field
  with no residue record - the most erodible state - accrues no erosion, no
  P/K runoff, no yield-memory penalty and no complaint (High - H1).
- **"Annual" rain is a per-day synthesis.** `annualRainMm: 900 + localWeather.precipMm * 10`
  (agronomy.ts line 1511) means a 20 mm day reads as 1,100 mm/year and a dry
  day as 900 mm/year; the rate reacts to one day's rain, not the season's total
  or the Ames anchor (Medium - M1).
- **Waterway sediment is inert in play.** `install_tile` hardcodes
  `waterwayFraction: 0` (`src/farmbench/tools/registry/field-work.ts`, line
  1437) and no tool raises it or repairs `waterwayCondition`
  (`repairTileBlowout` restores only tile condition, tile-drainage.ts lines
  592-600). With fraction 0, exposure is 1 and the conveyance discount is 0
  regardless of condition, and waterway maintenance is always 0
  (`#waterwayAnnualMaintenanceCents`, lines 669-673). The degraded-vs-sound
  behaviour is exercised only by a test fixture with `waterwayFraction: 0.1`
  (`tests/unit/engine/w2-soil-water-nutrient-physics.test.ts`, lines 272-286)
  that no public tool can produce (Medium - M5).
- **Unit mixing on the waterway term.** `waterwaySedimentLossKgHa` is a
  per-event loss from one day's runoff (rainMm * slope * 2 * exposure,
  tile-drainage.ts lines 634-636) but is added to an annual rate and then
  divided by 365 before the debit (agronomy.ts lines 1524-1530). The same mixed
  quantity also feeds the 25 kg/ha complaint threshold and a 20,000 kg/ha yield
  scale (Medium, folded into M3/M5 evidence).
- **Read/settle mismatch.** The field observation computes runoff without the
  managed gate (observe-views.ts lines 3585-3605), while settlement and
  `get_erosion_status` return zero for unmanaged fields - the observation can
  show a P/K loss the engine never removes (Medium - M4).
- Runoff depth on non-Night phases uses `precip/4` (a quarter of a day's rain
  applied per tick, four times), consistent by construction, but the P/K
  transport saturates at 25 mm depth (Low - L1).

## Verdict

**Exposed, reachable and functional** with real state mutation: the debit,
runoff removal and waterway term all write soil. The bare-ground exemption,
the single-day rain input and the inert waterway lever weaken the
externality's physical fidelity.
