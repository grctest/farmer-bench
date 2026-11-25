# Findings and fixes — field-microclimate farmer

Original source-verified audit of the **current** tree. Every section-4 symbol was opened and its callers/callees traced across engine, state, tools, spatial, observation and the committed reference artifact. No code or `lat.md` was modified; no live provider was invoked. No `bun` binary was available for runtime probes, so findings rest on source tracing plus committed artifacts.

## Verdict

**Not ready** — core gap: the per-field microclimate seam is fully wired but never populated, so frost-pocket/elevation/hail/drydown differences are neutral and only ID-hash noise differentiates fields.

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 2 | F-01, F-02 |
| High | 2 | F-03, F-04 |
| Medium-High | 2 | F-05, F-06 |
| Medium | 2 | F-07, F-08 |
| Low | 1 | F-09 |

## Findings

### F-01 — Critical — no field ever receives a `microclimate` profile
- **Evidence:** `FieldState.microclimate?: FieldWeatherProfile` is declared (`src/farmbench/engine/state/field-state.ts:195-196`; module augmentation in `weather.ts:92-100`), but a whole-tree search finds no assignment `microclimate:` to a field in `opening-scenarios.ts`, any catalog JSON, any tool handler, or any scenario transform. `fieldWeatherProfileForField` (`weather.ts#fieldWeatherProfileForField:671-682`) therefore always returns 0/0/0/1 defaults.
- **Why it blocks:** the four documented attributes are inert; `fieldWeather`'s profile branch (`weather.ts:643-658`), the hail multiplier and the drydown override never carry non-neutral values. `observe-views.ts:1247-1264` omits the `microclimate` observation block entirely when no explicit profile exists.
- **Fix:** seed `microclimate` per field in `src/farmbench/engine/state/opening-scenarios.ts#buildOpeningState` from a new per-field catalog table (loaded via `src/farmbench/catalog/loader.ts`), with distinct `relativeElevationM`, `frostPocketOffsetC`, `hailRiskMultiplier`, `drydownRatePctPerDay`, `locationM`.

### F-02 — Critical — hail regional floor negates shelter/exposure multiplier
- **Evidence:** `src/farmbench/engine/agronomy.ts:954-963` computes `hailFieldIntensity = max(hailDamageForField({regional, swath, multiplier}), hailActive ? hailRegionalIntensity : 0)`. Since `hailDamageForField` (`weather.ts:1197-1206`) returns `regional × swath(≤1) × multiplier`, a sheltered field (multiplier<1) is floored back to full regional damage; a field outside the swath also takes full regional damage.
- **Why it blocks:** two fields facing the same swath cannot have different hail outcomes, which is the persona's Stage 4 edge.
- **Fix:** remove the `Math.max(..., hailRegionalIntensity)` floor at `agronomy.ts:962`; derive a real per-field intensity from event severity × swath × multiplier, defaulting regional intensity from severity rather than the literal 1 at `:950-953`.

### F-03 — High — harvest drydown uses regional, regime-blind weather days
- **Evidence:** `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture:390-393` builds weather days with `dailyWeather(seed, ((maturityOrdinal+index)%365)+1)`, bypassing `weatherForRunDay`/`weatherForField`. The per-field `drydownRatePctPerDay` override is passed (`:400-402`, from `:822-826`) but is always undefined (F-01).
- **Why it blocks:** even a populated field rate would be driven by regional weather, not the field's realized rain/temperature, so drydown differentials are wrong.
- **Fix:** replace the `dailyWeather` call with `weatherForField({ seed, climate: state.climate, yearIndex, day, fieldId, profile })`.

### F-04 — High — no tool to author a field profile
- **Evidence:** `src/farmbench/tools/input-schema-fallbacks.ts:100-104,554-557` lists `relativeElevationM`, `frostPocketOffsetC`, `drydownRatePctPerDay`, `hailRiskMultiplier` (and `.json` mirrors them), but no mutation tool consumes them; `get_field_microclimate` (`tools/registry/observability.ts:979-1052`) is read-only.
- **Why it blocks:** the agent cannot set or experiment with microclimate attributes even to test the lens.
- **Fix:** add a `set_field_microclimate` tool in `tools/registry/field-work.ts` accepting the four keys and writing `field.microclimate`, validated by a state invariant in `state/invariants-extra.ts`.

### F-05 — Medium-High — frost/elevation effects neutralized by global −2 clamp
- **Evidence:** `src/farmbench/engine/agronomy-field-weather.ts:68-73` sets `frostKillMinC = frost ? min(local.tMinC, -2) : local.tMinC`; with zero pocket/elevation (F-01) and the clamp, a deep pocket and a warm ridge both read −2 during a frost event.
- **Why it blocks:** stand risk cannot vary by frost pocket.
- **Fix:** remove/soften the clamp and derive it from the field's pocket offset; populate profiles (F-01).

### F-06 — Medium-High — no microclimate counterfactual or NAV proof
- **Evidence:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:6-12` omits microclimate; `docs/reference/scripted-year-baseline.json`'s 12 `mechanicScenarios` have no microclimate entry; seed 1 at `:16-23` is `profitCents: -470673`.
- **Why it blocks:** no proof that per-field management moves NAV or wins on the mandated seed.
- **Fix:** add a `microclimate_year` driver/band with careful-vs-control per-field sequencing, a `mechanicScenarios` entry with a profitability floor, and a two-field NAV-delta test.

### F-07 — Medium — forecast reads not field-resolved; cell weather realism-only
- **Evidence:** `get_weather_forecast` builds from `dailyWeather`/`forecastWeather` (`weather.ts:319,491`) with no field path; `cellWeatherInputs`/`hailSwathForDay` (`spatial/weather-field.ts:64,140`) are consumed only in `spatial/grid-tick.ts:547,577` behind `gridTickEnabled`, so standard runs have no cell truth.
- **Why it blocks:** persona cannot plan field harvest order from a forecast, and per-cell variation is unavailable in the default ruleset.
- **Fix:** add a `fieldId` arg to the forecast tool delegating to `weatherForField`; optionally expose a lightweight per-cell weather seam in `standard`.

### F-08 — Medium — no harvest-side field outlook or enabling alert
- **Evidence:** `get_field_microclimate` reports only today's local weather (`observability.ts:1002-1047`); `observe-views.ts:1247-1264` emits the microclimate block only when an explicit profile exists; `observe-alerts.ts` has hail alerts (`:833-843`) but no frost/elevation/drydown harvest-order alert.
- **Why it blocks:** even with data, the agent lacks a predicted per-field moisture/grade signal before harvest.
- **Fix:** add `get_field_harvest_outlook` and a `microclimateHarvestAlerts()` entry with `enablingTool: 'get_field_microclimate'`.

### F-09 — Low — aeration is a bin mechanic, not field drydown
- **Evidence:** `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct:489` takes air temp/RH and is used by bin aeration (`drying.ts:902`), not standing-crop drydown; it cannot substitute for `drydownRatePctPerDay`.
- **Why it blocks:** minor; a reader might mistake it for the field mechanic.
- **Fix:** document the distinction; keep standing drydown in `harvest-moisture.ts`.

## Resolved since the prior audit

- **`FieldWeatherProfile` never constructed / no state seam (old F-01, F-02):** partially fixed — the seam now exists (`field-state.ts:195-196`, `weather.ts:92-100`), `fieldWeatherProfileForField` is called by agronomy/tools/observation, and `get_field_microclimate` is registered; but no field is ever given a profile (F-01 here).
- **Hail multiplier unused (old F-03):** partially fixed — `hailRiskMultiplier` is now passed into `hailDamageForField` (`agronomy.ts:958-960`) and the coarse 0.35 floor is gone, but replaced by a regional floor (F-02 here).
- **No `get_field_microclimate` tool / schema keys (old F-02):** fixed — tool at `observability.ts:979` and keys in `input-schema-fallbacks.ts:100-104`.
- **Drydown rate crop-level only (old F-05):** partially fixed — per-field override reaches `estimateCalibratedHarvestMoisturePct` (`crop-completion.ts:400-402`), but is never populated and uses regional weather (F-03 here).
- **Swath geometry dead / 0.35 floor (old F-03, F-10):** fixed — `hailSwathIntensity` is live with location (`weather.ts:1152-1194`, `agronomy.ts:939-948`); the new floor is F-02.
- **`cellWeatherInputs` no callers (old F-08):** fixed — called in `spatial/grid-tick.ts:577` (realism-only).
- **`frostHarvestGate` dead (old F-07):** still a helper with a seam-request comment (`weather.ts:1074-1081`); out of the persona's stand-risk scope.

## Recommended fix order

1. **F-01** (populate per-field profiles from catalog/opening state) — unblocks every other stage.
2. **F-02** (remove hail regional floor) — makes exposure consequential.
3. **F-03** (field-resolved drydown weather) — makes moisture consequential.
4. **F-04** (authoring tool) — gives the agent control/experimentation.
5. **F-05 / F-06** (frost clamp, counterfactual/profit floor) — completes risk and proof.
6. **F-07 / F-08 / F-09** — forecast/harvest outlook, alerts, documentation cleanup.
