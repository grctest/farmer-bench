# Stage 4 — Damage

**Verdict: Functional, brittle threshold.**

## Design intent

`lat.md/crops.md#Yield and harvest` expects swath intensity to become real stand damage.

## Traced caller chain

`hailFieldIntensity >= HAIL_KILL_THRESHOLD=0.6` → binary kill (`agronomy.ts:1369-1376`) → `hailDamageFactor` (`yield.ts:416`).

## What works (evidence)

- [source-verified] Stage-weighted hail damage reduces realized yield (`yield.ts:416-435`).

## What is broken or missing for an AI agent (evidence)

- [source-verified] `HAIL_KILL_THRESHOLD=0.6` is a binary cliff; harvest report omits the hail factor (`crop-completion.ts:2250-2256`).

## How to fix

- Publish the threshold and a graded survival factor; add `hailDamagePct`/`hailQualityFactor` to the report.
