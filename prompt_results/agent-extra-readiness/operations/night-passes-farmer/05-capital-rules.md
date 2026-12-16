# Stage 5 — Capital rules

Question: do capital automations produce real effects, not just notices?

## What works

- **source-verified** `AUTOMATION_ASSET_EFFECTS` (automation-assets.ts:708-720) publishes
  `night_effect` for auto_feeder, robotic_milker, auto_scraper, ventilation_controller,
  irrigation_controller, grain_dryer_controller and egg_collector.
- **source-verified** `automation-effects.ts#applyAutomationEffect` (:1002-1048) dispatches each
  of those to a real state writer (`autoFeed`, `autoEggCollection`, `autoMilking`,
  `autoScraping`, `autoVentilation`, `autoIrrigationTuning`, `autoGrainDrying`).
- **source-verified** execution is gated on a serviced asset, power availability and backup
  load inside `runNightAutomations` (:757-780), so an unpowered asset is refused with a
  `POWER_UNAVAILABLE` notice rather than silently skipped.
- **source-verified** capital automation can be bought/sold (`buyAutomationAsset`,
  `sellAutomationAsset`) and serviced, so the assets are real property with maintenance cost.

## Gaps

- `security_camera` and `generator_auto_transfer` are `notice_only`: their `applyAutomationEffect`
  branches return notes and the same state (:1024-1045). For the `security` rule kind this means
  a registered rule never changes state.

## Fix

- See stage 2: give `security` a real effect or drop the rule kind; keep the generator as a passive
  asset but say so in the rule-kind docs.
