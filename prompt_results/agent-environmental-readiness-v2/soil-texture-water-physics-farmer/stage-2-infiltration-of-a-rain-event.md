# Stage 2 — Infiltration of a rain event

**Verdict: BROKEN — texture-limited infiltration is bypassed on the live path.**

- `src/farmbench/engine/soil.ts#updateSoilWithFlux` (`:491-612`) computes `infiltrationCapacityMmForEvent = hours === undefined ? undefined : infiltrationCapacityMm(texture, OM) * hours` (`:501-504`) and sets `infiltrated = min(precipMm, capacity ?? 50)` (`:505-508`). The texture path only activates when the caller supplies `hours`.
- The sole production caller, `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil:266-272`, passes `precipMm`, `et0Mm`, `airTempC`, `drainageRetentionFactor` and `tileDrainageMm` — **no `hours`** — so every event uses the flat 50 mm cap. Excess becomes `runoffMm` (`:509`).
- Texture still matters indirectly: `drainageRateMmPerHour(soil.texture)` affects ponding drainage (`soil.ts:557`), and `infiltrationCapacityMm` is used for `pondDepthMmForField` (`agronomy-field-weather.ts:326-330`), but the **soil water pool** does not see texture-limited intake.
- **Fix:** pass `hours` from the quarter-day tick (`AGRONOMY_TICKS_PER_DAY = 4`, `agronomy.ts:240`) as `24 / 4 = 6` hours per tick, or call `updateSoilWithFlux` once per day with `hours: 24`. Note this changes standard-run hashes, so it needs a comparability decision (`README.md:14`).

Design intent: `lat.md/crops.md#Soil`; `lat.md/weather.md#Per-field weather and soil settlement`.
