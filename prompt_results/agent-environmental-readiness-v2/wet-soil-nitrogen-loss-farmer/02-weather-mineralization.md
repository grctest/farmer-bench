# Stage 2 - Weather-driven mineralization

## What works (source-verified)

- `src/farmbench/engine/soil.ts#dailyNitrogenMineralizationKgHa` (~860-908)
  prices mineralization from the active organic pool at a 0.005/day base rate
  (`ratePerDay` override supported), a temperature factor
  `min(2.5, 2 ** ((T - 20)/10))`, and a water factor that is zero below wilting
  point, linear to field capacity and falls to 0.5 at saturation. It returns
  zero at or below 0 C and is capped by the active pool.
- `updateSoilWithFlux` (~593-601) now scales the returned daily rate by
  `hoursScale` (0.25 at a six-hour tick), transfers the mineralized N from
  `activeOrganicNitrogenKgHa` into `ammoniumNitrogenKgHa` and
  `nitrogenKgHa`, and records it through `postNitrogenProcessFlux`. The
  N invariant (`nitrogen = nitrate + ammonium`) and the mass-balance assertion
  hold.
- The live call site is `agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  (~319-326), once per field per phase (four times a day), with
  `precipMm = daily / 4` and `hours: 6`.

## Gaps for an agent

- Mineralized N enters ammonium only, and nothing nitrifies it back to
  nitrate, so it is invisible to the denitrification and leaching curves that
  read nitrate. (F3)
- Soil temperature relaxation is still a per-tick 0.3 of the air gap
  (`soil.ts` ~570-574), so a quarter-day day converges 76% instead of 30% -
  and that temperature is the mineralization temperature factor. (F7)
- The per-cell organic-matter credit is 0.125 kg/ha per tick
  (`spatial-nutrients-spray-health.ts` ~361-364, `grid-tick.ts` ~877) while
  `lat.md/nutrient-herd-detail.md` calls it per day, a 4x read. (F7)

## Verdict

**Functional** (real, mass-balanced pool transfer, now correctly rate-scaled).
Residual time-basis and N-cycle gaps remain (F3, F7).
