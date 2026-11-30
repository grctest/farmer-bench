# Stage 1 — Orientation

Question: does the agent see the spray ticket, weather stop rules and drift terms?

## Design intent

`lat.md/compliance-trade.md` defines spray tickets and stop rules; `lat.md/tool-catalog.md` defines the observation tool.

## What works (source-verified)

- `tools/registry/observability.ts#get_spray_stop_status` (`:2521-2583`) returns a work-window verdict plus `stopRule` and `breach` (`:2574-2575`, resolved support item). `spray-ticket-terms.ts#weatherForSprayStop` (`:226`) derives the stop rule from field weather.

## What is broken / missing for an AI agent

- The status data omits drift geometry (`driftSetbackM`, `windMs`, `downwindTarget`), so the agent sees that a ticket is risky but not why (finding 4).

## How to fix

Add the drift geometry fields to the spray-stop status result.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: tickets, stop rules and drift terms surface with enabling tools; geometry detail (Low) still hidden.
