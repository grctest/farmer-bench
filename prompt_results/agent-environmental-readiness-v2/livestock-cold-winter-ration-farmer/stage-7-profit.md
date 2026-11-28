# Stage 7 — Profit: does a fixed-seed year reward winter preparation?

Purpose: decide whether winter rationing and shelter are consequential. **Verdict: consequential in settlement, but two high-severity read defects can cause fatal under-preparation.**

## Design intent

`lat.md/livestock-systems.md#Nutrition and growth`:29; `lat.md/cli-and-operations.md#Replay and reporting`:25.

## Source verification

- Cold uplifts, bedding demand, reserve draw and mortality are applied deterministically in `grazing.ts`/`livestock-tick.ts`/`livestock-reserves.ts` `[source-verified]`.
- H1 (confined water assumption), H2 (regime-blind status), M3 (bedding window), M4 (growing-season freeze) all reproduce `[source-verified]`.

## What works

A prepared herd with rations, bedding, housing and heaters survives a fixed-seed winter better than an unprepared one — winter is not cosmetic.

## What is broken or missing for an AI agent

- **H1/H2/M3/M4:** the agent can be told conditions are safe when the tick disagrees, removing the practical ability to prepare correctly `[source-verified]`.

## How to fix

Apply the four fixes in `findings-and-fixes.md` H1, H2, M3, M4.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence; no profit magnitude was measured by execution.
