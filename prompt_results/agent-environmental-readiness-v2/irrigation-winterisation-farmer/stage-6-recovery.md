# Stage 6 — Recovery

Question: does the system work again after repair, or stay broken for the season?

## Design intent

`lat.md/land-water.md` describes the burst outage window and physical irrigation gating.

## What works (source-verified)

- The burst carries `burstUntilDay` (`field-state.ts:271`); `repair_burst_pipe` clears it and posts or acknowledges the cost (`infrastructure.ts:542-636`). Physical irrigation gates re-evaluate from live field state (`water-rights.ts:816`, `:1094`), so a repaired pivot works again rather than staying broken.

## What is broken / missing for an AI agent

- No recovery mechanic is broken. The residual Low gap is informational: the agent cannot see `daysRemaining` in the repair result, so it cannot plan around the outage window end.

## How to fix

Return `burstUntilDay` and `daysRemaining` from `repair_burst_pipe` so the recovery horizon is observable.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: The burst carries `burstUntilDay` (`field-state.ts:271`); `repair_burst_pipe` clears it and posts or acknowledges the cost (`infrastructure.ts:542-636`). Physical irrigation gates re-evaluate from live field state (`water-rights.ts:816`, `:1094`), so a repaired pivot works again rather than staying broken. Governing symbols re-verified in `src/`: `fieldInfrastructureServiceFactor`, `dailyWeather`, `weatherYearFor`. Leading caveat: [Medium] `servicePivot` still does not winterise and no paired priced lens exists.
