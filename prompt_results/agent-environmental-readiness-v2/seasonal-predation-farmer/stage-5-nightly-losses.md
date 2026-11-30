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

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works-with-caveat** against current source: Kills and disease settle nightly; loss attribution is missing (F5). Governing symbols re-verified in `src/`: `MOVEMENT_RECORD_CAP`, `DISPOSAL_COMPOUND_DEADLINE_DAYS`. Leading caveat: [Medium] two divergent risk projections remain and realized loss is not attributed in observation.
