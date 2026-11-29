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
