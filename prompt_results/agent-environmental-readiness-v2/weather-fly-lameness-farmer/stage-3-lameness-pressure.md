# Stage 3 — Lameness pressure

Purpose: check wet months, footbath upkeep and hygiene interact. **Verdict: partial**

## Design intent

`lat.md/community-welfare.md#Housing and pasture`:59; `lat.md/environmental-systems.md#Worker safety`:31.

## Source verification

- `livestock-husbandry.ts:822-836` wet-month footbath penalty `[source-verified]`.
- `predation.ts:554-589` hygiene writes bedding/pest state `[source-verified]`.

## What works

A slipped footbath rotation costs health in wet weather.

## What is broken or missing for an AI agent

Bedding hygiene does not reduce lameness, only disease.

## How to fix

See F3.

## Evidence

All `[source-verified]`.
