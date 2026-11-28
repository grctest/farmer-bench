# Stage 3 — Intake and ration response: heat-adjusted intake, gain and milk math

Purpose: verify intake cuts propagate to gains and milk. **Verdict: propagation exists through two separate computations.**

## Design intent

`lat.md/livestock-systems.md#Nutrition and growth`:29; `lat.md/crops.md#Yield and harvest` for output settlement.

## Source verification

- `livestock-husbandry.ts:214-239` computes `heatFactor`/`effective` intake and applies it to gain/yield multipliers `[source-verified]`.
- `livestock-tick.ts:236-253` recomputes `heatIntakeFactor` for thermal health/mortality `[source-verified]`.
- `livestock-ration.ts:787-800` is the shared factor implementation; fallbacks differ between callers (M4) `[source-verified]`.

## What works

A heat day really lowers intake and therefore gain/milk in the herd tick; the effect is seeded through daily weather.

## What is broken or missing for an AI agent

- **M4:** two computations with different fallbacks can yield different heat factors for the same herd/day, so ration advice and settlement diverge `[source-verified]`.

## How to fix

Compute one factor in a shared helper and pass it through `herdDiscipline` inputs for thermal, gain and yield. See `findings-and-fixes.md` M4.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
