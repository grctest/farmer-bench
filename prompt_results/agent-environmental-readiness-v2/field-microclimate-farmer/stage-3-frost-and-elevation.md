# Stage 3 — Frost and elevation (field-microclimate farmer)

**Stage question:** do frost-pocket offsets and relative elevation change a field's night temperature and stand risk?

Verdict: **Physics present, never exercised.** `fieldWeather` reads both attributes, and `frostKillMinC` reaches stand risk, but every field's offsets are zero.

## What works

- `fieldWeather` applies `relativeElevationM` as `elevationTemp = clamp(elevation*0.01, ±1.5)` to tMin/tMax and adjusts `precipFactor` (`:644-657`); `frostPocketOffsetC` is added to tMin (`:652-656`). Both are validated finite (`:645-655`).
- `settleFieldWeatherAndSoil` computes `frostKillMinC = frost ? min(localWeather.tMinC, -2) : localWeather.tMinC` and `fieldAirTemp` (`agronomy-field-weather.ts:68-73`), feeding soil temperature and frost-sensitive stand outcomes. `src/farmbench/engine/timing-curves.ts#frostKillFactor` is a live stand-loss curve (`lat.md/crops#Planting timing and weather losses`).
- `frostHarvestGate` is a helper (`weather.ts#frostHarvestGate:1082-1129`) whose comment explicitly notes it is not yet wired into harvest creation; it is out of scope for the persona's stand-risk question.

## What is broken / missing

1. **Zero offsets in every field (Critical).** With no `microclimate` profile, `fieldWeatherProfileForField:676-679` supplies 0 elevation and 0 pocket, so `elevationTemp = 0` and `tMinC += 0`. Two fields can only differ by the ±1 °C id-noise at `fieldWeather:628-629`, not by their documented frost/elevation attributes.
2. **Frost event clamps to −2 for all fields (Medium-High).** `frostKillMinC` floors at −2 whenever the global `frost` event is active (`agronomy-field-weather.ts:68-70`), regardless of pocket depth; a −3 °C pocket and a +1 °C ridge both read −2. This flattens stand risk even if profiles were populated.
3. **No profile-gated alert (Medium).** `observe-alerts.ts` emits frost risk from regional/stand state but has no frost-pocket-specific risk or `enablingTool: 'get_field_microclimate'` (compare hail alerts at `:833-843`).

## How to fix

- Populate `relativeElevationM`/`frostPocketOffsetC` per field (Stage 1) and remove/soften the −2 clamp so `frostKillMinC` reflects pocket depth (e.g. `min(local.tMinC, -2 + pocketDelta)`).
- Emit a per-field frost-risk alert with `enablingTool: 'get_field_microclimate'`.
- Add a two-field counterfactual asserting different `frostKillMinC`/stand survival for pocket −3 vs ridge +1.

Cross-refs: [[lat.md/weather#Field weather]], [[lat.md/crops#Planting timing and weather losses]], [[lat.md/spatial-realism#Field zones]].
