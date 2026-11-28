# Stage 7 — Profit: does a fixed-seed year reward heat mitigation?

Purpose: decide whether cooling changes gains, milk and calves in a replayable season. **Verdict: yes on the settlement side; the agent's view can be wrong.**

## Design intent

`lat.md/livestock-systems.md#Nutrition and growth`:29; `lat.md/cli-and-operations.md#Replay and reporting`:25.

## Source verification

- `livestock-tick.ts:236-253` applies the heat factor to health/mortality; `livestock-husbandry.ts:214-239` to gain/yield; `mitigateThermalLoad` reduces losses (`livestock-ration.ts:861-889`) `[source-verified]`.
- `advanced-reproduction.ts:227-237` passes heat into conception `[source-verified]`.
- Read-side gaps H1/M2/M3 can mislead the agent's mitigation timing `[source-verified]`.

## What works

Unmitigated heat genuinely costs gains, milk and calves, and shelter/cooling recovers part of that — cooling is not cosmetic on the settlement path.

## What is broken or missing for an AI agent

- **H1/M2/M3:** the agent may read neutral heat status, miss the warning, or fail to recover appetite for non-dairy species, reducing the realized benefit `[source-verified]`.

## How to fix

Fix the read surfaces and generalise shelter relief. See `findings-and-fixes.md` H1, M2, M3.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence; no profit magnitude was measured by execution.
