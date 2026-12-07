# Verification

## Fixed setup
- Seed: 42
- Ruleset: `realism_v1`
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized; bash not used).

## What was verified
- Night runner live caller and ordering: `scheduler/index.ts:2100-2133`; `automation.ts:492-812`.
- Rule-kind set and asset mapping: `advanced-systems-state.ts:371-378`; `automation-profiles.ts:68-170`.
- All asset kinds handled: `automation-effects.ts:567-600`.
- Tick wiring and system order: `tick.ts:33-50,87-120`.
- Scheduler Night ordering (automation → carryover → resume → dispatch): `scheduler/index.ts:2100-2320`.
- Observability gap: `operations.ts:736-777`; `observe.ts:1401-1405`.

## What was not verified
- That a registered rule actually fires on a given Night and its effect changes a downstream decision in a 365-day run.
- Capital payback or any economic outcome.
- Power-outage interaction with a real generator.

## Search queries used
- `runNightAutomations|AUTOMATION_RULE_KINDS|applyAutomationEffect` over `src/farmbench`.
- `ruleKind|AUTOMATION_ASSET_PROFILES|overnight_work_continuation|frost_heater|auto_feeder|security|set_milking|irrigation_timer` with `include=automation-profiles.ts`.
- `case '|export function applyAutomationEffect|AutomationAssetKind` with `include=automation-effects.ts`.
- `get_automation_status|set_automation` over `src/farmbench/tools`.

## Evidence summary
All findings are source-verified with file:line. The ordering and timing observations follow from `runTick` setting `completedClock` to the pre-advance clock and from the literal call order in `createSchedulerSystem`; they do not depend on runtime state.
