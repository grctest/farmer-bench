# Stage 2 — Seasonal risk

Purpose: verify `predationRisk`/`PREDATOR_PROFILES` drive seasonal risk. **Verdict: mostly works**

## Design intent

`lat.md/livestock-systems.md#Predation and barn hygiene`:105.

## Source verification

- `predation.ts:32` `PREDATOR_PROFILES`; `:364-422` `predationRisk` `[source-verified]`.
- `predation.ts:440` `predationRiskView` `[source-verified]`.

## What works

Risk is seeded by calendar day and phase.

## What is broken or missing for an AI agent

Event-count band in `foundation.ts` diverges.

## How to fix

See F2.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works-with-caveat** against current source: Seeded bands are live, but two read tools disagree on the band (F2). Governing symbols re-verified in `src/`: `MOVEMENT_RECORD_CAP`, `DISPOSAL_COMPOUND_DEADLINE_DAYS`. Leading caveat: [Medium] two divergent risk projections remain and realized loss is not attributed in observation.
