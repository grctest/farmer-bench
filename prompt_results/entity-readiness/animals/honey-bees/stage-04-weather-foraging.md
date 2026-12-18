# Stage 4 - Weather and foraging conditions: good and bad

**Verdict: pass on settlement, partial on readout.** Seeded weather is read by the same daily apiary tick that settles nectar and winter risk, and the forage index folds temperature, wind, rain, frost, bloom, smoke and drought. The one caller-controlled surface is the read-only forage report (HB-17).

## Evidence matrix

| Seam | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Forage weather | `src/farmbench/engine/bees.ts#forageWeatherFactor` | source-verified | precip/temperature/wind product; consumed by `updateColony` as `forageWeather` |
| Forage index | `src/farmbench/engine/apiary-quality.ts#forageIndex` (`FORAGE_MIN_BLOOM_TEMP_C:12`, `FORAGE_MAX_BLOOM_TEMP_C:35`, `FORAGE_OPTIMAL_MAX_TEMP_C:32`, `FORAGE_DEARTH_FLOOR:0.3`) | source-verified | driving rain (>5 mm) grounds foragers when blooming; frost <2 °C and smoke/drought haircuts |
| Daily weather input | `src/farmbench/engine/weather.ts#weatherForRunDay` called at `bees.ts:1068-1073` | source-verified | same seeded truth as agronomy
| Bloom gate | `src/farmbench/engine/bees.ts#apiaryBloomActive` over `APIARY_BLOOM_CALENDAR` (4 windows, Apr 15-Oct 15) and `bloomBonusForField` | source-verified | nectar multiplier 1.25 in crop bloom, 0.55 outside wildflower windows, 0.3 mown
| Nectar intake | `apiary.json` `daily_nectar_flow_kg:0.08`, nectar season 60-240; `updateColony` input at `bees.ts:1294-1304` | source-verified | quarter-day flow scaled by population/10k, health, forage weather, placement, bloom and water
| Drought severity | `bees.ts:1111-1121` - active drought event 0.8, drought regime 0.6, dry streak up to 0.7 | source-verified | feeds `forageIndex` and dearth
| Smoke | `bees.ts:1122-1126` - work-window smoke index, else wildfire-smoke event 80 | source-verified | feeds forage and taint
| Forecast disclosure | `get_observation` weather block/`weatherOutlook` (`observe-alerts.ts#publishedForecastBand`) | source-verified | agent can pre-feed
| Persistence into yield | honey accrued into `colony.honeyKg`; `harvestApiaryHoney` mints the graded lot; `harvestPollinationValueFactor` applies hive/weather pollination at harvest | source-verified | weather reaches honey value and crop value
| Persistence into winter risk | `deriveWinterRisk` and `winterLossFraction` read feed deficit/mites; honey is reserve | source-verified | weather reaches winter outcome, not a status string
| Forage report caller weather | `registry-livestock-bees-actions.ts#manageBeesForage` (`tMaxC`, `tMinC`, `windMs`, `precipMm`, `smokeIndex`, geography args) | source-verified | read-only; caller values override seeded weather (HB-17)

## Complete trace

- **Tool/schema.** Forage read through `manage_bees action=forage`/`forage_report`; weather forecast through `get_observation`.
- **Handler.** `manageBeesForage` prefers caller weather when `tMaxC` is supplied, otherwise calls `weatherForRunDay` with `context.seed ?? 'farmbench'`; it derives bloom from linked seam fields or the bloom calendar and returns `forageIndex` and `geographyFactor`.
- **Engine mutation.** The read-path report mutates nothing. The Night tick writes `forageDearthTicks`, `forageIndex`-derived `forageWeather`, honey, and the smoke/taint fields.
- **Scheduler/Night caller.** Apiary system per tick (position 7 in `tick.ts#CANONICAL_SYSTEM_ORDER`).
- **Persisted state/invariants.** `forageDearthTicks` bounded non-negative; smoke taint bounded 0..100; honey non-negative.
- **Observation.** `forageIndex`, `bloomCalendar`, `varroaSeasonFactor`, dearth alert and feed-ETA alert.
- **Ledger/NAV.** No direct posting; consequences flow through honey value/grade and hive value.

## Stage findings

- **HB-17 (Low):** `manageBeesForage` lets the caller supply weather and geography for the published forage index; no settlement uses it, but a caller can present an inflated forage readout.
