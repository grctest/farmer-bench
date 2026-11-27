# Stage 5 — Automation coverage

## Question

Do standing night automations operate on a newly active domain on a live tick, or does the domain remain stored-but-invisible to the clock?

## Intended contract (docs)

`lat.md/scheduler.md#Standing night automations` (lines 43–49) says `runNightAutomations` applies enabled rules after the scheduler pass, with `irrigation_timer` proposing an irrigate work order and other kinds recording a `no_execution_seam` notice. `lat.md/scheduler.md#Capital automation` (lines 57–61) says a non-irrigation rule executes only when a serviced asset exists and power reaches it, and that continuous automation runs every Night for a serviced powered asset. `lat.md/weather.md#Climate regimes` also names `runNightAutomations` as the standing-rule executor.

## What works

- Live caller chain is real: `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:981` calls `runNightAutomations` at lines 989–996 when `completedClock.phase === 'night'`; `createSchedulerSystem` is registered by `src/farmbench/engine/systems.ts:154` and reached from `src/farmbench/engine/tick.ts#runTick`. The 365-day `--seed 1` run executes these night ticks (1460 steps total).
- `src/farmbench/engine/automation.ts#runNightAutomations:59-281` has real effects where an asset exists: the probe with affordable assets installed produced `asset_executed:ventilation_controller:0.25h_hands_required`, `asset_executed:auto_feeder:0.5h_hands_required`, `asset_executed:auto_scraper:0.25h_hands_required`, and continuous `asset_executed:irrigation_controller`. `applyAutomationEffect` (`src/farmbench/engine/automation-effects.ts#applyAutomationEffect:445-490`) mutates herd reserves/manure/health, field pivot uniformity, and wet-grain moisture with a real energy ledger posting.
- Asset eligibility and wear are live: `src/farmbench/engine/automation-assets.ts#buyAutomationAsset:207-274` gates on scale/cash, `#useAutomationAsset:281-304` wears one point per Night.

## What is broken or missing for an AI agent

- **Zero night effects by default for every active domain.** With farm, livestock, apiary, bees, machinery, storage and aquaculture active and no rules/assets, the probe returned `noSetupExecutions: []`. Activation alone never creates a rule or asset, so no domain is automated on a live tick until the agent makes a separate capital purchase.
- **No execution seam at all for apiary/bees, machinery and aquaculture.** `AUTOMATION_ASSET_KINDS` (`automation-assets.ts:14-24`) lists nine kinds: `auto_feeder`, `robotic_milker`, `auto_scraper`, `ventilation_controller`, `irrigation_controller`, `grain_dryer_controller`, `egg_collector`, `generator_auto_transfer`, `security_camera`. None targets honey/colonies, machinery, or fish ponds. `AUTOMATION_RULE_KINDS` (`src/farmbench/engine/state/advanced-systems-state.ts:355-361`) has only `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`. With all five rule kinds enabled, the probe returned four `no_execution_seam` results and only `irrigation_timer` attempted a domain work order; even after buying every affordable asset, no execution ever referenced apiary/bees, machinery or aquaculture.
- **Manure and storage night effects are capital-gated, not domain-gated.** `auto_scraper` operates on `herd.manureKg` (a livestock seam), not the MMP or manure-storage facility; the probe's `asset_executed:auto_scraper` touched livestock state, while the separately active `manure` domain saw no night execution. Storage only gets `grain_dryer_controller` (wet lots), which the probe could not even purchase at seed 1 after other assets consumed cash.
- **`no_execution_seam` is advisory.** The execution is recorded as a short notice by the scheduler (`scheduler/index.ts:998-1004`); it changes no state and posts no ledger entry, matching the prompt's suspicion that a published record can be a finding rather than a passing result.

## Fix

1. Add domain-backed asset/rule kinds for the missing seams: e.g. `honey_collector` (apiary), `pond_aerator`/`pond_feeder` (aquaculture), and a `machine_charge`/`overnight_maintenance` asset (machinery), each with a profile in `AUTOMATION_ASSET_PROFILES` and a real effect in `applyAutomationEffect` that reads/writes that domain's state (hive honey, pond health/feed, machine condition).
2. Make activation emit a bounded starting intent where appropriate: when a domain first activates, have `src/farmbench/engine/automation.ts#runNightAutomations` record an explicit `domain_active_no_rule` execution (and an observation field) so the clock and the agent can see the gap instead of an empty `executions` array.
3. Give `runNightAutomations` an MMP-aware effect (e.g. a compliance-filing due check) so the `manure` domain has a domain-owned night effect rather than borrowing the livestock scraper.

## Evidence citations

`src/farmbench/engine/automation.ts#runNightAutomations:59-281` (rules at 71–73, irrigation at 76–199, `no_execution_seam` at 203–211 and 232–240, continuous assets at 256–279); `src/farmbench/engine/automation-assets.ts#AUTOMATION_ASSET_KINDS:14-24`, `#AUTOMATION_ASSET_PROFILES:53-157`, `#assetForRule:317-330`; `src/farmbench/engine/automation-effects.ts#applyAutomationEffect:445-490`; `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS:355-361`; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:981,989-1004`; `src/farmbench/engine/systems.ts:154`; `lat.md/scheduler.md#Standing night automations:43-49`, `#Capital automation:57-61`; probes `probe-night.json` (`noSetupExecutions`, `withRulesExecutions`, `withAssetsExecutions`, `assetKinds`, `ruleKinds`).
