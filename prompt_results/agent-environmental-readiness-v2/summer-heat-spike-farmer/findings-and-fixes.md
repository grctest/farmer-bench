# Findings and fixes — summer heat-spike farmer

Counts: 0 Critical, 0 High, 2 Medium, 3 Low.

The prompt's central suspicion (spike probability used only to publish a notice) is **not
current**: the seeded draw mutates `tMaxC`/`tMinC` before crop, livestock and labour consumers
read them. The remaining items are documentation and constant-hygiene issues.

---

## F79-1 — Low — `HEAT_SPIKE_PROBABILITY` is not exported; the published band duplicates magic numbers

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/weather.ts:218` (`const HEAT_SPIKE_PROBABILITY = 0.05`,
  no `export`); `src/farmbench/engine/observe-views.ts:472-474` (`5`, `5`, `9`).
- Why: the prompt and lat docs cite `weather.ts#HEAT_SPIKE_PROBABILITY`, but it is private, and
  the agent-facing band is a separate copy. If the draw changes, the published probability can
  silently disagree.
- Exact fix: `export const HEAT_SPIKE_PROBABILITY = 0.05;` plus exported band constants, and
  import them into `observe-views.ts` instead of literals.
- Re-verified: `HEAT_SPIKE_PROBABILITY` is still private (`src/farmbench/engine/weather.ts:218`) and the
  published band is still a separate copy (`src/farmbench/engine/observe-views.ts:472-474`)
  (source-verified). The same readout object is now emitted from two places
  (`observe-views.ts:751-759` and `:1774-1782`).
- Correction: only the prompt cites `weather.ts#HEAT_SPIKE_PROBABILITY`; no non-cache `lat.md`
  section mentions it (grep over `lat.md/` matched only `lat.md/.cache`).
- Fix status: partially already implemented. The band constants already exist as exported named
  constants (`observe-views.ts:472-474`), so only the probability export and the duplicated readout
  object remain.
- Improved fix: export `HEAT_SPIKE_PROBABILITY` and derive the published band from it (for example
  `HEAT_SPIKE_PUBLISHED_PROBABILITY_PCT = HEAT_SPIKE_PROBABILITY * 100`, with the uplift bounds
  shared as `HEAT_SPIKE_MIN_UPLIFT_C`/`HEAT_SPIKE_MAX_UPLIFT_C` in `weather.ts`); build the
  `spikeProbabilityBand` object once and spread it at both `observe-views.ts` sites.
- Positive regression: changing one constant updates the draw, the published band and both readouts.
- Negative regression: no behavior change while values are equal.

---

## F79-2 — Low — `yield.ts#floweringHeatYieldFactor` citation drifts; owner is `timing-curves.ts`

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` (`:699`),
  imported at `src/farmbench/engine/agronomy.ts:132`, called `:1804`.
- Why: there is no `floweringHeatYieldFactor` in `yield.ts`; an auditor following the prompt's
  file would conclude the symbol is missing.
- Re-verified: `floweringHeatYieldFactor` is owned by `src/farmbench/engine/timing-curves.ts:699`,
  imported at `src/farmbench/engine/agronomy.ts:132` and called at `:1804` (source-verified).
- Correction: `lat.md/crops.md:41` already cites
  `[[src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor]]`; the drift is only in the
  prompt (`prompts/environmental-prompts/79-summer-heat-spike-farmer.md`). No lat.md edit is needed.
- Exact fix: update the prompt citation to `timing-curves.ts#floweringHeatYieldFactor`.

---

## F79-3 — Low — Heat-spike draw and uplift are duplicated in two regime functions

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/weather.ts#applyClimateRegime` (`:1355-1372`) and
  `#applyClimateRegimeState` (`:1890-1907`).
- Why: identical bernoulli/uniform draws and uplift live in two places. The resolver applies
  exactly one today (`weather.ts:1962-1977`), so there is no current double count, but chaining
  them would apply the spike twice.
- Re-verified: the duplication is still present at `weather.ts:1357-1372` and `:1892-1907`, and
  `resolveWeatherForDay` still chooses exactly one branch (`weather.ts:1962-1977`)
  (source-verified). Confirmed as written.
- Exact fix: extract `applyHeatSpike(weather, seed)` and call it once from each function (or
  once in the resolver).
- Positive regression: both paths yield the same spiked temperature as today.
- Negative regression: applying both functions in sequence still adds the uplift exactly once.

---

## F79-4 (Low -> Medium) — No explicit heat-spike marker in the forecast; the agent must infer it from temperature

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/weather.ts#forecastWeather` (`:554-638`),
  `observe-views.ts:751-759`.
- Why: the forecast resolves the spiked truth, but nothing labels a day as a spike; the readout
  is only a climatological band. An agent can see a hot day but not that it is the seeded
  spike event.
- Correction: the premise above is wrong for the public tool. `get_weather_forecast` calls
  `forecastWeatherWithConfidence(seed, targetDay, horizonDays, state.clock.day)` with no field
  and no catalog (`src/farmbench/tools/registry/observe.ts:551-556`); `forecastWeather` then
  takes the `field?.fieldId === undefined` branch and reads `dailyWeather(seed, targetDay)`
  (`src/farmbench/engine/weather.ts:597-598`), which never applies the heat spike. Only the
  field/catalog forecast paths go through `weatherForField` -> `weatherForRunDay`. So the public
  forecast does not merely lack a marker - it publishes an unspiked temperature for a spike day.
- Regrade rationale: Medium, not Low. The forecast is the orientation tool for this lens and it
  contradicts settlement weather on spike days; it is not High because the spike is 5%/day and
  the herd heat-window alerts (`observe-alerts.ts:2718-2722`) are computed from the spiked
  `weatherForRunDay` truth.
- Improved fix: first make the no-field forecast path regime-aware, i.e. resolve truth through
  `weatherForRunDay({ seed, climate, yearIndex, day: targetDay })` (pass `state.climate` from the
  tool) instead of raw `dailyWeather`; then add `heatSpikeProbable: true` (and the band) when
  `tMaxC - climatologicalNormal >= HEAT_SPIKE_PUBLISHED_MIN_UPLIFT_C`.
- Positive regression: a spike day's forecast `tMaxC` matches the spiked settlement temperature
  within forecast noise, and the day is flagged.
- Negative regression: an ordinary hot day below the uplift is not flagged, and non-summer days
  are unchanged.

---

## New findings (enhancement pass)

### NEW-01 (Medium) - Heat spike lives only in the climate-regime wrapper, so direct `dailyWeather` callers see unspiked weather

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/weather.ts#applyClimateRegime` (`:1357-1372`) and
  `#applyClimateRegimeState` (`:1892-1907`) are the only owners of the heat-spike draw; direct
  `dailyWeather` callers include `agronomy.ts:377` (quarterly GDD), `tools/registry/labor.ts:2067`
  (labour temperature readout), `greenhouse-climate.ts:243,277,300,432`, `forage.ts:498,574` and
  `engine/observe.ts:529` (forage forecast).
- Why: `dailyWeather` is documented as the generator (`weather.ts:368-369`), and the published
  basis string says `weather.ts#dailyWeather seeded heat-spike draw for crop-year months 6-8`
  (`observe-views.ts:757` and `:1780`), but the draw is actually applied afterwards in the regime
  wrappers. Any consumer that calls `dailyWeather` directly gets the unspiked day while
  `weatherForRunDay`/`weatherForField` consumers get the spiked one: two different temperatures
  for the same seeded day. This is the root cause of F79-4.
- Fix: move the spike into `dailyWeather` (keyed by seed/day) - or into one shared
  `spikedRegionalWeather(seed, day, regime)` helper used by both the generator and the two regime
  wrappers - and delete the two wrapper copies so it applies exactly once. Update the basis string
  to name the real owner.
- Positive regression: on a spike day, `dailyWeather(seed, day).tMaxC` equals
  `weatherForRunDay(...).tMaxC` up to the regime temperature delta, and the forecast shows the
  spike.
- Negative regression: non-summer days are bit-identical, and no day receives the uplift twice
  (assert `weatherForRunDay` equals the unspiked value plus exactly one uplift).

---

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| F79-1 | Confirmed | Private constant and duplicated published band still present (`weather.ts:218`, `observe-views.ts:472-474`, `:751-759`, `:1774-1782`); fix partially already implemented. |
| F79-2 | Corrected | Symbol drift is real, but only the prompt cites `yield.ts`; `lat.md/crops.md:41` already cites `timing-curves.ts#floweringHeatYieldFactor`. |
| F79-3 | Confirmed | Duplicate draw/uplift still in both regime functions; resolver applies one (`weather.ts:1962-1977`). |
| F79-4 | Corrected (Low -> Medium) | The public forecast path reads raw `dailyWeather` and omits the spike entirely, not just the marker. |
| NEW-01 | New (Medium) | Spike is applied in the regime wrapper, not `dailyWeather`; direct callers get a different truth. |

Counts: 2 confirmed / 2 corrected / 0 invalidated / 1 new. No runtime was re-probed (seed 42,
current ruleset, "standard diversified farm", 365 days); the economic magnitude stays unmeasured.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F79-1 | Low | OPEN | `HEAT_SPIKE_PROBABILITY` is still private (`src/farmbench/engine/weather.ts:218`) and the published band is still a separate literal set (`observe-views.ts:472-474`) emitted from two duplicated readouts (`:751-759`, `:1774-1782`). No register fix. |
| F79-2 | Low | DEFERRED | Only the prompt still cites `yield.ts#floweringHeatYieldFactor` (`prompts/environmental-prompts/79-summer-heat-spike-farmer.md:35`); the owner is `timing-curves.ts:699` (called at `agronomy.ts:1820`) and `lat.md/crops.md:41` is already correct. Prerequisite: prompt edit, outside this pass's editable scope. |
| F79-3 | Low | OPEN | Duplicate draw/uplift is still in both regime functions (`src/farmbench/engine/weather.ts:1357-1372`, `:1892-1907`); the resolver still applies exactly one branch (`:1962-1977`), so chaining would double-count. No register fix. |
| F79-4 | Medium | OPEN | Public forecast still calls `forecastWeatherWithConfidence` with no field/catalog (`src/farmbench/tools/registry/observe.ts:551-556`), so `forecastWeather` reads raw `dailyWeather` (`weather.ts:597-598`); no heat-spike marker is published. The temperature leg shares rainfall-regime F-1's root; the marker flag is not covered there. |
| NEW-01 | Medium | OPEN | `dailyWeather` still has no heat-spike draw (`src/farmbench/engine/weather.ts:369-457`); it lives only in the regime wrappers (`:1357-1372`, `:1892-1907`), so direct callers such as the no-field forecast (`:597-598`) see unspiked weather. No register fix. |

Counts: 5 dispositioned - 0 fixed, 0 duplicate, 0 by-design, 1 deferred, 4 open, 0 needs-runtime.
<!-- closure-pass:end -->
