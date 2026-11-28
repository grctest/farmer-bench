# Findings and fixes — livestock heat load

Severity: **H** = agent can make decisions from false heat data, **M** = partial/inconsistent mitigation, **L** = polish. All 5 current findings are `[source-verified]`; no runtime probe was performed. One previously reported finding is **resolved**.

## H1 — `get_herd_status` is regime-blind while the tick is regime-aware

**Evidence** `[source-verified]`: `tools/registry/foundation.ts:219-225` computes weather with `dailyWeather(context?.seed ?? state.configId, state.clock.day)`; the nightly tick uses `weatherForRunDay({ climate: state.climate, ... })` (`engine/livestock.ts:377-386`), and `buildObservation` also uses `weatherForRunDay` (`observe-views.ts:2413-2421`). No `herdWeatherFor` helper exists. Under a heat regime (+2.5 °C) the tool can report a safe thermal status while the tick applies heat bands.

**Fix:** replace `dailyWeather` in `foundation.ts:221,246` with `weatherForRunDay` using `state.climate`, `state.clock.yearIndex` and the context seed; extract a shared `herdWeatherFor(state, context)` used by `foundation.ts` and `observe-views.ts`.

## M2 — Heat/cold notices can be silently truncated

**Evidence** `[source-verified]`: `livestock-husbandry.ts:577` returns `notices.slice(0, 3)`; heat-intake and thermal notices appended later (`:244-248`, `:449-473`) can be dropped when three earlier husbandry notices exist.

**Fix:** remove the slice or prioritise safety notices (heat/cold, brooder, creep) ahead of routine chores.

## M3 — Shelter intake recovery is dairy/sheep-only

**Evidence** `[source-verified]`: `livestock-husbandry.ts:222-237` applies `dairyShelter.heatFactor` only when `speciesId === 'dairy_cow'` and shear relief only for sheep; yet `mitigateThermalLoad` cuts health/mortality for all species (`livestock-ration.ts:861-889`). A beef herd in a barn pays full appetite loss.

**Fix:** generalise the intake-recovery branch to any `shelterThermalRelief(...).applied === true`, with a species-specific recovery share if balance requires it.

## M4 — Two divergent heat-intake computations per tick

**Evidence** `[source-verified]`: `livestock-tick.ts:236-253` recomputes `heatIntakeFactor` as a health/mortality multiplier; `livestock-husbandry.ts:214-239` computes it again as a gain/yield multiplier, with different fallbacks.

**Fix:** compute one `heatFactor` in `thermalReserveForHerd` (or a shared helper) and pass it to `herdDiscipline` via its input for thermal multiplier, gain and yield.

## L6 — Heat thresholds are unsynchronised constants

**Evidence** `[source-verified]`: 32 °C intake onset (`livestock-ration.ts:787,876,920`), 35 °C health band (`:917`), 27 °C fertility threshold (`:769`) and THI danger in `livestock-depth.ts` are independent literals.

**Fix:** publish a single `HEAT_BANDS` table in `livestock-ration.ts` and derive THI helpers from it.

## Previously reported, now resolved

- **M5 (was: tool-driven breeding uses raw weather) — RESOLVED** `[source-verified]`: `tools/livestock/registry-livestock-husbandry.ts:426-442` now computes `tMaxC` via `weatherForRunDay({ seed, climate: state.climate, yearIndex, day })`, matching `advanced-reproduction.ts:227-236`. The stale claim that it used `dailyWeather` no longer reproduces; AI and natural-service breeding now share the regime-aware value.

## Verified correct (not findings)

- The prompt's suspected dead path is **live**: `advanceReproductionNight` passes `tMaxC: aiWx.tMaxC` from regime-aware weather into `conceptionProbability` (`advanced-reproduction.ts:227-237`), wired at `labor-system.ts:690`.
- All other prompt-cited symbols exist at the stated files/names (`heatIntakeFactor`, `thermalBandsForDay`, `shelterThermalRelief`, `mitigateThermalLoad`, `heatFertilityFactor`, `conceptionProbability`).
- No live model provider was invoked; no runtime probe was claimed.
