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

## Enhancement pass

What was re-verified (all source-verified; runtime **not re-probed**):

- FB-08-01: `get_automation_status` still omits `state.automation.rules` (`tools/registry/operations.ts:736-777`). The observation view moved to `engine/observe-views.ts:1586-1588` (the old `observe.ts:1401-1405` citation is stale). `get_power_status` now publishes `lastAutomationNight` (`operations.ts:877-878`); `set_automation` echoes the written rule (`operations.ts:491`).
- FB-08-02: `lat.md/scheduler.md:61` (rules first) still contradicts `:80` ("after the scheduler pass"); code order is `scheduler/index.ts:2100-2133`.
- FB-08-03: `automation.ts:682-739` still routes non-irrigation kinds through a bound asset with `no_execution_seam` only when none is serviced.
- FB-08-04: `tick.ts:98-105` still captures `completedClock` before `advancePhase`; the scheduler gates on `completedClock.phase === 'night'` (`scheduler/index.ts:2100-2107`).
- FB-08-05 (corrected): the write also requires `next.extendedSystems?.power !== undefined` (`automation.ts:798-810`).
- NEW-01: `set_automation`'s description lists five kinds (`operations.ts:366`) while `AUTOMATION_RULE_KINDS` has six (`advanced-systems-state.ts:371-378`).

What could not be verified: whether a registered rule fires on a given Night in a 365-day run and changes a downstream decision; capital payback; a real generator outage. No dispatcher probe was authorized.

Queries used: `runNightAutomations|lastAutomationNight`; `AUTOMATION_RULE_KINDS|AutomationRuleState`; `automation` over `observe*.ts`; `get_automation_status|set_automation` over `tools/registry/operations.ts`; direct reads of `tick.ts`, `scheduler/index.ts:2070-2330`, `automation.ts:485-812`, `lat.md/scheduler.md`.

Evidence-class summary: 5 original findings and 1 new finding are source-verified; none are runtime-probed or committed-artifact.
