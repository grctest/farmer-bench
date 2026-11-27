# Stage 1 — Orientation

**Verdict: Works.** The agent sees grain moisture, ambient temperature, relative humidity and aeration state through storage status and the observation layer.

**Design intent.** `lat.md/crops.md` and `lat.md/weather.md#Daily weather` expect a weather-aware grain view; `lat.md/tool-domains.md` expects enabling schemas.

**Source-verified trace (S).**
- `tools/registry/storage.ts#aerateStorage` result includes `equilibriumMoisturePct`, `relativeHumidityPct`, `airTemperatureC`, `airflowHours`, `fanCostCents`, `moisturePct`, `quantity`, `valueCents`, `spoilageAvoidedBu` and `airSource` (`:1004-1022`).
- `tools/registry/observability.ts:220-236` resolves `airTemperatureC = (weather.tMinC+weather.tMaxC)/2` and `relativeHumidityPct = weather.relativeHumidityPct` from `dailyWeather(seed, day)` and publishes `aerationEquilibriumMoisturePct` (`:233`).
- `engine/observe-views.ts` surfaces lot grade/moisture via `grainStorageRiskReadout` (`:402`, `:454`, `:586`, `:634`); `observe.ts:1398` types `mycotoxinRiskIndex`.
- Fallback schema keys `manage_storage`, `dry_batch`, `get_bin_safety_status` exist in `tools/input-schema-fallbacks.json`.

**Runtime probe (R).** `aerationEquilibriumMoisturePct(20,70)=16.6`, `(10,50)=13.2`; no CLI run.

**What works / gaps.** All orientation fields are available without a live model. Gap: the agent must call `manage_storage` status / an observation tool to see air state; the evening prompt cheat-sheet (`providers/prompt.ts#buildDayPrompt`) does not surface moisture next to the weather lines.

**Fix.** Add a one-line moisture/equilibrium hint to `buildDayPrompt`'s core-tool cheat-sheet (Low: `src/farmbench/providers/prompt.ts#buildDayPrompt`).
