# Stage 4 — Weather linkage

**Question:** does actual daily weather drive storage temperature and humidity, or are they caller defaults? Specifically, does `relativeHumidityForDay` ever reach `dryStorageSuitability`/`honeyGrade`?

**Answer:** **No.** `relativeHumidityForDay` is computed into `DailyWeather` but has exactly one caller (`dailyWeather`), and no tool or engine system passes its result into storage. Weather *does* drive forage and therefore honey volume, which makes the storage gap especially stark.

## What works

- `relativeHumidityForDay` (`src/farmbench/engine/weather.ts#relativeHumidityForDay:157-189`) is a real, deterministic, bounded model: a humid baseline of 78 %, minus diurnal-range ventilation and heat drying, plus a +12 wet-day bump and a seeded `humidity`-stream anomaly, clamped to 30–98 % (`:180-188`). It uses its own RNG coordinate so temperature/precipitation draws stay bit-identical. `NEUTRAL_RELATIVE_HUMIDITY_PCT = 65` and `validateRelativeHumidityPct` (`:44,191-194`) exist for dryness checks. [[lat.md/weather#Weather and climate#Daily weather]]
- `dailyWeather` (`weather.ts#dailyWeather:103-148`) calls `relativeHumidityForDay` at `:142` and stores the result on `DailyWeather.relativeHumidityPct`; `validateDailyWeather` checks it at `:229`.
- Weather genuinely reaches honey **production**. `createApiarySystem` (`src/farmbench/engine/bees.ts#createApiarySystem:595-1113`) calls `weatherForRunDay` (`:614-619`), builds `forageIndex` from `wx.tMaxC/tMinC/windMs/precipMm` (`:737-743`), and feeds the result into `updateColony`'s `forageWeather` (`:744-760`). Temperature, wind and rain therefore change nectar flow and the kilograms of honey available to harvest.
- `manageBeesForage` (`registry-livestock-bees-actions.ts#manageBeesForage:1287-1334`) explicitly falls back to `dailyWeather(seed, day)` when `tMaxC` is omitted (`:1303-1318`), proving the weather→tool bridge exists where it was implemented. It is compute-only (`state` unchanged), consistent with an advisory.

## What is broken or missing for an AI agent

- **F-02 (critical): the humidity path is severed at storage.** A caller trace of `relativeHumidityForDay` across all 222 non-test TypeScript source files finds only `weather.ts:142`. No tool, system, or seam reads `DailyWeather.relativeHumidityPct` for honey. `dryStorageSuitability` receives `humidityPct` exclusively from the caller default `55` (`registry-livestock-bees-actions.ts:1236`). [[lat.md/weather#Weather and climate#Daily weather]]
- **No storage temperature model exists.** There is no `storageTempC` on apiary or storage state, no cellar/barn temperature curve, and no link from ambient `tMaxC`/`tMinC` to `tempC` in `dryStorageSuitability`. The `tempC` argument defaults to a benign 20 °C (`:1235`), so the `tempC > 30` loss branch and the `tempC < 10` crystallization branch are both unreachable without an explicit caller override.
- **No day-indexed storage history.** `dryStorageSuitability` takes a single `days` number (default 180) rather than accumulating conditions per day. A humid week followed by a dry month cannot be modeled, so there is no way for a season's actual weather to produce a realistic storage trajectory.
- **`warm/humid` and `cool` are not observable drivers for the agent.** `ApiaryObservation` (`observe.ts:212-224`) has no weather-derived storage field, and `get_apiary_quality` (`foundation.ts:382-427`) has none either. The agent cannot align a buy/sell decision with a humid spell even when the simulation knows about it.
- **Contrast with crops makes the gap explicit.** Grain drydown *does* integrate weather humidity: `estimateFieldHarvestMoistureWithHumidityPct`, `saturationVaporPressureKpa`, and `resolveAerationHumidity` are documented in [[lat.md/crop-operations#Crop operations#Valuation and moisture]]. Honey storage has no equivalent integration. [[lat.md/crop-operations#Crop operations#Hauling and storage]]

## How to fix

1. Add a bounded per-season storage log on the apiary seam (e.g. `storageConditions: {day, tempC, humidityPct}[]`) advanced by a nightly system in `createApiarySystem` (`bees.ts#createApiarySystem:595-1113`), deriving `humidityPct` from `weatherForRunDay(...).relativeHumidityPct` and `tempC` from a documented ambient→storage transfer function (e.g. cellar damping toward 15 °C) plus any purchased cooling.
2. Change `manageBeesStorage` (`registry-livestock-bees-actions.ts:1227-1285`) to default `humidityPct`/`tempC`/`days` from that log rather than from literals, and accumulate loss across days instead of a single `days` exponent.
3. Route the result into grade and price as described in Stage 3, and expose the same weather-derived fields in `ApiaryObservation` (`observe.ts:212-224`) and `apiaryQuality` (`foundation.ts:382-427`).
4. Add a seeded test asserting that a run with a known humid spell produces a higher storage loss and a lower realized honey price than a dry-run control with identical colony state, and that `relativeHumidityForDay` appears in the call graph of the storage path.

## Evidence

Source-verified: `weather.ts:44,103-148,142,157-194,229`; `bees.ts:595-760`; `registry-livestock-bees-actions.ts:1287-1334,1227-1285`; `observe.ts:212-224`; `foundation.ts:382-427`; full-tree grep of `relativeHumidityForDay` (one production caller). Runtime probe unavailable (environment EIO) — see folder README.
