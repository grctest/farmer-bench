# Weather-driven mineralization

## Scope

Warm, wet days release N into the plant-available pool.

## Design intent

`lat.md/crops.md#Soil` names `dailyNitrogenMineralizationKgHa` as the authority; `lat.md/weather.md#Per-field weather and soil settlement` says precipitation and et0 are divided by four each tick and `updateSoilWithFlux` is the sole writer of water and nutrient movement. `lat.md/nutrient-herd-detail.md#Uptake shapes` bounds seasonal demand and mentions the organic-matter mineralisation credit.

## What works

- `dailyNitrogenMineralizationKgHa` is a real temperature/water response: Q10-like `2^((T-20)/10)` capped at 2.5, water factor that peaks at field capacity and falls under saturation. `updateSoilWithFlux` calls it each tick with the updated soil temperature and multiplies by `hoursScale = min(1, hours/24)`.
- The live agronomy call passes `hours: 6` (`agronomy-field-weather.ts#settleFieldWeatherAndSoil`), so a day of 4 × 6-hour ticks accumulates the same daily mineralisation as one daily call (pinned by `tests/unit/engine/w2-soil-water-nutrient-physics.test.ts`).
- Runtime probe P1: at 15 °C / seed-1 loam the daily readout is `4.688 kg/ha/day`, and a 64-day dispatcher advance accumulated `301.05 kg/ha` of mineralised N with the ledger event count at 256.
- Full-year probe P3: annual mineralisation was 691 (seed 1, neutral), 35 (seed 2, drought), 985 (seed 3, neutral), 393 (seed 5, neutral), 67 (seed 7, heat) and 32 (seed 10, drought) kg/ha.
- The season ledger (`soil.nitrogenProcessLedger`) is written via `postNitrogenProcessFlux` with a `tickKey` dedupe, so repeated ticks do not double-count.

## What is broken or missing for an AI agent

1. **Mineralised N never nitrifies into nitrate.** `updateSoilWithFlux` adds `mineralizationKgHa` to `ammoniumNitrogenKgHa` and `nitrogenKgHa` only; `nitrateNitrogenKgHa` is untouched (probe P2: nitrate stayed at 55.00 while ammonium rose from 40 to 301.5 over 60 days). The larva of the loss mechanic (`dailyDenitrificationLossKgHa` / `nitrateLeachingKgHa`) reads only nitrate, so mineralisation cannot refill the pool that is subject to loss. It also creates a split the agent cannot see from `get_field_status`.
2. **Mineralisation is very high relative to demand.** 3–6 kg/ha/day on spring/summer ticks off an `activeOrganicNitrogenKgHa` of 3750 (loam) yields 32–985 kg/ha/year. This swamps any applied fertiliser effect (`100 lb/ac` = 112 kg/ha) and means the "fertility budget" is dominated by mineralisation, not by rainfall-driven loss.
3. **No starting ledger.** On a fresh `createRun`, `soil.nitrogenProcessLedger` is undefined; `get_nitrogen_balance` omits the season totals until the first soil update. Orientation reads on day 1 therefore show no season flux.
4. **The mineralisation readout uses stored water only** (`waterMm / 1000`) while settlement uses the updated temperature; they agree, but the readout cannot see the day's rain until the next tick (minor).

## Exact fixes

- `src/farmbench/engine/soil.ts#updateSoilWithFlux`: add a nitrification term from `ammoniumNitrogenKgHa` to `nitrateNitrogenKgHa` (or split mineralisation half-and-half as the legume credit path already does) so the nitrate pool that feeds denitrification/leaching is refilled.
- `src/farmbench/engine/soil.ts#SOIL_NITROGEN_BASELINES` / `dailyNitrogenMineralizationKgHa`: recalibrate the organic-N baseline or rate so a 365-day mineralisation total is within the crop demand band (e.g. 50–150 kg/ha/yr on loam rather than 300–900).
- `src/farmbench/engine/soil.ts#createSoil`: seed `nitrogenProcessLedger: emptyNitrogenProcessLedger()` so reads have a zero baseline.
- Keep the quarter-day `hoursScale` fix; add a pinned test that a 6-hour × 4 tick mineralisation equals the daily call (already present in `w2-soil-water-nutrient-physics.test.ts`).

## Evidence

- `runtime-probed` P1, P2, P3 (see [verification.md](verification.md)).
- `source-verified`: `src/farmbench/engine/soil.ts#dailyNitrogenMineralizationKgHa`, `src/farmbench/engine/soil.ts#updateSoilWithFlux`, `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`.
