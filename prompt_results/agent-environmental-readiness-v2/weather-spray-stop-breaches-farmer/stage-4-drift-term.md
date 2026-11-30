# Stage 4 — Drift term

Question: does deposition physically cause violations?

## Design intent

`lat.md/compliance-trade.md` defines drift/setback terms; `lat.md/weather.md` defines wind-driven deposition.

## What works (source-verified)

- `applySprayTicketDriftTerm` (`spray-ticket-terms.ts:167`) modifies the ticket by precision; `weather.ts#driftDepositionFactor:1354` is a deterministic physical deposition factor consumed in `crop-operations.ts:685-703` to drive off-target effects and neighbour exposure.

## What is broken / missing for an AI agent

- The agent cannot see the drift inputs. `get_spray_stop_status` returns only `stopRule` and `breach` (`observability.ts:2574-2575`); no `windMs`, setback distance or downwind target is published, so a drift-risky ticket looks identical to a safe one in status.

## How to fix

Publish `driftSetbackM`, `windMs` and `downwindTarget` in the spray-stop status data.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: applySprayTicketDriftTerm (:167) and driftDepositionFactor are live; geometry not published (Low). Open lens-level caveats: Low Drift geometry not exposed to the agent (see findings-and-fixes.md).
