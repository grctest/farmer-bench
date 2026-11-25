# Stage 2 — Planting gate

See [README.md](README.md). This stage asks whether the frost-tender planting gate blocks/conditions sowing with a reachable crop list.

## What works

- `water-rights.ts#frostPlantingGate` (`:790+`) sets `requiresOverride` and `failedStandRisk`; it is called at `src/farmbench/tools/registry-work-order-planting.ts:803-809`, returning `FROST_RISK` with `forecastMinC`, `protectedBufferC`, `coveredAcres`, `effectiveForecastMinC`, `failedStandRisk`, and warnings (`:810-822`). The fallback schema exposes `forecastMinC` and `frostOverride`.
- Protection is credited: `frostAdjustedForecastMinC(field, forecastMinC)` uses `frostBufferC(field)` (`planting.ts:798-802`, `protected-cultivation.ts:92`), so a covered field is less gated than open ground. [[lat.md/land-water#Irrigation hazards and frost]]
- `fallbackArgKeysFor` merges the common key set, so tender crop ids are expressible in native tool calls ([[lat.md/tool-domains#Schema fallbacks]]).

## What is broken / missing for an agent

1. **`corn` is missing from `FROST_TENDER_CROPS`** (`src/farmbench/engine/water-rights.ts:762-766`: `pumpkin, dry_bean, potato, corn_early, sugar_beet`), even though `corn` is a full-season crop in the catalog. A full-season corn planting is ungated.
2. **Default "forecast" is realized same-day weather.** When the agent omits `forecastMinC`, `planting.ts:793-797` substitutes `dailyWeather(seed, state.clock.day).tMinC`; there is no wire from the `get_weather_forecast`/`water.winterisation.forecastMinC` the agent can read.
3. `failedStandRisk` is returned in the rejection but not persisted onto an overridden stand, so the consequence of overriding is not auditable.

## How to fix

- Add `corn` to `FROST_TENDER_CROPS` (and re-verify catalog planting windows).
- Derive the default `forecastMinC` from the observation's `water.winterisation.forecastMinC` (or `forecastWeatherWithConfidence`) rather than realized same-day low; accept an explicit `forecastMinC` as override.
- Persist `frostOverride`/`failedStandRisk` in the stand's `effectData` and have the agronomy kill gate read it.
