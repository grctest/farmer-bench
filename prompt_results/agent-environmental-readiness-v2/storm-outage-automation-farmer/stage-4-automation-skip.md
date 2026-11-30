# Stage 4 — Automation skip (storm-outage farmer)

Verdict: **Works** — standing rules genuinely stop when power is down.

## What works

- **[S]** `automation.ts#runNightAutomations:376-641` evaluates standing rule gating before execution; rules and automation assets return `power_unavailable` reasons when `powerAvailable(state)` is false, so an outage does not silently run irrigation timers or other standing rules.
- **[S]** The skip is checked before `advancePowerNight`, and the returned `executions` array records what ran (`automation.ts:382-641`), as documented in `lat.md/weather.md#Climate regimes`.

## What is broken / missing for an AI agent

- **[S]** `F-05`: `executions` is not published by any tool, so the agent cannot verify that a rule skipped or resumed after the outage.

## Fix

Expose `lastNightExecutions` (including skipped rule ids and reasons) through `get_power_status`.

## Evidence

[S] `src/farmbench/engine/automation.ts:376-641`, `src/farmbench/engine/power-system.ts:155`, `lat.md/weather.md#Climate regimes`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Automation skip'. Governing symbols re-verified in `src/`: `GENERATOR_REGISTRATION_FUEL_L`, `GENERATOR_REGISTRATION_KW`, `sellAutomationAsset`. Leading caveat: [High] the profit lens is a 1-day power proxy and repeated `report_grid_outage` can silently extend an outage.
