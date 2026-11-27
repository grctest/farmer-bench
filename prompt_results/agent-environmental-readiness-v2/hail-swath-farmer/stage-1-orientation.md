# Stage 1 — Orientation

**Verdict: Exposed and reachable.** Wind direction, field centroids, a hail-damage readout and a tool to set field microclimate/location are all on the public surface.

## Design intent

`lat.md/weather#Field weather` says field locations are deterministic but swath geometry can use a persisted profile; `lat.md/spatial-realism#Field zones` describes field-local truth; the persona needs wind direction and field positions before an event.

## Traced caller chain

`get_field_status` → `tools/registry/observability.ts:435` → `observe.ts#buildObservation` → `observe-views.ts#projectFieldBlocks` (`microclimate`, `locationM` fields) and `projectWeatherView` (`windMs`, `windDirectionDeg` at `:1456-1457`); `set_field_microclimate` → `tools/registry/quotes.ts:926-1016`.

## What works (source-verified)

- Weather view publishes continuous `windDirectionDeg` and `windMs` (`observe-views.ts:1456-1457`); `FieldObservation` publishes `locationM`, `microclimate.hailRiskMultiplier`, `hailDamagePct` (`observe.ts:782-794`; `tools/registry/observability.ts:626`).
- `set_field_microclimate` (`quotes.ts#setFieldMicroclimate:926-1016`) accepts `locationM {xM,yM}` and `hailRiskMultiplier` and persists them on the field; this resolves the prior audit's "no tool can set field locations" gap.
- `[runtime-probed]` `dailyWeather('1', d).windDirectionDeg` is a real seeded 0–360° value, so a swath has a direction to follow.

## What is broken / missing for an AI agent (source-verified)

- No dedicated "hail swath threat" read: the agent sees wind and location but not the predicted band offset, width or which fields lie inside it. `hailSwathIntensity` is engine-only (`weather.ts:1273`).
- `set_field_microclimate` posts no cost and has no bound on repeated repositioning within a day, so diversification is free and unconstrained (`:1007-1015`).
- `get_climate` is registered but absent from `input-schema-fallbacks.json#tools`.

## How to fix

Add a `get_hail_outlook` read that publishes, per field, the seeded swath band, `hailSwathIntensity` and expected `hailDamagePct` for a proposed field location, with `enablingTool: 'set_field_microclimate'`. Add a bounded cost/cooldown to repositioning; add `get_climate` to the fallback JSON.
