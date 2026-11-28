# Stage 2 — Weather humidity

**Verdict: works.** Humidity is derived from seeded daily weather, varies day to day, and cannot be caller-forged through the public tool. **[source-verified]**

**Design intent.** `lat.md/weather.md#Daily weather` promises daily RH derived from weather; `lat.md/season-workflows.md` expects aeration to use ambient conditions.

**Current source trace.**
- `weather.ts#relativeHumidityForDay` (413+) derives RH from diurnal range, mean temperature, precipitation and a seeded anomaly, clamped to [30,98], on its own RNG coordinate. Called from `dailyWeather:389` and the `weatherForRunDay` paths (~1179, ~1570).
- `storage-logistics.ts#storageAirForDay` (213-243) states it resolves air "only from the seeded daily weather", explicitly `void overrides` (234), and returns `source:'weather'` when temperature and RH are finite, otherwise a neutral default.
- `tools/registry/storage.ts#aerateStorage` (983-995) passes weather-derived air into `aerateGrainLot` and echoes `ignoredArgs` when a caller supplies air keys (~1010-1020).

**Runtime probe.** Seed 1 days 1–5: RH `[66.4, 58.3, 77.4, 55.2, 64.8]` — real variation and a wet-day bump. **[runtime-probed]**

**What works / gaps.** Weather linkage is genuine and anti-forgery holds at the tool boundary. Remaining gap: the *engine helper* `drying.ts#aerateGrainLot:1228-1280` still accepts `airTemperatureC`/`relativeHumidityPct` directly (needed for pure tests); only the registry enforces weather truth. **[source-verified]**

**Fix (Medium).** Add a weather-attestation/source field to `AerateGrainInput` and reject `source:'caller'` inside `aerateGrainLot`, keeping pure tests explicitly attested.
