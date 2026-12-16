# Stage 5 - Automation coverage

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/automation.ts#runNightAutomations` runs on the Night tick and executes only enabled rules bound to serviced, powered assets; outcomes are recorded as real effects, `no_execution_seam`, `power_unavailable` or `no_enabled_rule`
  (`lat.md/scheduler.md#Standing night automations`).
- `AUTOMATION_RULE_KINDS` is a closed six-kind list: `irrigation_timer`,
  `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`,
  `set_milking` (`src/farmbench/engine/state/advanced-systems-state.ts`, advanced-systems-state.ts:371-378).
- `AUTOMATION_ASSET_PROFILES` names the asset kinds and their capital/maintenance/labour bands, and `boundAssetIdsForRules` derives bindings from enabled rules (automation-assets.ts).
- Per-asset wear and annual maintenance are charged once (`useAutomationAsset`, `chargeAutomationAnnualMaintenance`).

## What is broken or missing

- There is no automation rule kind for apiary/bees, aquaculture, manure, or machinery/field work beyond irrigation and overnight continuation. Those domains have nightly systems but no standing-rule automation, so "night automations cover each newly active domain" is false for four of the eight domains.
- An unbound or unpowered asset is a no-op by design; the status readout explains it, but it cannot propose the binding.

## Fix

- Either document the deliberate scope (automation is asset capital, not every domain), or add rule kinds where a real asset exists (e.g. apiary winter-feed, pond aerator) with an asset profile and a Night effect - not a notice-only rule.
