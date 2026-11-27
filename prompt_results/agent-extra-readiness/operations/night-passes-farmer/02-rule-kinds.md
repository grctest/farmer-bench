# Stage 2 — Rule kinds

## Question

Is `AUTOMATION_RULE_KINDS` the complete set the engine actually processes, and does each kind have a live executor?

## Intended contract (docs)

`lat.md/scheduler.md#Standing night automations` (line 49): `AUTOMATION_RULE_KINDS` lists the rule kinds held in `AutomationRuleState`, `runNightAutomations` applies enabled rules, and the `set_automation` tool adds or cancels bounded rules validated by `assertAdvancedSystemsState`. `lat.md/state-seams.md#Manure and advanced systems` (line 23) places the rule list in the advanced-systems seam. `lat.md/invariants.md#Advanced systems` (line 33) says the list is validated without cross-domain imports.

## What works

- The enum is closed and small: `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS:355-363` = `['irrigation_timer','frost_heater','auto_feeder','security','overnight_work_continuation']`. `AutomationRuleState:366-378` bounds `triggerPct`/`amount`.
- `set_automation` (`src/farmbench/tools/registry/operations.ts:291-372`) rejects any other kind with `VALIDATION_ERROR` and the full allowed list. `--seed 1` P1 probe: all 5 kinds registered OK; an unknown kind is rejected.
- The invariant is live: `src/farmbench/engine/state/invariants-advanced-systems.ts:180` checks membership on every validated tick, so a rule cannot be smuggled into state through another seam.
- The engine has a code branch for all 5 kinds: `irrigation_timer` at `automation.ts:75-198`; every other kind through `assetForRule` at `automation.ts:202-249`. The `--seed 1` P1 night probe shows all 5 produced an `AUTOMATION_EXECUTED` notice in insertion order, so none is silently skipped.

## What is broken or missing for an AI agent

- **The published asset map advertises a 6th, unregisterable kind.** `src/farmbench/engine/automation-assets.ts#AUTOMATION_ASSET_PROFILES` sets `robotic_milker.ruleKind = 'set_milking'` (line 76) and `AUTOMATION_ASSET_KINDS:14-24` publishes the asset. `set_milking` is absent from the enum. `--seed 1` P1 probe: `set_automation ruleType:"set_milking"` → `VALIDATION_ERROR`, `allowed:[the five real kinds]`. A robotic milker therefore executes only as *continuous automation* (`automation.ts:255-278`) and via the direct string check in `src/farmbench/tools/livestock/registry-livestock.ts:617` — an agent following `get_automation_status` profile data cannot register it as a standing rule.
- **Rule-kind → effect mapping is misleading.** `ventilation_controller.ruleKind = 'frost_heater'` (line 98) means a `frost_heater` rule executes `autoVentilation` (`automation-effects.ts#autoVentilation:269-299`), i.e. `+0.5 health` on non-range herds — not a frost-heat action. The strings `frost_heater` and `overnight_work_continuation` appear only in the enum, the profile table, and the tool description; no frost gate or dryer-controlled continuation is keyed on them.
- **`triggerPct`/`amount` are read only for `irrigation_timer`** (`automation.ts:88` and `:188`). The other four kinds ignore them, so an agent's "trigger at 20%" intent is stored but never evaluated.

## Fix

1. Resolve the enum/profile mismatch: add `'set_milking'` to `AUTOMATION_RULE_KINDS` and give it an explicit executor branch in `runNightAutomations` (the `assetForRule` lookup already matches the string), **or** change the profile's `ruleKind` to a valid kind and document robotic milking as continuous-only. Update `set_automation`'s description at `operations.ts:290` to match.
2. Map `frost_heater` to a real frost effect (reuse `src/farmbench/engine/water-operations.ts#armFrostProtection` / `#frostProtectionOutcome`) or rename the kind to `ventilation` across enum, profile, and tool description.
3. Either honour `triggerPct`/`amount` per kind in `runNightAutomations`, or reject them at `set_automation` for kinds that ignore them.

## Evidence citations

`--seed 1` P1 fields `automationRuleKinds`, `assetProfileRuleKinds`, `setResults`, `setMilkingRuleResult`, `nightAutomationNotices`; `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS:355`, `#AutomationRuleState:366`; `src/farmbench/engine/automation-assets.ts#AUTOMATION_ASSET_PROFILES:53`, `#assetForRule:317`; `src/farmbench/engine/automation.ts#runNightAutomations:58`; `src/farmbench/engine/state/invariants-advanced-systems.ts:180`.
