# Stage 6 - Night effect

`src/farmbench/engine/automation-effects.ts#applyAutomationEffect` (`automation-effects.ts:801-847`).

## Live caller chain

`runNightAutomations` (`src/farmbench/engine/automation.ts:498`) -> `executeAutomationAsset` (`:188-222`) -> `applyAutomationEffect` (`:197-202`). `runNightAutomations` is called from the scheduler system's Night pass (`src/farmbench/engine/scheduler/index.ts:2234-2241`), which is the single live entry. No other caller exists (verified by grep), so the effect cannot run outside the once-per-night loop.

## Exactly once per night?

- Per asset: yes, guarded by `wornAssets` as described in [stage 5](stage-5-use.md).
- Per effect instance: `applyAutomationEffect` is dispatched once per executed asset; the kind-specific helpers (`autoFeed`, `autoEggCollection`, `autoMilking`, `autoScraping`, `autoVentilation`, `autoIrrigationTuning`, `autoGrainDrying`) each return one result for that asset.
- The security-camera and generator-transfer cases are explicitly `notice_only` (`AUTOMATION_ASSET_EFFECTS`, `automation-assets.ts:734-748`): they return the input state unchanged with an explanatory note, and the note says deterrence/standby is applied elsewhere.

## What works

Effects are pure state transforms returning notes; notes become bounded notices via `applyAssetEffect` -> `appendAutomationNotice` (`automation.ts:161-179`). A worn-out or unbound asset never reaches the effect.

## What is missing

- Effects are keyed by asset kind only, so two assets of the same kind linked to different herds run the same helper with different `linkedId` - that is supported, but there is no per-rule effect budget beyond the once-per-asset guard. No defect found.
