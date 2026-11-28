# Stage 6 — Consequence

Question: do blocked or forced work cause actual breakdowns, delays and costs?

## Design intent

`lat.md/machinery-labor.md` links wear to breakdowns and repair cash.

## What works (source-verified)

- Weather wear feeds `applyMachineWear` and `breakdownHazard` (`machinery.ts:266-275`) with real condition/resale writes; paused orders delay completion and consume no charge until resumed.

## What is broken / missing for an AI agent

- Because the scheduler can trust a stale boolean (F-02), a forced-through-mud arm's extra wear/breakdown may be applied on work that should have been paused, blurring the cost signal.
- Applied wear/fuel multipliers are not surfaced (F-04), so the causal chain from mud to cost is not auditable.

## How to fix

Recompute trafficability live at activation and publish applied multipliers and breakdown cause in order completion results.
