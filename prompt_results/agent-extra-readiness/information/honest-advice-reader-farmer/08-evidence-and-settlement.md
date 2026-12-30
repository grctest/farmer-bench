# 08 — Evidence and settlement (365-day season)

## Scope

Does a fixed-seed 365-day year produce observable evidence that no path reveals hidden truth, or is the guard leaky?

## Method and evidence classes

- Full live 365-day dispatcher loop (`advance_one_day` × 365) was attempted but is not viable in this environment: one literal day took ~25 s (measured: `createRun` 1.2 s, `advance_one_day` 25.0 s; a 40-tick direct `endPhase` loop took ~110 s). A full 1,460-tick year would take > 1.5 hours, so the season scan was run at the **advice-handler** level over all 365 days with the same seed-1 state.
- Dispatcher probes on day 1 confirm the same outputs the season scan measures (`/tmp/probe-advice-seed1.ts`, `/tmp/probe-advice-seed1b.ts`, `/tmp/probe-advice-settlement.ts`).
- All claims are `runtime-probed` (seed 1); no claim rests on docs alone.

## 365-day scan result (`--seed 1`)

Probe: `bun /tmp/probe-advice-season-direct.ts` — for each day 1..365, build the day's `clockAtTick((day-1)*4)` state, resolve the engine's own target-day `tMinC` from `forecastWeatherWithConfidence(seed, targetDay, ...)`, invoke `get_advice` for `extension_bulletin/cold`, and compare.

| Check | Days (of 365) |
|---|---|
| `coldIndex === truth` | **365 / 365** |
| `forecast.point.tMinC === truth` | **365 / 365** |
| `observation.value === truth` | 3 / 365 |
| `|value - truth| <= errorBand` | 365 / 365 |
| missing response | 0 |

Every day the hidden truth is published verbatim in two sibling fields while the noisy `observation.value` is delivered as if it were the only value. The leak is systematic, not a day-1 artifact.

`price` had no truth-bearing field in any successful response (the handler never attaches `point`/`coldIndex` for market topics). The `weather`/`frost` topics share the same `forecast.point` exposure (`weatherAdviceGround` branches at `info-advice.ts:109-165`); `storm` exposes the boolean `storm` directly. `heat` returns no side field (no `forecast`, empty `topicData`) and is the only weather topic whose observation is genuinely the only value.

## Settlement in the year

- The advice alert surface (`adviceAlerts`, `info-state.ts:281`; `observe-alerts.ts:3466-3515`) is expiry/stale-only and never publishes a value.
- `get_observation`'s `info.adviceReads[]` publishes `value` and `errorBand` (plus `minTempC` = the noisy `observation.value`, `observe.ts:5790-5795`) and `outcomeToDate` only from resolved forecast records; no truth field.
- `advanceAdviceNight` (`market-advice.ts:394`) materializes the delivered signal from the captured observation; the public read-back returns the noisy value/band and a `truthObservedAt` date.
- The `paid_weather_service` settlement seam is blocked for all 5 weather topics by F2 (seed-1 dispatcher probe: `VALIDATION_ERROR`, "weather advice request is invalid").

## Verdict for this stage

**Leaky guard.** Over a fixed-seed 365-day sweep, the weather advice guard fails on every day for `cold` (and on day 1 for `weather`, `frost`, `storm`), because it publishes the exact truth beside the perturbed observation. Market-topic observations and the settlement/alert surfaces are clean, but the weather path is not.

## Status

- Evidence class: `runtime-probed` (seed 1 handler sweep + day-1 dispatcher probes)
- Outcome: **finding** F1 and F2.

## Fix

- Fix F1 (strip truth-bearing side fields) and F2 (invariant must accept weather topics), then add a fixed-seed regression that asserts no `coldIndex`/`forecast.point`/`storm` equals the advice truth for any message day.
