# Stage 5 — Compound disaster

Question: do storm campaigns add real outage steps?

## Design intent

`lat.md/weather.md` describes compound-disaster campaigns whose steps include power loss.

## What works (source-verified)

- `weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS` (`:37`) defines `power_outage` steps (`:52,91,125,150`), re-exported by `weather.ts:1651`.
- `events.ts:394` maps campaign steps to event ids via `CAMPAIGN_STEP_EVENT_IDS`.

## What is broken / missing for an AI agent

- **F-01 (High):** `power_outage` is absent from `STORM_OUTAGE_EVENT_IDS` (`events.ts:66-76`; `power-system.ts:284`), so the campaign step opens a `power_outage` incident (`:568-570`) but never calls `reportStormGridOutage` (`:595-597`). `gridUp` stays true — the outage is notice-only.

## How to fix

Add `power_outage` to both outage id sets (or map the step to a `storm` event) and add a regression test asserting `gridUp === false` after a campaign outage step.
