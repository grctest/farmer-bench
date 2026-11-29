# Stage 4 — Nectar collection

Purpose: check honey gain is not a flat constant. **Verdict: working**

## Design intent

`lat.md/livestock.md#Apiary`:31.

## Source verification

- `bees.ts:1090+` applies the forage factor to daily honey gain `[source-verified]`.
- `bees.ts:870` resolves weather with `weatherForRunDay` `[source-verified]`.

## What works

Weather-gated gain is real state mutation.

## What is broken or missing for an AI agent

None at the mechanic level.

## How to fix

None required.

## Evidence

All `[source-verified]`.
