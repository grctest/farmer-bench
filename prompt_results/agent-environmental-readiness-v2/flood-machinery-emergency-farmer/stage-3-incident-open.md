# Stage 3 — Incident open

Question: does a flood open a real incident automatically?

## Design intent

`lat.md/compliance-trade.md` requires incident reporting with playbooks and enabling tools.

## What works (source-verified)

- `events.ts` auto-opens a `flood` incident on a triggered flood via `openIncident` (`emergency-response.ts:265-315`) with dedupe and an enabling tool; `respond_to_incident` is registered.
- `INCIDENT_PLAYBOOKS.flood` publishes actions, costs, deadline and `lossPerDayCents: 22_000` (`:42`).

## What is broken / missing for an AI agent

- The playbook's mitigation actions are blanket (F-05), so "open incident" gives no asset-selection surface to the agent.

## How to fix

Add asset-id arguments to the flood playbook actions and surface remaining actions per asset.
