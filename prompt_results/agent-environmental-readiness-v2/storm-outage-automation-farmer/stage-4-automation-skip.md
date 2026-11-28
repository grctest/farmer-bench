# Stage 4 — Automation skip

Question: do standing rules genuinely skip when the grid is down?

## Design intent

`lat.md/cli-and-operations.md` describes Night automation rules that must stop safely without power.

## What works (source-verified)

- `automation.ts#runNightAutomations` emits `power_unavailable` skip reasons and notices for rules and automation assets (`:445-462,545-560,599-614`) before `advancePowerNight` runs (`scheduler/index.ts` Night wiring).
- Skips are record-based (real state mutation of rule/asset execution), not notice-only.

## What is broken / missing for an AI agent

- The `executions` array returned by `runNightAutomations` (`automation.ts:374-381`) is not published by any tool, so the agent cannot audit which rules skipped on a given night.

## How to fix

Publish `lastNightExecutions` (with skip codes) through `get_power_status` or a dedicated observe view.
