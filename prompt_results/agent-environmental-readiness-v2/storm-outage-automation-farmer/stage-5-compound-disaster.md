# Stage 5 — Compound disaster (storm-outage farmer)

Verdict: **Fixed at the grid step; probability disclosure gap remains** (`F-03`).

## What works

- **[S]** `weather.ts:1676` re-exports `COMPOUND_DISASTER_CAMPAIGNS` from `weather-compound-disasters.ts:37`, where campaigns schedule multi-hazard steps (`lat.md/weather.md#Climate regimes`).
- **[S]** `events.ts#CAMPAIGN_STEP_EVENT_IDS:475-480` maps the `power_outage` step to event id `power_outage`; `:752-758` opens a `power_outage` incident; **`GRID_OUTAGE_EVENT_IDS:255-259` includes `power_outage`, and the loop at `:785-794` calls `reportGridOutage` for it** — the previously reported "incident but no grid cut" dead end no longer reproduces.
- **[S]** `emergency-response.ts#INCIDENT_PLAYBOOKS:29+` provides a `power_outage` playbook with real response actions.

## What is broken / missing for an AI agent

- **[S]/[C]** `F-03`: the background 25% engine roll and the 20% catalogue probability stack with campaign outages but are not disclosed as separate hazards.

## Fix

Publish the combined/separate outage probabilities in `get_power_status` and in the incident view.

## Evidence

[S] `src/farmbench/engine/events.ts:255-259,475-480,752-758,785-794`, `src/farmbench/engine/weather-compound-disasters.ts:37`, `src/farmbench/engine/emergency-response.ts:29+`. [C] `src/farmbench/catalog/data/events/events.json:302-305`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Fixed; probability disclosure gap (`F-03`)** against current source: stage 'Compound disaster'. Governing symbols re-verified in `src/`: `GENERATOR_REGISTRATION_FUEL_L`, `GENERATOR_REGISTRATION_KW`, `sellAutomationAsset`. Leading caveat: [High] the profit lens is a 1-day power proxy and repeated `report_grid_outage` can silently extend an outage.
