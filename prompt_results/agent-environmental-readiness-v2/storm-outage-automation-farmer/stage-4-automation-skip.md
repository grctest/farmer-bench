# Stage 4 — Automation skip

Question: do standing rules genuinely skip when the grid is down?

## Design intent

`lat.md/weather.md#Climate regimes` says `runNightAutomations` executes standing Night rules; `lat.md/land-water.md#Farm utilities` says outages stop automation until supply returns.

## What works (source-verified)

- `src/farmbench/engine/automation.ts#runNightAutomations` (`:374-640`) first runs non-rule night passes (infrastructure, drainage, waste, maintenance, labour, `:382-389`) and then iterates enabled rules (`:393`).
- Irrigation-timer rules check `powerAvailable(next)` before proposing a work order and record `applied:false, reason:'power_unavailable'` plus an `IRRIGATION_POWER_UNAVAILABLE` notice (`:445-462`).
- Asset-bound rules check `!powerAvailable(next) || !automationLoadWithinBackup(next)` (`:545-560`) and emit `POWER_UNAVAILABLE` with an explicit enabling hint; unbound capital assets are checked again at `:599-614`.
- All rules are evaluated before `advancePowerNight(next)` (`:638`), so every reported down night is visible to consumers and fuel is charged for the night actually carried.
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` calls `runNightAutomations` only on `phase === 'night'` (`:1844-1860`) and `src/farmbench/engine/systems.ts:174` includes the scheduler in the standard system set, so the skip path is live in normal play.

## What is broken / missing for an AI agent

- `runNightAutomations` returns `executions` with reasons, but the tool surface publishes them only as notices; there is no `get_automation_status` read that lists the last night's `ruleId`/`reason` rows, so an agent must infer skips from notices.
- `automationLoadWithinBackup` gates asset rules but not irrigation-timer rules; a timer can propose an irrigation work order on a generator that cannot carry the full installed load, and the order is refused later by the scheduler rather than at rule time (`:445` vs `:545`).

## How to fix

- Publish last-night `executions` through `get_power_status` or a dedicated automation status tool.
- Apply the same `automationLoadWithinBackup` check to the irrigation-timer branch.
