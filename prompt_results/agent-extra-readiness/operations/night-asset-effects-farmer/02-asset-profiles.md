# Stage 2 — Asset profiles

Question: does `AUTOMATION_ASSET_PROFILES` define each asset's effect rule and wear/maintenance cost?

## Source-verified authority

`AUTOMATION_ASSET_PROFILES` is **defined** in `src/farmbench/engine/automation-profiles.ts:65-190` and **re-exported** from `src/farmbench/engine/automation-assets.ts:18-24`. Each profile pins `capitalCents`, `annualMaintenanceCents`, `powerKw`, `hoursSavedPerDay`, `labourHoursStillRequiredPerDay`, `minScale`, `scaleBasis`, optional `targetSpeciesIds`/`needsPivot`/`fuelReserveL`, and `ruleKind`. `AUTOMATION_POWER_KW` (`automation-profiles.ts:181-188`) is derived from the same `powerKw` values, so the power seam cannot drift from the profiles.

Live consumers:

- `automation-assets.ts#buyAutomationAsset:116,148` gates scale and posts capital; `#serviceAutomationAsset:454` reads `annualMaintenanceCents`; `#automationLoadKw:259-266` reads `powerKw`.
- `automation.ts#runNightAutomations:561` reads `labourHoursStillRequiredPerDay` for the execution reason; `:545,599` gates on backup load.
- `src/farmbench/engine/scoring.ts:223` prices installed hardware; `tools/registry/operations.ts:949` publishes profiles in status.
- `applyAutomationEffect` (`automation-effects.ts:507-553`) dispatches by `AutomationAssetKind`, which is the same key set as the profiles.

## Runtime probe [runtime-probed]

`state.ts` exercised one profile kind (`security_camera`): `applyAutomationEffect` returned the published `AUTOMATION_SECURITY_MONITORED` note with unchanged state; `useAutomationAsset` decremented condition by exactly one point per call; `serviceAutomationAsset` restored 100. The profile table itself was read from source, not mutated.

## What is broken or missing

- **F4 (Low)** — the audit prompt and `lat.md/scheduler.md#Capital automation` cite `automation-assets.ts#AUTOMATION_ASSET_PROFILES`; the definition actually lives in `automation-profiles.ts` and is only re-exported. The symbol resolves, but source-symbol links should point at the definition so edits land in one place.
- Effects and wear are governed by *kind* rather than per-asset overrides: two cameras of different ages share the same rule and wear shape. That is a design choice, not a defect.

## Fix

Update `lat.md/scheduler.md#Capital automation` to link `[[src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES]]` and note the re-export. Add a guard test asserting profile keys, `AUTOMATION_POWER_KW` keys and the `applyAutomationEffect` switch cases stay in sync.
