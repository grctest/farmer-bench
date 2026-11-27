# Hail-swath farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready.** Directional swath geometry and per-field damage factors are live and correctly multiply rather than floor, and the agent can now set field centroids, but no hail event fires on the example seed, so swath placement cannot change damage or NAV there.

Lens: wind-driven hail swaths — swath geometry and per-field multipliers deciding which fields are struck and how hard. Persona: fixed seed `"1"`, 365-day tool-call season, no live provider. `[source-verified]` = current-tree evidence; `[runtime-probed]` = probes run with Node 26 type-stripping (no `bun`). No source, `lat.md/`, golden or reference artifacts changed.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Wind direction, field locations and a settable microclimate are exposed.
- [stage-2-swath-geometry.md](stage-2-swath-geometry.md) — Seeded directional band depends on wind; no event to activate it on seed 1.
- [stage-3-per-field-intensity.md](stage-3-per-field-intensity.md) — `regional × swath × multiplier`, no uniform floor; out-of-swath gets a 0.3 background.
- [stage-4-damage.md](stage-4-damage.md) — Stage-weighted hail damage and a young-stand kill gate mutate stands.
- [stage-5-response.md](stage-5-response.md) — Scout/replant/insurance tools exist; damage is observable.
- [stage-6-settlement.md](stage-6-settlement.md) — Field-specific quality reaches bushels and lot value.
- [stage-7-profit.md](stage-7-profit.md) — No hail event and no genuine swath counterfactual.

## Key design docs

`lat.md/weather#Field weather`, `lat.md/spatial-realism#Field zones`, `lat.md/crops#Yield and harvest`, `lat.md/tool-catalog#Observation and memory`, root `README.md`.

## Key symbols

`weather.ts#hailSwathIntensity`, `#hailDamageForField`, `#fieldLocationFromId`; `spatial/weather-field.ts#hailSwathForDay`; `agronomy.ts#createAgronomySystem`, `#HAIL_KILL_THRESHOLD`, `#HAIL_BACKGROUND_INTENSITY_SHARE`; `yield.ts#hailDamageFactor`; `crop-zones.ts#HAIL_EVENT_INTENSITY`, `#activeEventSeverity`; `tools/registry/quotes.ts#set_field_microclimate`.

## What works (source-verified)

`hailSwathIntensity` returns 0 outside a seeded 600 m band oriented by wind (`weather.ts:1273-1315`); `hailDamageForField` multiplies regional intensity × swath × per-field multiplier (`weather.ts:1318-1327`) — the old `Math.max(..., regional)` floor is gone; `set_field_microclimate` lets the agent set `locationM` and `hailRiskMultiplier` (`tools/registry/quotes.ts:926-1016`); hail quality and kill mutate stands (`agronomy.ts:1217-1240,1369-1376`).

## What is broken (source-verified / probed)

`[runtime-probed]` No `hail` event fires on seed `"1"` (0 of 1460 catalog rolls), so `hailActive` is false and all swath math evaluates to 0 in the example year. Out-of-swath fields still receive `0.3 × regional` background damage during an active event, muting field differentiation. The lens counterfactual injects 160 vs 50 bu/ac. See [findings-and-fixes.md](findings-and-fixes.md).
