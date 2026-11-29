# Findings and fixes — livestock heat load

Severity: **H** = decisions from false heat data, **M** = partial/inconsistent mitigation, **L** = polish. Labels: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**. All stale findings re-checked; the breeding-weather item is resolved.

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| H1 | High | `get_herd_status` regime-blind while tick/observation are regime-aware | OPEN | 1,3,6,7 |
| M2 | Medium | Heat/cold notices can be silently truncated | OPEN | 4,6 |
| M3 | Medium | Shelter intake recovery is dairy/sheep-only | OPEN | 4,7 |
| M4 | Medium | Two divergent heat-intake computations per tick | OPEN | 3 |
| L6 | Low | Heat thresholds are unsynchronised constants | OPEN | 2,5 |

## H1 — Regime-blind herd status (OPEN)

- **Evidence [source-verified]:** `tools/registry/foundation.ts:219-225` uses `dailyWeather(context?.seed ?? state.configId, state.clock.day)`; tick `livestock.ts:377-386` and observation `observe-views.ts:2144` use `weatherForRunDay({ climate, ... })`. No `herdWeatherFor` helper exists.
- **Fix:** extract `herdWeatherFor(state, context)` and use it in both readers.

## M2 — Truncated notices (OPEN)

- **Evidence [source-verified]:** `livestock-husbandry.ts:577` returns `notices.slice(0,3)`; heat notices appended at `:244-248,449-473` can be dropped.
- **Fix:** prioritise safety notices or remove the slice.

## M3 — Dairy/sheep-only intake recovery (OPEN)

- **Evidence [source-verified]:** `livestock-husbandry.ts:222-237` applies heat recovery only for dairy cows and sheared sheep; `mitigateThermalLoad` (`livestock-ration.ts:861-889`) relieves mortality for all species.
- **Fix:** generalise recovery to any applied shelter relief with a species-specific share.

## M4 — Two heat-intake computations (OPEN)

- **Evidence [source-verified]:** `livestock-tick.ts:236-253` (health/mortality) vs `livestock-husbandry.ts:214-239` (gain/yield), different fallbacks.
- **Fix:** one shared `heatFactor` passed through `herdDiscipline` input.

## L6 — Unsynchronised thresholds (OPEN)

- **Evidence [source-verified]:** 32 °C intake (`livestock-ration.ts:812,876,920`), 35 °C health (`:917`), 27 °C fertility (`:769`), THI danger in `livestock-depth.ts`.
- **Fix:** single `HEAT_BANDS` table.

## Now resolved

- **M5 (stale: tool-driven breeding uses raw weather) — RESOLVED.** `tools/livestock/registry-livestock-husbandry.ts:421-426` now uses `weatherForRunDay` with `climate`/`yearIndex`, matching `advanced-reproduction.ts:227-237`. No longer counted.
- **Prompt's suspected dead path — RESOLVED / never reproducing:** `advanceReproductionNight` passes regime-aware `tMaxC` into `conceptionProbability` (`advanced-reproduction.ts:233-237`, wired at `labor-system.ts:690`).
- Verified-correct set holds: all prompt-cited ration symbols exist at the stated files/names.

## Fix order

1. H1, 2. M3 + M4, 3. M2 + L6.
