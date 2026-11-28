# Stage 1 — Orientation

Question: does the agent see grid state, fuel and automation rules?

## Design intent

`lat.md/land-water.md` and `lat.md/cli-and-operations.md` describe power status and Night automation controls as agent-visible.

## What works (source-verified)

- `get_power_status` and `get_machinery_status` are registered phase `*` with fallback schemas (`tools/registry/operations.ts:966-1044`, `input-schema-fallbacks.json`).
- Observation publishes `outageDaysRemaining`, `gridUp`, fuel and cause (`observe-views.ts:1598`; `observe.ts:1999`), with an alert pointing to `refuel_generator` (`observe-alerts.ts:1158`).

## What is broken / missing for an AI agent

- Last-night automation executions are not published, so the agent cannot verify that standing rules actually skipped.
- The background 0.25 outage hazard is not disclosed alongside the catalog 0.2 probability.

## How to fix

Expose `lastNightExecutions` in `get_power_status` and publish the combined outage probability.
