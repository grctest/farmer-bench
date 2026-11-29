# Stage 5 — Delivery

Purpose: check indices reach the agent before losses. **Verdict: partial**

## Design intent

`lat.md/information-programs.md#Sensors and subscriptions`:17; `lat.md/tool-catalog.md#Observation and memory`:9.

## Source verification

- `observe-views.ts:1881-1900` is the delivery path `[source-verified]`.
- `livestock-tick.ts:205-206` consumes the same helper `[source-verified]`.

## What works

Delivery precedes the loss because the tick and observation share helpers.

## What is broken or missing for an AI agent

No read tool and no enabling tool on the rows.

## How to fix

See F1 and F4.

## Evidence

All `[source-verified]`.
