# Findings and fixes — thermal-index early-warning farmer (re-run)

Severity-ranked, current source at commit `b22a8a34`. Claims are `source-verified` by direct read; the committed counterfactual is additionally `committed-artifact`. **No runtime probe re-executed**; no live model provider invoked.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | **MEDIUM** | THI/wind-chill danger booleans carry no enabling tool | `source-verified` | `observe-views.ts:2158-2169`; `foundation.ts:440-453` |
| F2 | LOW | Duplicated thermal projections | `source-verified` | `observe-views.ts:2150-2169` vs `foundation.ts:430-454` |
| F3 | LOW | Two heat-danger definitions in one payload | `source-verified` | `livestock-depth.ts:255,280-303` |
| F4 | LOW | No dedicated thermal advisory tool | `source-verified` | `input-schema-fallbacks.ts`; `registry/observability.ts` |

### F1 — MEDIUM — warnings have no enabling tool (on the index rows)

`observe-views.ts:2158-2169` and `foundation.ts:440-453` emit bare `heatDanger`/`coldDanger` booleans. Separate hot-day *intake* alerts do attach `manage_livestock action:shelter` (`observe-alerts.ts:1183,1213`), but those are a different threshold (32/35 °C intake) and do not name the tool on the THI/wind-chill danger rows where the mitigation seams live (`livestock-tick.ts:207-249`).
**Fix:** add `enablingTool: 'manage_livestock action:shelter'` / `'manage_water_ops heat_trough'` to the danger rows in both projections.

### F2 — LOW — duplicated thermal projections

`observe.ts:912-916` declares the fields, `observe-views.ts:2150-2169` computes them for `buildObservation`, and `foundation.ts:430-454` recomputes them for `get_herd_status`. Values agree today because both call the same helpers.
**Fix:** export one `thermalObservationFor(weather)` helper from `observe-views.ts` and call it in `foundation.ts`.

### F3 — LOW — two heat-danger definitions

`stressIsDangerous(thi,'heat')` uses fixed `HEAT_DANGER_THI = 80` (`livestock-depth.ts:255,303`) while `heatStressDanger(tMax,rh)` uses the humidity-aligned threshold (`:280-281`); both are published without explanation.
**Fix:** publish them as separate named fields or pick one authority and document it.

### F4 — LOW — no dedicated thermal advisory tool

Delivery is observation-only; no tool returns an index payload.
**Fix:** document observation-only delivery in `lat.md/information-programs.md` or add a read-only `get_thermal_status` in `registry/observability.ts`.

## Previously reported, now fixed / confirmed

| Prior finding | Current status | Evidence |
|---|---|---|
| F0 — "no live tick or tool caller" hypothesis | **CONFIRMED FALSE again.** Callers at `observe-views.ts:2150-2169` and `livestock-tick.ts:205-206`; re-exports `livestock.ts:710-721`, `public/engine.ts:373,557,856`. | `source-verified` |
| No committed thermal counterfactual | **RESOLVED.** Lens at `lifecycle-drivers-environmental.ts:1001`, present in committed reference. | `committed-artifact` + `source-verified` |

## Working mechanics (no fix needed)

Seeded weather (`weather.ts#dailyWeather/#weatherForRunDay`); NWS-style THI and wind chill (`livestock-depth.ts:267,289`); live danger flags in observation and tick (`observe-views.ts:2150`, `livestock-tick.ts:205`); shelter/ventilation/water mutations that change next-tick loss (`livestock-tick.ts:207-249`); exports from `livestock.ts:710-721` and public barrels; schema keys merged by `input-schema-fallbacks.ts#fallbackArgKeysFor:881-896`.
