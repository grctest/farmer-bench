# Stage 5 — Delivery

Do the indices and danger flags reach the agent before losses land?

## What works

- Every herd observation carries `thi`, `windChillC`, `heatDanger`, `coldDanger` and `thermalThreshold` when today's weather resolves (`src/farmbench/engine/observe-views.ts`; fields declared on `HerdObservation` in `src/farmbench/engine/observe.ts`).
- The livestock read tool mirrors the same computation (`src/farmbench/tools/registry/foundation.ts`).
- The values are derived from the same seeded truth the tick uses, so the warning is not from a second clock.

## What is broken or missing for an AI agent

- **Delivery is observation-only.** There is no alert object, no push notice, and no advisory tool exposing the thermal index; an agent must read the herd payload itself each day. This is the prompt's known remaining caveat and matches the code.
- **No enabling tool or action link.** The flags are values, not actionable warnings (stage 4).
- **No forecast crossing.** The agent sees today's danger, not tomorrow's, even though `forecastWeather` exists; there is no projected danger flag from the forecast, so early warning is same-day at best.
- **No farm-level aggregation** across herds.

## Key references

- `lat.md/information-programs.md`, `lat.md/weather.md#Forecasts`
- `src/farmbench/engine/observe-views.ts` (thermal block)
- `src/farmbench/engine/observe.ts` (`HerdObservation` thermal fields)
