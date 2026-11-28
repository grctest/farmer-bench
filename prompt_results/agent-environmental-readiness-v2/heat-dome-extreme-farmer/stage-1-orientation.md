# Stage 1 — Orientation

**Verdict: Exposed/reachable; partial read.**

## Design intent

`lat.md/events-markets#Markets and risks#Events` expects the regime, trigger bands and return interval legible.

## Traced caller chain

`get_field_status`/`get_climate`/event reads → `observe-views.ts` weather-view `heatDome` block.

## What works (evidence)

- [source-verified] Weather view publishes `heatDome.armed/hotDayStreak/triggerTempC/requiredHotDays`.

## What is broken or missing for an AI agent (evidence)

- [source-verified] No return interval or magnitude bands in observation; weather view uses `dailyWeather`, not `weatherForRunDay`; `get_climate` absent from fallback JSON.

## How to fix

- Add interval/magnitude fields, regime-aware weather fallback, and `get_climate` to fallback JSON.
