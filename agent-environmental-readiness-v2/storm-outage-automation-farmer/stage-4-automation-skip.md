# Stage 4 — Automation skip

Question: do standing rules genuinely skip when the grid is down?

## Design intent

`lat.md/weather.md#Climate regimes`: `runNightAutomations` executes standing Night rules (irrigation timer proposes a work order below the moisture threshold). `lat.md/simulation.md#Phase clock`: night is non-interactive.

## What works

- `src/farmbench/engine/automation.ts#runNightAutomations` (`:127-373`) checks `powerAvailable(next)` for the irrigation timer (`:194-220`) and for non-irrigation rules/assets (`:289-304`, `:332-347`), records `reason: 'power_unavailable'`, and emits distinct notices (`IRRIGATION_POWER_UNAVAILABLE`, `POWER_UNAVAILABLE`) that name `refuel_generator`/`buy_automation`.
- Continuous assets also skip without power (`:329-347`); wear is charged only when an asset did real work (`executeAutomationAsset:100-123`), so a dark night does not consume condition.
- `advancePowerNight` is invoked at `:369-371` **after** all rule evaluation, fixing the prior off-by-one: the full `outageDaysRemaining` nights are now seen as `gridUp:false`.
- `runNightAutomations` is called by the canonical scheduler (`src/farmbench/engine/scheduler/index.ts:1273`), so it runs every night on the public path; `events` precedes `scheduler` in `systems.ts:139-153`, so a storm-reported outage is visible the same night.

## What is broken / missing

- Only `irrigation_timer` has a direct work-order effect (`:238-267`); every other rule needs a matching serviced capital asset (`:272-287` `no_execution_seam`) and remains advisory until one is bought. An agent with standing rules but no assets sees skips that change nothing but notices.
- The "skip" notices are bounded and deduplicated but not surfaced as a structured `automation.executions` view in `buildObservation`; an agent must read notices to confirm the skip.
- `noticeEnablingTool` in `observe.ts` maps `IRRIGATION_POWER_UNAVAILABLE` to `get_power_status` (`observe-alerts.ts:1431`) but the generic `POWER_UNAVAILABLE` path is notice-only.

## How to fix

- Publish `automation.executions` (ruleId, applied, reason) in `buildObservation`.
- Add enabling tools (`refuel_generator`, `buy_automation`) to `POWER_UNAVAILABLE` notices in `noticeEnablingTool`.
