# Field-microclimate farmer — agentic readiness audit

Audit of `prompts/environmental-prompts/21-field-microclimate-farmer.md` against the current tree on 2026-12-28.
Lens: **per-field frost pockets, relative elevation, hail exposure and drydown rate making identical regional weather produce different field outcomes** over a full 365-day season.

## Verdict

**Implemented** — all 13 findings from the 2026-12-28 audit were fixed at the root cause on 2026-12-30. The seeded world now gives every opening and acquired field a deterministic non-neutral microclimate profile, harvest frost gating reads field-resolved weather (pocket + elevation), grid cell weather couples the profile by default, `set_field_microclimate` is a priced/bounded survey, live reads thread the profile, `get_field_status`/`get_field_microclimate` publish the profile and local weather, the FROST_RISK refusal names its enabling tool, the fallow outlook returns null moisture, the drydown sentinel is bounded/documented, and the `field-microclimate-farmer` lens exercises real sheltered-vs-exposed `FieldWeatherProfile` state (declared `proxy: true`, `deltaCents: 55447`, `pass: true` on seed `1`).

| Stage | Result | Evidence |
|---|---|---|
| 1. Orientation | **implemented** | Opening `F-001` hashes to a non-neutral catalog slot; `get_field_status` and `get_field_microclimate` publish profile, explicit flag, local/regional weather and `cellWeather` (`runtime-probed`) |
| 2. Field resolution | **implemented** | `get_weather_forecast` accepts `fieldId` and resolves the field profile; spray/scouting/advice/pest/variety/harvest-moisture reads thread `fieldWeatherProfileForField` (`runtime-probed` + `source-verified`) |
| 3. Frost and elevation | **implemented** | `harvestFrostOutcome` reads `weatherForField` (seed 1 day 226: regional `4.9 °C`, pocket local `1.9 °C` → `gated: true`) and the refusal names `harvest_field`/`frostOverride` (`runtime-probed`) |
| 4. Hail exposure | **implemented** | Grid coupling is on by default (`microclimateGridCouplingEnabledFor`), `standardCellWeatherFor` backs the `cellWeather` readout, and `hailDamageForField` prices the lens profiles (`runtime-probed` + `source-verified`) |
| 5. Drydown | **implemented** | Profile drydown and field-resolved weather series drive harvest moisture; rate `0` is disallowed by the setter, the legacy sentinel is documented, and the outlook falls back to the catalog rate (`runtime-probed`) |
| 6. Differential harvest | **implemented** | Opening fields are non-neutral and auction fields carry a profile; the harvest frost gate now differentiates two fields under one regional forecast (`runtime-probed`) |
| 7. Profit | **implemented (proxy-declared)** | `runLensCounterfactual('field-microclimate-farmer','1')` → `deltaCents: 55447`, `pass: true`, `proxy: true`, distinct arm hashes (`runtime-probed`); full farm year still exceeds the audit budget |

## Headline findings

| Id | Severity | Finding |
|---|---|---|
| F-01 | High | The only opening field always hashes to the neutral `benchmark-loam` profile (`microclimateForIdentity('F-001','home_place_40')`), on every seed — no natural per-field differences |
| F-02 | High | Fields created by land auctions (`land-auctions.ts#fieldForParcel`) carry no `microclimate` at all → neutral defaults |
| F-03 | High | `harvestFrostOutcome` uses regional `dailyWeather(...).tMinC`; a field at −3 °C pocket is not gated on a day the regional gate is clear |
| F-04 | High | `set_field_microclimate` is a free, uncosted knob (probe clamped to drydown 10, hail 3, pocket −3) and is the only way to get heterogeneity |
| F-05 | Medium | Default grid cell-weather path ignores the profile unless `microclimateGridCouplingEnabled` is on; `standardCellWeatherFor` is advisory-only (no production caller) |
| F-06 | Medium | Several live reads still call `fieldWeather`/`forecastWeather` without the profile (spray geometry/rainfast, scouting moisture, 7-day precip advice, pest forecast alerts, `get_weather_forecast`, harvest-moisture weather series) |
| F-07 | Medium | The `field-microclimate-farmer` environmental lens is a 1-day `yieldPotentialPerAcre` patch (`cropTransform`), not a microclimate counterfactual — `navDeltaCents: 0` |
| F-08 | Medium | `get_field_status` publishes neither `microclimate` nor local weather; visibility is split across three tools |
| F-09 | Medium | The `FROST_RISK` refusal has no `enablingTool` for non-sugar-beet crops (only the sugar-beet notice carries one) |
| F-10 | Low | `input-schema-fallbacks.ts` records `latitudeDeg` as honoured for `set_field_microclimate`; the handler never reads it |
| F-11 | Low | `get_field_harvest_outlook` reports a corn moisture default for a fallow field; `get_field_microclimate` does not publish the `explicit` flag |
| F-12 | Low | Profile `drydownRatePctPerDay: 0` is treated as "unset" in settlement/outlook (falls back to catalog/default rate) |
| F-13 | Low | `get_climate` returns `regime: null` in year 0, contrary to `lat.md/weather.md`'s "year zero reports a real regime" |

## Evidence classes

- `source-verified` — read in the current tree (`src/`, `lat.md/`).
- `runtime-probed` — executed with Bun 1.5.0 on 2026-12-28 via `createRun({ seed: '1' })` + `createSession`/`invokeTool`, plus direct calls to the weather/harvest/gate helpers and `runLensCounterfactual`.
- `blocked` — the 365-day scripted season did not finish within the audit's time budget (see [verification.md](verification.md)).

## Report contents

- [verification.md](verification.md) — evidence ledger, probe results and anchor table
- [01-orientation.md](01-orientation.md) — stage 1: field profiles, regional weather and climate read
- [02-field-resolution.md](02-field-resolution.md) — stage 2: regional forecast resolving to field weather
- [03-frost-elevation.md](03-frost-elevation.md) — stage 3: frost pockets, elevation and stand risk
- [04-hail-exposure.md](04-hail-exposure.md) — stage 4: hail risk multiplier on the same swath
- [05-drydown.md](05-drydown.md) — stage 5: drydown rate and the moisture trajectory
- [06-differential-harvest.md](06-differential-harvest.md) — stage 6: sequencing fields and settlement
- [07-profit.md](07-profit.md) — stage 7: fixed-seed 365-day consequence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Method

- The original audit read the non-test `lat.md` docs and root `README.md`, then verified every prompt anchor in `src/`.
- All runtime probes used fixed seed `1`, `createRun`/`createSession`/`invokeTool` from `src/farmbench/engine/facade.ts` and `src/farmbench/runner/dispatcher.ts` (no live model provider).
- The 2026-12-30 implementation pass modified `src/`, `tests/unit/microclimate-tails.test.ts`, `tests/unit/engine/enh-slice-25.test.ts`, `tests/unit/tool-schema-parity.test.ts` and `lat.md/weather.md`; see [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30) and [verification.md](verification.md).

