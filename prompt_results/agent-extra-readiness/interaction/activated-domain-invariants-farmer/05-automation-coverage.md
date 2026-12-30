# 05 — Automation coverage

_Stage 5: trace `runNightAutomations`; do standing night automations operate on the new domain
on a live tick?_

## What the docs promise

- `lat.md/scheduler.md#Standing night automations`: `runNightAutomations` applies enabled rules
  after the scheduler pass; `irrigation_timer` proposes an `irrigate` work order, other kinds
  execute the serviced asset they bind by `assetId` or legacy kind/scope; an asset with no
  enabled rule stays idle; a rule with no serviced asset records `no_execution_seam`.
- `lat.md/scheduler.md#Capital automation`: automation assets cover feed delivery, egg
  collection, milking, manure scraping, ventilation, pivot tuning, grain drying, cameras and
  generator standby.

## Source trace (source-verified)

- `runNightAutomations` is at `src/farmbench/engine/automation.ts:565`; its single live caller
  is `createSchedulerSystem` in `src/farmbench/engine/scheduler/index.ts:2326`, which runs on
  the Night tick of `createStandardSystems` (`src/farmbench/engine/systems.ts`). It is reached on
  every Night (`completedClock.phase === 'night'`).
- Rule kinds are a closed set: `AUTOMATION_RULE_KINDS` =
  `irrigation_timer, frost_heater, auto_feeder, security, overnight_work_continuation,
  set_milking` (`src/farmbench/engine/state/advanced-systems-state.ts:373`).
- Asset→rule bindings (`AUTOMATION_ASSET_PROFILES`, `automation-profiles.ts`):
  irrigation_controller→irrigation_timer; ventilation_controller→frost_heater;
  auto_feeder→auto_feeder; generator_auto_transfer + security_camera→security;
  auto_scraper + grain_dryer_controller + egg_collector→overnight_work_continuation;
  robotic_milker→set_milking.
- `runNightAutomations` also runs the domain/infrastructure night passes before the rule loop:
  `advanceInfrastructureNight` (storage/infrastructure), `advanceDrainageNight`,
  `advanceWasteInspectionNight`, `chargeAutomationAnnualMaintenance`,
  `chargeAutomationLabourNight` (`automation.ts:573-578`).

## Per-domain Night effects (source-verified)

| Domain | Night mechanism | Live caller |
|---|---|---|
| farm | scheduler + agronomy tick; `irrigation_timer` rule | `scheduler/index.ts:2303`, `automation.ts:565` |
| livestock | livestock system (production/health); auto_feeder, robotic_milker, auto_scraper, ventilation, egg_collector | `systems.ts:262`; `automation.ts:565` |
| apiary / bees | apiary system (colony/population/mite progression) | `systems.ts:265` → `createApiarySystem` (`bees.ts`) |
| machinery | machinery system (wear, lay-up at Night) | `systems.ts:269` → `createMachinerySystem` (`machinery-system.ts:266`) |
| storage | `advanceInfrastructureNight` → storage pests + combustion; structure wear; drying | `automation.ts:574`; `infrastructure-assets.ts:3379`; `labor-system.ts:567` |
| manure | `advanceManureStorageNight` (fill from herd delta); auto_scraper asset | `finance-system.ts:184`; `automation.ts:565` |
| aquaculture | aquaculture system (`advanceAquacultureNight`) | `systems.ts:125,270` → `animal-enterprises.ts` |

## Runtime probe (seed 1)

With all 8 domains active, a standing `irrigation_timer` rule was added with `set_automation`
and the dispatcher was advanced through one Night:

- `extendedSystems.lastAutomationNight` records the execution:
  `ruleId: AUTO-irrigation_timer`, `applied: true`, reason
  `needs_activation: WO-AUTO-... is proposed; no free irrigation pivot machine is available …`
  with `enablingTool: activate_work_order` and `activationTargetId`. The live Night tick ran
  the rule loop, not just the helper in isolation.
- An `AUTOMATION_EXECUTED` notice was appended to `state.notices` and is visible in the
  observation notice slice.
- Per-domain Night deltas over the same tick (before afternoon day 1 → morning day 2):
  - livestock: head 60→57, health 95.5→82;
  - apiary: population 19958→19832, miteLevel 0.100065→0.100245375;
  - manure: facility level 0→1 kg;
  - machinery/structures: unchanged (no use/assignment, condition 65/70);
  - aquaculture: pond unchanged (stocking is season-gated — `stock_fish_pond` returns
    `OUT_OF_SEASON` until day 60; `POND_SEASON_START_DAY`).

## Broken or missing for an agent

1. **No automation asset covers apiary/bees, aquaculture, storage or manure (as a domain).**
   The rule kinds are asset-bound to livestock/farm/security assets only. Those domains rely on
   their own systems ticking, which is real but not a *standing rule* the agent can configure.
   `auto_scraper` touches manure only as a livestock side-effect and has no manure-specific rule.
2. **Night execution status is not surfaced in the agent status view.** `lastAutomationNight`
   exists in state but `get_observation` does not expose it, and `get_automation_status`
   (`src/farmbench/tools/registry/operations.ts:940`) reports rules/assets/profiles but not the
   last Night's execution log. The only trace is the bounded notice slice and the
   `AUTOMATION_EXECUTED` notice code.
3. **`runNightAutomations` runs even with no rules and is silent** (no `lastAutomationNight`
   field when executions is empty — `automation.ts:905` only writes when
   `executions.length > 0`), so "the Night pass ran" is indistinguishable from "nothing to do".

## How to fix

- Publish a compact `nightAutomation` block on `get_automation_status` and/or the observation
  (last year/day plus executions) so an agent can confirm a rule fired or see why it did not.
- Consider adding `manure_scrape`/`storage_vent` rule kinds or mapping `auto_scraper` to the
  `manure` domain explicitly so the standing-rule surface is domain-complete.
- Add a `nightAutomationRan` stamp to state even when there are no executions, so "ran with no
  rules" is distinguishable from "the tick skipped automation".

Evidence: `probes/probe-03-night-automation-coverage.seed1.ts` (+ `.out`).
