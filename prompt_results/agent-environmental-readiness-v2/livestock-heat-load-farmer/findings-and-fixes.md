# Findings and fixes — livestock heat load

Severity: **H** = high, **M** = medium, **L** = low. All findings **source-verified**; **no runtime probe** (`bun` unavailable).

## H1 — `get_herd_status` is regime-blind while the tick is regime-aware

**Evidence:** `src/farmbench/tools/registry/foundation.ts:219-225` computes weather with `dailyWeather(context?.seed ?? state.configId, day)`; the nightly tick uses `weatherForRunDay({ climate: state.climate, ... })` (`src/farmbench/engine/livestock.ts:379-386`) and `herdDiscipline` also uses `weatherForRunDay` (`livestock-husbandry.ts:186-191`). Under a heat regime (+4 °C) an agent can read a safe thermal status while the tick applies heat bands.
**Fix:** replace `dailyWeather` with `weatherForRunDay` in `foundation.ts:219-225`, passing `state.climate`, `state.clock.yearIndex` and the context seed; share one `herdWeatherFor(state, context)` helper with `observe-views.ts`.

## M2 — Heat notice can be silently truncated

**Evidence:** `herdDiscipline` builds `notices` from heat, ration, parasite and microclimate sources then returns `notices.slice(0, 3)` (`livestock-husbandry.ts:577`). A heat-intake notice appended at `:244-248` can be dropped when three earlier notices exist.
**Fix:** remove the slice or prioritise heat/cold safety notices ahead of husbandry chores; publish a dedicated `HEAT_STRESS_DANGER` notice from `thermalReserveForHerd` (`livestock-tick.ts:255-280`).

## M3 — Shelter intake recovery is dairy-only

**Evidence:** `herdDiscipline` applies `dairyShelter.heatFactor` to recover intake only when `speciesId === 'dairy_cow'` (`livestock-husbandry.ts:225-237`); `mitigateThermalLoad` still cuts health/mortality for all species (`livestock-ration.ts:861-889`), so a beef herd in a barn pays full appetite loss.
**Fix:** generalise the intake-recovery branch to any `shelterThermalRelief(...).applied === true`, with a species-specific recovery share if balance requires it.

## M4 — Two divergent heat-intake computations per tick

**Evidence:** `livestock-tick.ts:236-253` recomputes `heatIntakeFactor` as a health/mortality multiplier; `livestock-husbandry.ts:214-239` computes it as a gain/yield multiplier. Both read the same herd seams but are separate call sites with different fallbacks.
**Fix:** compute one `heatFactor` in `thermalReserveForHerd` and pass it to `herdDiscipline` via its input object; use it for thermal multiplier, gain and yield.

## M5 — Tool-driven breeding uses raw weather

**Evidence:** `registry-livestock-husbandry.ts:433` derives `tMaxC` from `dailyWeather`, while `advanced-reproduction.ts:227-232` uses `weatherForRunDay`. Same seed, different probability in a heat regime.
**Fix:** pass regime-aware `weatherForRunDay` into both AI and natural-service handlers, keyed by `state.climate` and `state.clock.yearIndex`.

## L6 — Heat thresholds are unsynchronised constants

**Evidence:** 32 °C intake (`livestock-ration.ts:812`), 32/35 °C health bands (`:917-922`), 27 °C fertility (`:769`), and THI heat danger (`livestock-depth.ts:280-282`) are independent literals.
**Fix:** publish a single `HEAT_BANDS` table in `livestock-ration.ts` and have THI helpers derive their threshold from it.

## Non-findings (verified correct — important correction to the prompt)

- The suspected dead path is **live**: `advanceReproductionNight` passes `tMaxC: aiWx.tMaxC` from regime-aware weather into `conceptionProbability` (`advanced-reproduction.ts:227-237`), wired at `labor-system.ts:690`. Tool AI/natural service also pass it (`registry-livestock-husbandry.ts:441,529`).
- All other prompt-cited symbols exist at the stated files/names.
- No runtime probe was claimed or performed.
