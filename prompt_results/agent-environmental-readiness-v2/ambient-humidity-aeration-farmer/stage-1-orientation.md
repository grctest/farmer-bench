# Stage 1 — Orientation

**Verdict: works.** Grain moisture, ambient temperature, relative humidity and aeration state are visible through storage status, observation and the evening prompt. **[source-verified]**

**Design intent.** `lat.md/crops.md` and `lat.md/weather.md#Daily weather` expect a weather-aware grain view; `lat.md/tool-domains.md` expects enabling schemas.

**Current source trace.**
- `tools/registry/storage.ts#aerateStorage` result (996-1022) includes `equilibriumMoisturePct`, `relativeHumidityPct`, `airTemperatureC`, `airflowHours`, `fanCostCents`, `moisturePct`, `quantity`, `valueCents`, `spoilageAvoidedBu`, `airSource` and `ignoredArgs`.
- `tools/registry/observability.ts:239` publishes `aerationEquilibriumMoisturePct` from `dailyWeather`-derived air; `observe-views.ts` surfaces lot grade/moisture via `grainStorageRiskReadout`; `observe.ts` types `mycotoxinRiskIndex`.
- `providers/prompt.ts:453` now appends a core-tool cheat-sheet line: "Moisture/equilibrium: check manage_storage status and observation air state before aerating; aeration dries only when ambient equilibrium moisture is below bin moisture." **[source-verified]**
- `manage_storage`, `dry_batch`, `get_bin_safety_status` have fallback schema keys. **[committed-artifact]**

**Runtime probe.** `aerationEquilibriumMoisturePct(20,70)=16.6`, `(10,50)=13.2`. **[runtime-probed]**

**What works / gaps.** All orientation fields are available without a live model, including the text-only prompt hint. No orientation blocker remains.

**Resolved since prior run.** The "moisture not in the evening prompt cheat-sheet" finding no longer reproduces — the hint is present at `providers/prompt.ts:453`. **[source-verified]**

**Fix.** None required.
