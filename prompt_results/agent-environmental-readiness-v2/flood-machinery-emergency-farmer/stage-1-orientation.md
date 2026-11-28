# Stage 1 — Orientation

Question: does the agent see flood risk, incident status and at-risk assets/cold stores?

## Design intent

`lat.md/environmental-systems.md` and `lat.md/compliance-trade.md` describe environmental assets at risk and incident reporting.

## What works (source-verified)

- Observation publishes incidents, flood-protected counts and structure cause/damage (`observe.ts:2032-2044`).
- `INCIDENT_PLAYBOOKS` and `EVENT_MAGNITUDES` expose trigger calibration.

## What is broken / missing for an AI agent

- **F-02:** `coldStore` is never published, so the agent cannot identify which structures are cold stores at risk.
- No `floodProtectedThroughDay` readout despite the field being stamped.

## How to fix

Publish `coldStore` and `floodProtectedThroughDay` per structure in the infrastructure view.
