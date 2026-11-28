# 02 — Rule kinds

## Question
Is `AUTOMATION_RULE_KINDS` the complete set the engine actually processes?

## Documented intent
`lat.md/scheduler.md:61`: six kinds including `set_milking`, validated by `set_automation` and state invariants.

## Source-verified trace
`src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS:370-377` lists exactly six: `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`, `set_milking`. `src/farmbench/engine/automation.ts#runNightAutomations` branches `irrigation_timer` explicitly (`:397-520`) and routes all other kinds through `assetForRule` (`:525-545`), so each published kind has an execution seam. `set_milking` binds the robotic milker via `AUTOMATION_ASSET_PROFILES[].ruleKind` (`automation-assets.ts:294-308`); `boundAssetIdsForRules:318-335` derives the enabled set.

## Verdict
**WORKS (source-verified).** The constant is complete relative to engine branches. Execution availability is a separate concern (see `07-notice-seam.md`).

## Fix
None to the constant.

**Evidence:** source-verified (`advanced-systems-state.ts#AUTOMATION_RULE_KINDS`, `automation.ts#runNightAutomations`, `automation-assets.ts#boundAssetIdsForRules`).
