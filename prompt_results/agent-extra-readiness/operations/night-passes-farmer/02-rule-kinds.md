# Stage 2 — Rule kinds

**Question:** is `AUTOMATION_RULE_KINDS` the complete set the engine actually processes?

## What works (source-verified)

- `AUTOMATION_RULE_KINDS` is the closed authority with exactly six entries:
  `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`,
  `overnight_work_continuation`, `set_milking`
  (`src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS`, lines 371–378;
  the rule shape is `AutomationRuleState`, lines 383–403).
- All six have a live executor path in `runNightAutomations`:
  - `irrigation_timer` — the work-order branch (`automation.ts` lines 566–739) plus the
    `irrigation_controller` asset branch (lines 567–585).
  - every other kind — the non-irrigation asset branch (lines 740–803), which calls
    `assetForRule` and then `applyAutomationEffect`.
  `set_milking` reaches `robotic_milker` because `AUTOMATION_ASSET_PROFILES.robotic_milker.ruleKind
  === 'set_milking'` (`src/farmbench/engine/automation-profiles.ts`, lines 72–83).
- The asset profile set covers all six kinds: `auto_feeder`, `set_milking`,
  `overnight_work_continuation` (auto_scraper, grain_dryer_controller, egg_collector),
  `frost_heater` (ventilation_controller), `irrigation_timer` (irrigation_controller) and
  `security` (generator_auto_transfer, security_camera)
  (`automation-profiles.ts#AUTOMATION_ASSET_PROFILES`, lines 58–165).
- Validation is live: `set_automation` refuses unknown kinds against the same list
  (`operations.ts#set_automation`, lines 448–453) and the invariant hub calls
  `assertAdvancedSystemsState` → `assertAutomation`, which rejects unknown/duplicate rule ids and
  kinds (`src/farmbench/engine/state/invariants-advanced-systems.ts#assertAutomation`, lines
  163–186; called from `src/farmbench/engine/state/invariants.ts`, line 212).
- Observation publishes the full list as `ruleKinds` (`observe-views.ts#projectAutomationView`,
  line 2728) and `get_automation_status` publishes `ruleAssets` derived from the profiles
  (`automation-assets.ts#automationRuleAssets`, lines 734–752). The two sets agree today.

## What is broken or missing for an agent

- **Two independent authorities.** `automationRuleAssets()` derives its rule names from
  `AUTOMATION_ASSET_KINDS` → `AUTOMATION_ASSET_PROFILES[].ruleKind`, while `set_automation` and
  the invariant validate against the literal `AUTOMATION_RULE_KINDS`. Nothing at runtime asserts
  the two sets are equal; a future profile edit could advertise an unsettable rule kind or a
  settable kind with no asset. The only equality check lives in a test file, not a live gate
  (see `lat.md`'s unit-engine notes, read as documentation only). Finding **F10**.
- **One kind is advisory-only in practice.** `security` maps to `security_camera` and
  `generator_auto_transfer`, both declared `notice_only`
  (`automation-assets.ts#AUTOMATION_ASSET_EFFECTS`, lines 708–720). The rule itself never mutates
  state; the real loss reduction is in the separate finance-night theft pass. Finding **F5**.

## Fix

Add a startup/invariant assertion that `new Set(automationRuleAssets().map(r => r.ruleKind))`
equals `new Set(AUTOMATION_RULE_KINDS)`, and either give `security` a real night effect or
document and label it as a passive detection rule whose only consequence is via theft deterrence.

## Evidence

`lat.md/scheduler.md#Standing night automations` and `#Capital automation`;
`lat.md/machinery-labor.md`; `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS`;
`src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`;
`src/farmbench/engine/automation-assets.ts#automationRuleAssets`;
`src/farmbench/engine/automation.ts#runNightAutomations`.
Runtime was not re-probed (static evidence only).
