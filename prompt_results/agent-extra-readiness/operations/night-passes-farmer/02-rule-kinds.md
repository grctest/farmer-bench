# Stage 2 — Rule kinds

Question: is `AUTOMATION_RULE_KINDS` the complete set the engine actually processes?

## What works

- **source-verified** `engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (:371)
  lists irrigation_timer, frost_heater, auto_feeder, security, overnight_work_continuation,
  set_milking; `state/invariants-advanced-systems.ts:179` rejects persisted rules outside it.
- **source-verified** `runNightAutomations` handles `irrigation_timer` specially (work-order
  proposal + pivot/operator activation) and every other kind through `assetForRule` +
  `executeAutomationAsset` (automation.ts:557-780), so every kind has a branch.

## Gaps

- **Advisory kind:** `security` binds `security_camera`, whose published effect is
  `notice_only` (`AUTOMATION_ASSET_EFFECTS.security_camera`, automation-assets.ts:719), and
  `automation-effects.ts#applyAutomationEffect` returns only an
  `AUTOMATION_SECURITY_MONITORED` note for it (:1024-1034). The rule can never mutate state, so
  one of six public kinds is advisory-only.
- `generator_auto_transfer` is `notice_only` too (:1035-1045) but is not a rule kind.

## Fix

- Either make the security rule a real Night effect (e.g. reduce theft probability while the
  camera is powered/serviced) or remove `security` from `AUTOMATION_RULE_KINDS` and document it
  as a passive asset. Update `lat.md/scheduler.md#Standing night automations` either way.
