# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward cold readiness and punish ignored freeze risk?

## Design intent

The lens asks for committed seasonal evidence that cold-start decisions change condition, downtime and NAV.

## What works (source-verified)

- Cold risk, breakdowns, wear and exposure are real state mutations, so the mechanics can be consequential.

## What is broken / missing for an AI agent

- **F-01 (High):** `machineLens` (`lifecycle-drivers-environmental.ts:457-471`, id `:940-946`) is a 1-day `SOUND`/`WORN` condition/resale proxy; no freezing day, cold-start roll or wear is exercised. `scenario-library.ts#runLensCounterfactual` defaults `days = 1` (`:791`).
- Consequence: no committed artifact compares a cold-ready fleet against an ignored-freeze fleet.

## How to fix

Add a 365-day `cold_start` driver that switches fuel grade / lays up in one arm and compares condition, downtime, repair cash and NAV.

## Previously-reported-now-fixed

None: the 1-day proxy finding still reproduces.
