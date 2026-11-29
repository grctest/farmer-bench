# Stage 1 — Orientation

Purpose: check the agent can see temperature, rain, wind and forage index per hive. **Verdict: working**

## Design intent

`lat.md/weather.md#Daily weather`:7; `lat.md/livestock.md#Apiary`:31.

## Source verification

- `apiary-quality.ts:358` `forageIndex` consumes tMax/tMin/wind/precip `[source-verified]`.
- `observe-views.ts` publishes forage constraints into observation `[source-verified]`.

## What works

Weather and forage state are visible before decisions.

## What is broken or missing for an AI agent

None here; the gaps are dead-code/comment issues (F1,F2,F5).

## How to fix

See F1/F2/F5.

## Evidence

All `[source-verified]`.
