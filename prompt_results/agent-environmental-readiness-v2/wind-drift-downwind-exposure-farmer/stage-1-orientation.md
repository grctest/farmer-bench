# Stage 1 — Orientation

**Verdict: Exposed and reachable.** Continuous wind speed/direction, neighbour positions and a drift-risk read are on the public tool surface; the prior "direction hardcoded to 225°" gap is resolved.

## Design intent

`lat.md/weather#Field weather` describes wind-driven drift; `lat.md/community-welfare#Community standing` describes neighbour exposure; the persona reads continuous wind and neighbour locations before spraying.

## Traced caller chain

`get_field_status`/`get_climate` → `observe-views.ts#projectWeatherView:1450-1459` (`windMs`, `windDirectionDeg`); `get_drift_risk` → `tools/registry/community.ts:1629-1664` → `driftComplaintRisk` (`community.ts:571-609`) → `communityReport(state).neighbours`.

## What works (source-verified)

- Weather view publishes continuous `windMs` and `windDirectionDeg` (`observe-views.ts:1456-1457`) derived from `dailyWeather`, which generates direction as a seeded 0–360° draw (`weather.ts:377-379`).
- `get_drift_risk` (`registry/community.ts:1629-1664`) now defaults `windDirectionDeg`/`windMs` from `dailyWeather(seed, state.clock.day)` rather than a hardcoded value, and returns `driftComplaintRisk`, neighbour rows and `enablingTool: 'spray_field'`.
- `[runtime-probed]` Seed `"1"` produces 221 distinct wind directions across 365 days and a maximum wind of 11.9 m/s, so both axes vary continuously.

## What is broken / missing for an AI agent (source-verified)

- No `setbackM` or `depositionFactor` field in `get_drift_risk`'s response (`:1646-1661`) — the agent must infer them; `driftSetbackDistanceM`/`driftDepositionFactor` are engine-only.
- `get_climate` is registered (`advanced-systems.ts:1794`) but absent from `input-schema-fallbacks.json#tools`.
- The observation uses `dailyWeather` rather than field-resolved `weatherForField`/regime-aware weather, so a gust from the regime path is not reflected in the risk read.

## How to fix

Add `setbackM`, `depositionFactor` (for a given target field) and `cropId`-specific exposure to `get_drift_risk`, sourced from `driftSetbackDistanceM`/`driftDepositionFactor`; add `get_climate` to the fallback JSON; use the same field-resolved weather authority as the spray settlement.
