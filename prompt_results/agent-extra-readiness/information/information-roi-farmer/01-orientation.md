# Stage 1 — Orientation

Question: does the agent's status view surface purchasable info tools, their costs and their enabling actions before any spend?

## What works

- `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` publishes pricing for sensors (`SENSOR_CATALOG` cost + owner hours, `enablingTool: 'buy_sensor'`), subscriptions (`SUBSCRIPTION_CATALOG`, `enablingTool: 'subscribe'`), scouting (per-field cost/hours, `enablingTool: 'scout_field_visit'`), trials (`run_strip_trial`) and forecasts (`submit_forecast`) (source-verified, lines ~190–210).
- `src/farmbench/engine/observe.ts#buildObservation` publishes available subscriptions with costs and enabling tools, and the info view lists advice-source terms.
- `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot` lists owned/active records.

## What is broken or missing

- Sensor catalogue prices are not in the main observation (only the status tool); minor discovery gap.

## Evidence

- Source-verified: `info-value.ts`; `observe.ts` info view.
