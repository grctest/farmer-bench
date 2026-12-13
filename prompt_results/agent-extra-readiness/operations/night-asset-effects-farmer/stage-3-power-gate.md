# Stage 3 - Power gate

`src/farmbench/engine/power-system.ts#powerAvailable` (`power-system.ts:236-245`).

## Semantics

- No power seam -> `true` (default farms keep working).
- `gridUp` -> `true`.
- Otherwise `generatorUsable(state)` and `generatorKw * generatorInfrastructureFactor(state) >= installedAutomationLoadKw(state)`.

`generatorUsable` (`:136-156`) requires auto transfer, positive generator kW, fuel, non-failed generator infrastructure, and a serviced `generator_auto_transfer` asset when one is installed. `installedAutomationLoadKw` sums `AUTOMATION_POWER_KW` over assets with `conditionPct > 0` (`:159-166`).

## Is it applied to powered assets only?

- The Night rule loop gates every executed asset on `powerAvailable(next) && automationLoadWithinBackup(next)` (`automation.ts:525`, `:713`, `:767`).
- `automationLoadWithinBackup` is literally `powerAvailable` (`automation-assets.ts:296-298`), so the second conjunct is redundant (F2) but not wrong.
- The generator transfer asset (`powerKw: 0`) is the power source, not a load; the camera and generator effects are labelled `notice_only` in `AUTOMATION_ASSET_EFFECTS` (`automation-assets.ts:734-748`).

## What works

An outage without enough usable backup stops powered night effects and emits `POWER_UNAVAILABLE`/`IRRIGATION_POWER_UNAVAILABLE` notices (`automation.ts:586-611`, `:713-731`, `:767-785`). This is a real gate, not advisory.

## What is missing

- The status tool's `backupCapacityKw` does not apply `generatorInfrastructureFactor`, so it can disagree with the gate it claims to summarise (F1).
