# Stage 6 — Night effect

Question: does `applyAutomationEffect` apply the effect exactly once per Night?

## Source-verified dispatch

`src/farmbench/engine/automation-effects.ts#applyAutomationEffect:507-553` is a switch over asset kinds: `auto_feeder`, `egg_collector`, `robotic_milker`, `auto_scraper`, `ventilation_controller`, `irrigation_controller`, `grain_dryer_controller` dispatch to real inventory/herd/drying effects; `security_camera` and `generator_auto_transfer` return only a notice and the **same state reference**.

Single live caller chain: `applyAutomationEffect ← automation.ts#executeAutomationAsset:125 ← runNightAutomations:571,615 ← createSchedulerSystem.run:1856-1863 ← runTick` (Night only). The `wornAssets` set (`automation.ts:392,562,573,589,617`) guarantees at most one effect evaluation per asset per Night even when several rules bind it.

## Runtime probe [runtime-probed]

`state.ts`: `applyAutomationEffect(state, 'security_camera', nightClock)` returned notes `['AUTOMATION_SECURITY_MONITORED']` and `state === result.state` (no mutation). `state2.ts`: two rules on one camera → one `asset_executed`, one `asset_already_executed_tonight`.

## What works / what is missing

Effect *deduplication* works. The semantics for two kinds are notice-only by design (`automation-effects.ts:528-549`), and the docs acknowledge that theft deterrence and generator capacity are applied elsewhere (`lat.md/land-water.md#Farm security`, `#Farm utilities`). The defect is that wear is charged for these notice-only effects (F2) because `NO_OP_EFFECT_CODES` (`automation.ts:54-58`) lists only `AUTOMATION_NO_FEED`, `AUTOMATION_NO_PIVOT`, `AUTOMATION_NO_CASH`.

## Fix

Add `AUTOMATION_SECURITY_MONITORED` and `AUTOMATION_GENERATOR_READY` to `NO_OP_EFFECT_CODES`, and add a Night-tick test asserting both notice presence and unchanged condition for those kinds.
