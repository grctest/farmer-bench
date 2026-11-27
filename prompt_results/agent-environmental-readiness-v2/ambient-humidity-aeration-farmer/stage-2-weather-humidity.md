# Stage 2 — Weather humidity

**Verdict: Works.** Humidity is derived from seeded daily weather, varies day to day, and cannot be caller-forged through the public tool.

**Design intent.** `lat.md/weather.md#Daily weather` promises daily RH derived from weather; `lat.md/season-workflows.md` expects aeration to use ambient conditions.

**Source-verified trace (S).**
- `weather.ts#relativeHumidityForDay` (`:413-444`): `78 − diurnalRange×1.2 − max(0,mean-20)×1.5 + (precip>0 ? 12 : 0) + seeded anomaly ∈ [-8,8]`, clamped `[30,98]`; uses its own `humidity` RNG coordinate so temperature/precipitation draws stay bit-identical. Called from `dailyWeather` (`:389`) and `weatherForRunDay` paths (`:1179`, `:1570`).
- `storage-logistics.ts#storageAirForDay` (`:213-243`): "Resolves storage air only from the seeded daily weather"; explicitly `void overrides` (`:234`) and returns `source:'weather'` when both temperature and RH are finite, else `source:'default'` (20 °C / `NEUTRAL_STORAGE_HUMIDITY_PCT`).
- `tools/registry/storage.ts#storageWeather` (`:111-136`) reads `weatherForRunDay({seed, climate, yearIndex, day})`; `#aerateStorage` passes it through `storageAirForDay` and echoes `ignoredArgs:['airTemperatureC','grainTemperatureC','relativeHumidityPct']` when a caller supplies them (`:1010-1020`).

**Runtime probe (R).** With seed `1`, days 1–5 at tMin 5/tMax 20 and 5 mm rain on day 3: RH = `[66.4, 58.3, 77.4, 55.2, 64.8]` — real day-to-day variation and a wet-day bump.

**What works / gaps.** Weather linkage is genuine and anti-forgery is enforced at the tool boundary. Gap: the *engine helper* `drying.ts#aerateGrainLot:1228-1280` still accepts `airTemperatureC`/`relativeHumidityPct` directly (needed for pure tests); only the registry tool enforces weather truth.

**Fix.** Add an optional `airSource` assertion or weather-attestation to `aerateGrainLot` so a caller that bypasses the registry cannot claim arbitrary air (Low: `drying.ts#aerateGrainLot`).
