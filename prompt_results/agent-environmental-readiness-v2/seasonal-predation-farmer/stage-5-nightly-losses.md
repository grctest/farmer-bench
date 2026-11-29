# Stage 5 — Nightly losses

Purpose: check predation plus disease mortality settle by calendar day. **Verdict: mostly works**

## Design intent

`lat.md/livestock.md#Herds`:11.

## Source verification

- `predation.ts:595-714` nightly settlement `[source-verified]`.

## What works

Losses are real head movements and debt.

## What is broken or missing for an AI agent

No realized-loss readout in observation.

## How to fix

See F5.

## Evidence

All `[source-verified]`.
