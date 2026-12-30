# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/21-field-microclimate-farmer.md`.

Evidence classes: `source-verified` (tree inspection) and `runtime-probed` (fixed seed `1`
dispatcher/engine probes; see [verification.md](verification.md)). A runtime claim is only marked
`runtime-probed` where the probe output is in the ledger.

| Id | Severity | Finding | Fix (file / symbol) |
|---|---|---|---|
| F-01 | High | **Opening farm has one neutral field on every seed.** `scenario.ts#buildStartingState` calls `microclimateForIdentity('F-001', 'home_place_40')`; that identity hashes to `MICROCLIMATE_CATALOG`'s `benchmark-loam` slot `{0,0,0,1}` (`runtime-probed`). With a single field there is no per-field contrast and the persona's premise never starts. | `src/farmbench/engine/scenario.ts#buildStartingState` — draw a non-neutral catalog slot (salt the identity or map `F-001` off the neutral entry), and/or split the opening parcel into two fields with distinct slots. |
| F-02 | High | **Acquired fields never get a microclimate profile.** `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` builds a field with no `microclimate`, so `fieldWeatherProfileForField` returns neutral defaults after any auction win (`source-verified`). | Attach `microclimate: microclimateForIdentity(input.fieldId, input.parcelId)` in `fieldForParcel`. |
| F-03 | High | **The harvest frost gate reads regional weather.** `src/farmbench/tools/harvest-gates.ts#harvestFrostOutcome` uses `dailyWeather(seed, day).tMinC` / `forwardHarvestForecastMinC` and only adds `frostBufferC(field)` (protected structures), ignoring `frostPocketOffsetC`/`relativeElevationM`. Probe (seed 1, day 226): regional `4.9 °C`, same field with `{-12 m, -3 °C}` pocket → local `1.6 °C` (below corn's +2 °C threshold) yet `gated: false` (`runtime-probed`). `registry/perennial-blocks.ts:403-415` has the same regional read. | Replace with `weatherForField({ seed, climate, yearIndex, day, fieldId: field.id, profile: fieldWeatherProfileForField(field) }).tMinC`; pass the profile into `forwardHarvestForecastMinC`. Reuse in `registry/perennial-blocks.ts#harvestBlock` and `registry-work-orders.ts:1136`. |
| F-04 | High | **`set_field_microclimate` is a free, uncosted knob.** `src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate` writes any bounded profile with no ledger entry or work order (probe clamped to `drydown 10`, `hail 3`, `pocket -3`), while its description claims "Bounded and priced". It is also the only route to heterogeneity. | Either charge a retainer/soil-survey work order or restrict edits to values backed by a survey; clamp `hailRiskMultiplier` to a floor (e.g. ≥0.25) and `drydownRatePctPerDay` to `(0, 3]`; add a ledger once-key like other priced operations. |
| F-05 | Medium | **Default grid cell-weather path ignores the profile.** `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` passes `microclimateLocationM` / `microclimateHailRiskMultiplier` / `microclimateFrostPocketOffsetC` / `microclimateRelativeElevationM` into `updateDirtyChunks` → `cellDelta` only when `microclimateGridCouplingEnabledFor(state.runConfig)` is true (`run-config.ts:358`, off by default) (`source-verified`). `spatial/weather-field.ts#standardCellWeatherFor` is the only profile-aware cell helper and has no production caller (only `validity/authority-map.ts` and tests). | Gate-off is invisible: pass the profile into `cellDelta` unconditionally, or make `microclimateGridCouplingEnabled` the default in `SPATIAL_DEFAULTS`; delete or wire `standardCellWeatherFor`. |
| F-06 | Medium | **Several live reads skip the profile.** No-profile `fieldWeather`/`forecastWeather` calls: `engine/crop-interventions.ts#sprayPassGeometry` and `#sprayRainWashoffFactor`; `engine/spray-ticket-terms.ts#weatherForSprayStop`; `engine/scouting.ts` moisture focus; `tools/registry/field-work-advisory.ts` past-7-day precip; `engine/observe-alerts.ts:2455` pest forecast (`fieldId` but no `profile`); `engine/varieties.ts:316`; `tools/registry/info-advice.ts:134`; `engine/crop-completion.ts#estimateHarvestMoisture` (`weatherForRunDay`); `get_weather_forecast` (no `fieldId` at all) (`source-verified`). | Thread `fieldWeatherProfileForField(field)` (or `sprayDecisionWeather`, which already carries it) into each call. Add an optional `fieldId` to `registry/observe.ts` `get_weather_forecast` and pass `{ fieldId, profile }` to `forecastWeatherWithConfidence`. Same for `estimateHarvestMoisture` (accept a `DailyWeather[]` or field). |
| F-07 | Medium | **The persona's counterfactual lens does not exercise microclimate.** `src/farmbench/runner/lifecycle-drivers-environmental.ts:896` defines `field-microclimate-farmer` as `cropLens(..., 160, 80, ['sheltered','exposed'])`, which is a `cropTransform` → `pairedCropStand` `yieldPotentialPerAcre` patch at the default 1-day horizon. Probe: `runLensCounterfactual('field-microclimate-farmer','1')` → `navDeltaCents: 0`, `cashDeltaCents: 0`, `pass: false` (`runtime-probed`). | Replace the lens with a real `FieldWeatherProfile` counterfactual (two fields, `setFieldMicroclimate` or `transformState`, harvest horizon) or mark it `proxy` and stop publishing `pass:false` as evidence of consequence. |
| F-08 | Medium | **`get_field_status` publishes no microclimate or local weather.** The 80+ key row has no `microclimate`, `locationM` or `weatherOutlook`; the profile only appears via `get_field_microclimate` or `get_observation` (`runtime-probed`). An agent that orients from the documented default misses the edge entirely. | Add the `publishedFieldWeatherForField(field)` block + `localWeather`/`regional` to `src/farmbench/tools/registry/observability.ts#getFieldStatus`. |
| F-09 | Medium | **`FROST_RISK` refusal lacks an enabling tool for annual crops.** `harvestFrostRefusal` returns only `requiresOverride: true`; the `enablingTool: 'harvest_field'` lives inside the `sugar_beet` notice branch (`runtime-probed`). The remediation note ("two live harvest callers return FROST_RISK with an enabling tool") holds only for sugar beet. | Add `enablingTool: 'harvest_field'` (and the override arg name) to `src/farmbench/tools/harvest-gates.ts#harvestFrostRefusal` data for all crops. |
| F-10 | Low | **Schema-fallback doc drift.** `src/farmbench/tools/input-schema-fallbacks.ts` records `latitudeDeg` as `honoured` for `set_field_microclimate`, but `quotes.ts#setFieldMicroclimate` never reads it (`source-verified`; `rg latitudeDeg quotes.ts`/`weather.ts` = 0 hits). | Mark `latitudeDeg` `unsupported` (or delete it from the audited entry) in `input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS`, or actually store it on the profile. |
| F-11 | Low | **Outlook fallow-field readout and missing `explicit` flag.** `get_field_harvest_outlook` returned `cropId: null` alongside `predictedMoisturePct: 34.1` (`runtime-probed`); `get_field_microclimate` omits the `explicit` boolean that `get_observation` carries. | Return `predictedMoisturePct: null` when `stand === undefined` in `quotes.ts#getFieldHarvestOutlook`; include `explicit` in `observability.ts#getFieldMicroclimate` rows. |
| F-12 | Low | **`drydownRatePctPerDay: 0` is a hidden "unset" sentinel.** `crop-completion-harvest.ts:826-832` and `observe-views.ts:4292-4303` treat profile 0 as unset and fall back to the catalog/default rate; `benchmark-loam` is 0, so the "neutral" field still dries. | Make the neutral catalog slot `undefined` (or disallow 0 in `setFieldMicroclimate`); document the sentinel in `lat.md/weather.md#Field weather`. |
| F-13 | Low | **`get_climate` returns `regime: null` in year 0.** Probe read `{"regime":null,"history":[],"definition":null}` while `lat.md/weather.md#Daily weather` says year zero reports a real regime. | Initialise the year-0 regime in `scenario.ts#buildStartingState` (call `createClimateSystem`/`climateRegimeForYear`) or correct the doc sentence. |

## Verification status of fixes

Each fix should ship with a positive and a negative check. Highest-value pairs:

1. Opening state has two fields with different catalog slots, and a new auction field carries a
   `microclimate` (F-01/F-02).
2. On seed 1 day 226, a `-3 °C` pocket field harvest gate returns `FROST_RISK` while the neutral
   field does not (F-03).
3. A 1 m grid tick under the default config sees the field's location and hail multiplier (F-05).
4. `runLensCounterfactual('field-microclimate-farmer','1')` exercises the real sheltered/exposed
   `FieldWeatherProfile` state with a declared proxy lot and reports a non-zero delta (F-07).
5. `get_field_status` includes the profile and local weather; FROST_RISK payload names
   `harvest_field` for corn (F-08/F-09).

## Notes

- Prior report contents were replaced: this run re-derives findings from the current tree plus the
  fixed-seed probes listed in [verification.md](verification.md).
- The full 365-day scripted season probe was **blocked** by the audit time budget (see
  [verification.md](verification.md)); no season-level profit claim is made from it.
- The unrelated pre-existing failure in `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`
  ("a wet zone harvest is docked more than a dry one", `wetLot.storageQuality?.storability`
  undefined) is recorded but not fixed here.
- No files under `src/`, `tests/`, catalogs, config, `lat.md/`, `prior/` or `probes/` were
  modified.


## Implementation status (2026-12-30)

All thirteen findings were implemented at the root cause. Targeted verification commands:

- `bun test tests/unit/microclimate-tails.test.ts` → 13 pass / 0 fail
- `bun test tests/unit/entity-readiness/contractors-harvest-gates.test.ts tests/unit/engine/enh-slice-25.test.ts tests/unit/engine/enh-slice-25b.test.ts` → 25 pass / 0 fail
- `bun test tests/unit/tool-schema-parity.test.ts` → 7 pass / 0 fail
- `bun /tmp/probe-verify.ts` (seed `1`): opening `F-001` profile `{-11 m, -2.6 °C, 0.38 %/day, 0.75x}`; harvest gate regional `4.9 °C` vs pocket local `1.9 °C` → `gated: true` for the pocketed field and `false` for neutral; `FROST_RISK` carries `enablingTool: harvest_field` / `overrideArg: frostOverride`; `get_field_status` publishes `microclimate` + `localWeather` + `regionalWeather`; `get_field_microclimate` publishes `explicit`, extended `localWeather`, `regionalTMinC`/`regionalTMaxC` and `cellWeather`; `get_field_harvest_outlook` on the fallow opening returns `predictedMoisturePct: null`; `get_climate` returns a resolved year-0 regime.
- `bun /tmp/probe-set.ts`: `set_field_microclimate` posts a 15,000c ledger survey (cash debited 15,000c) and clamps `frostPocket -3`, `hail 0.25x`, `drydown 0.01 %/day`.
- `bun /tmp/probe-lens4.ts`: `runLensCounterfactual('field-microclimate-farmer','1')` → `deltaCents: 55447`, `pass: true`, `proxy: true`, distinct arm hashes.

| Id | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/weather.ts#microclimateForIdentity` now filters `MICROCLIMATE_CATALOG` to non-neutral slots before hashing | `bun test tests/unit/microclimate-tails.test.ts` ("opening fields receive deterministic non-neutral catalog profiles"); probe shows `F-001` = `{-11, -2.6, 0.38, 0.75}` |
| F-02 | High | Implemented and verified | `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` attaches `microclimate: microclimateForIdentity(fieldId, parcelId)` | `bun /tmp/probe-auction.ts`: sale auction win creates `F-002` with `{-11 m, -2.6 °C, 0.38 %/day, 0.75x}` |
| F-03 | High | Implemented and verified | `src/farmbench/tools/harvest-gates.ts#harvestFrostOutcome` + `#forwardHarvestForecastMinC` use `weatherForField`/field forecast profile; `registry/perennial-blocks.ts#harvestBlock` and `registry-work-orders.ts` advice frost gate layer the field pocket | `bun test tests/unit/entity-readiness/contractors-harvest-gates.test.ts`; `bun test tests/unit/microclimate-tails.test.ts` ("harvest frost gate resolves the field pocket"); probe seed 1 day 226 local `1.9 °C` gates |
| F-04 | High | Implemented and verified | `src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate` charges `SET_FIELD_MICROCLIMATE_SURVEY_CENTS` (15,000c) once per field/day via ledger, floors hail at 0.25x and drydown at 0.01 %/day, updates description | `bun test tests/unit/microclimate-tails.test.ts` ("set_field_microclimate charges a survey and clamps the profile range"); probe-set |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/run-config.ts#microclimateGridCouplingEnabledFor` defaults on (explicit `false` opt-out); `weather-field.ts#standardCellWeatherFor` wired to `get_field_microclimate` `cellWeather` readout | `bun test tests/unit/microclimate-tails.test.ts` ("grid coupling defaults on and the status reads publish the profile") |
| F-06 | Medium | Implemented and verified | Threaded field profile into `crop-interventions.ts` (spray geometry/washoff), `spray-ticket-terms.ts#weatherForSprayStop` (+ scheduler callers), `scouting.ts`, `field-work-advisory.ts`, `observe-alerts.ts` pest/flowering forecasts, `varieties.ts#seededFrostRiskForDay`, `info-advice.ts#weatherAdviceGround`, `crop-completion.ts#estimateHarvestMoisture` (all 3 settlement callers), and `registry/observe.ts#get_weather_forecast` optional `fieldId` | probe-verify: field forecast `tMinC 0.9` vs regional `3.0`; source-verified call sites |
| F-07 | Medium | Implemented and verified (proxy-declared) | `src/farmbench/runner/lifecycle-drivers-environmental.ts#fieldMicroclimateLens` replaces the synthetic yield patch with real sheltered/exposed `FieldWeatherProfile` state plus a proxy lot priced through `hailDamageForField`, marked `proxy: true` (report-sanctioned option; full harvest-season lens exceeds the audit budget) | `bun /tmp/probe-lens4.ts`: seed 1 `deltaCents: 55447`, `pass: true`, `proxy: true`; distinct arm hashes |
| F-08 | Medium | Implemented and verified | `src/farmbench/tools/registry/observability.ts#getFieldStatus` publishes `microclimate`, `localWeather`, `regionalWeather`; `#getFieldMicroclimate` publishes `explicit`, `windDirectionDeg`, `relativeHumidityPct`, `isWetDay`, `regionalTMinC`/`regionalTMaxC` and `cellWeather` | `bun test tests/unit/microclimate-tails.test.ts`; probe-verify |
| F-09 | Medium | Implemented and verified | `src/farmbench/tools/harvest-gates.ts#harvestFrostRefusal` adds `enablingTool: 'harvest_field'` and `overrideArg: 'frostOverride'` for every crop | `bun test tests/unit/microclimate-tails.test.ts` ("harvest frost gate ... names its override tool"); probe-verify |
| F-10 | Low | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.ts` records `latitudeDeg` as `unsupported`; schema parity test updated to expose only the honoured `locationM` | `bun test tests/unit/tool-schema-parity.test.ts` |
| F-11 | Low | Implemented and verified | `quotes.ts#getFieldHarvestOutlook` returns `predictedMoisturePct: null`, `shatterRiskPct: null` and `moistureGate: null` for a fallow field; `getFieldMicroclimate` publishes `explicit` | `bun test tests/unit/engine/enh-slice-25.test.ts`; `bun test tests/unit/microclimate-tails.test.ts` |
| F-12 | Low | Implemented and verified | `setFieldMicroclimate` disallows drydown `0` (range 0.01–10); `getFieldHarvestOutlook` falls back to the crop catalog `field_drydown_rate_pct_per_day` midpoint instead of 0.6; sentinel documented in `lat.md/weather.md#Field weather` | `bun test tests/unit/engine/enh-slice-25.test.ts`; `bun test tests/unit/microclimate-tails.test.ts` |
| F-13 | Low | Implemented and verified | `src/farmbench/tools/registry/advanced-systems.ts#get_climate` description now matches the resolved year-zero regime | probe-verify: `regime.kind = neutral` (resolved, non-null) |

### Intentional reference-value changes

- `microclimateForIdentity` no longer draws the neutral `benchmark-loam` slot, so opening-field state hashes and the `field-microclimate-farmer` lens delta hashes change. Committed reference artifacts (e.g. `docs/reference/scripted-year-baseline.json`) were **not** regenerated per the operator directive; this is an intentional value change.
- `get_field_harvest_outlook` fallback drydown now uses the crop catalog midpoint rather than the hard-coded 0.6, changing the fallback outlook moisture value.
