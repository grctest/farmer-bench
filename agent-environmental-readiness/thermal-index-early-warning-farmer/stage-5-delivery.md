# Stage 5 — Delivery

Even if the helpers were wired, the agent would still not see them: no index or danger flag is projected into observation, no alert source publishes one, no advisory tool returns one, and the fallback schema inventory has no such output key. Delivery is the hard break in the loop.

## What works

- The generic read surface is healthy: `get_observation` (`src/farmbench/tools/registry/observe.ts:251`) returns the `Observation` object from `buildObservation` (`src/farmbench/engine/observe.ts:667`), and `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:71`) exposes per-herd care ages, neglect flag, and reasons from `careStatus` ([[lat.md/livestock#Herds]]).
- `get_weather_forecast` (`observe.ts:412-493`) does deliver the **raw** ingredients for both indices — seven days of `tMinC`, `tMaxC`, `windMs`, `relativeHumidityPct`, with confidence bands — so a sufficiently diligent agent could compute its own index. [[lat.md/weather#Forecasts]]
- `input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME:11`, `ALL_TOOL_ARG_KEYS:105`, `fallbackArgKeysFor`, `toolArgSchema:253`) plus its minified JSON give native tool callers broad, closed **input** keys including `temperatureC`, `humidityPct`, `windMs`, `weatherRecord`, `stress`, and `shelterKind`. [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **`buildObservation` has no thermal field.** `FieldObservation` (`observe.ts:172-188`) exposes `soilTemperatureC` (soil, crop), and `HerdObservation` (`:192-209`) exposes head/health/reserves/weight/reproduction — no `thi`, `windChill`, `heatDanger`, `coldDanger`, or exposure. Nothing in the builder (`:667` onward) computes an index.
- **No alert source.** The alert union (`observe.ts:936-966`) lists ~35 domain alert functions but none thermal; the only weather-adjacent text is a work-order `paused_weather` status (`:896,915-916`).
- **No advisory/output tool.** A scan of `input-schema-fallbacks.json` finds no `heatStressIndex`, `coldStressIndex`, `stressIsDangerous`, `thi`, or `danger` key. The fallback tables describe arguments *into* tools, not returned data; there is simply no tool whose payload is a thermal index or danger flag. Native tool callers therefore get no index data — they can only *send* weather-looking arguments.
- **Raw forecast ≠ delivered warning.** Publishing tMax/RH/wind without the threshold or the canonical index forces the agent to guess both the formula and the cutoff, which is the opposite of an early-warning surface.
- The helpers are not in the public API barrels (`src/farmbench/public/engine-livestock.ts`, `src/farmbench/public/engine-production.ts`), so even a direct programmatic consumer outside `engine/livestock.ts` cannot reach them through the curated surface.

## How to fix

- Add a `thermal` section to `Observation` and populate it in `buildObservation` (`observe.ts:667`) from `dailyWeather` (`weather.ts:103`) with per-herd index, danger flag, threshold, and `shelterKind`.
- Add `thermalAlerts()` to the alert union (`observe.ts:936-966`) with a deduplicated id and `enablingTool`.
- Add a read-only tool (or extend `get_herd_status` in `foundation.ts:71`) that returns the canonical index/flag/threshold, and add a corresponding **output** shape to the fallback/schema docs — input-key fallbacks alone cannot deliver data.
- Re-export the three helpers through `src/farmbench/public/engine-livestock.ts` if they are meant to be part of the public surface.

## Evidence

Source-verified: `engine/observe.ts:172-188,192-209,667,896,915-916,936-966`; `tools/registry/observe.ts:251,412-493`; `tools/registry/foundation.ts:71`; `input-schema-fallbacks.ts:11,105,239,253` + `input-schema-fallbacks.json` key scan; public barrels. Runtime probe unavailable (environment EIO), see folder README.

[[lat.md/tools#Observations]] [[lat.md/tool-catalog#Observation and memory]] [[lat.md/tool-domains#Schema fallbacks]]
