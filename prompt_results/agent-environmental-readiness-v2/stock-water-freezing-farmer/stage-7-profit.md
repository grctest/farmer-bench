# Stage 7 — Profit: does a fixed-seed year reward heater and reserve planning?

Purpose: decide whether stock-water resilience changes outcomes. **Verdict: consequential in settlement, but rotation defaults and alert gaps can cause needless losses.**

## Design intent

`lat.md/land-water.md#Water operations`:87; `lat.md/cli-and-operations.md#Replay and reporting`:25.

## Source verification

- `waterFreezeFraction`, reserve discounting and effective heating are applied deterministically in the tick (`livestock-tick.ts:886`, `livestock-reserves.ts:100-105,344-345`) `[source-verified]`.
- H1 (rotation default), M4 (regime-blind check), H2 (no forecast alert), M3 (heater seam drift) all reproduce `[source-verified]`.

## What works

A herd with heaters and reserve planning survives hard freezes better than one without; the effect is seeded and replayable.

## What is broken or missing for an AI agent

- **H1/H2/M4:** the agent can rotate onto frozen water and receive no timely warning, eroding the benefit of correct planning `[source-verified]`.

## How to fix

Apply the six fixes in `findings-and-fixes.md`.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence; no profit magnitude was measured by execution.
