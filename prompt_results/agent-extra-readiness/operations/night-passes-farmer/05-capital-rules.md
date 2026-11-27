# 05 — Capital rules

## Question
Do capital automations produce real effects, not just notices?

## Documented intent
Docs: `scheduler.md#Capital automation` — profiles publish capital/maintenance/power/labour bands; assets act through real inventory/herd seams.

## Source-verified trace
`automation.ts`:388 `chargeAutomationAnnualMaintenance`, :389 `chargeAutomationLabourNight` post real ledger entries; :386 drainage posts maintenance and pond depth; :387 waste posts fines. Non-irrigation rules call `executeAutomationAsset` (117-140) → `applyAutomationEffect` (`automation-effects.ts#applyAutomationEffect`) for real effects, gated by power and backup load (545-560).

## Runtime probe
Not probed.

## Verdict
**WORKS** when a serviced asset and power exist. **Doc gap (Medium):** `scheduler.md`:73 claims a serviced, powered asset acts every Night 'without any rule (continuous automation)', but `automation.ts`:586-598 executes only assets in `boundAssetIdsForRules` (`automation-assets.ts`:318-335), emitting `no_enabled_rule` otherwise.

## Finding and fix
Either drop the continuous-automation claim or allow bound-free assets in the second loop.

**Fix:** Medium
