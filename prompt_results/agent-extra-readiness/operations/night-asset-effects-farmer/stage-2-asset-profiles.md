# Stage 2 - Asset profiles

`src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES` (`automation-profiles.ts:65-172`), consumed by `automation-assets.ts` (`:69`, `:123`, `:155`, `:355`, `:440`, `:446`, `:482`, `:540`).

## What a profile carries

`label`, `capitalCents`, `annualMaintenanceCents`, `powerKw`, `hoursSavedPerDay`, `labourHoursStillRequiredPerDay`, `minScale`, `scaleBasis`, `ruleKind`, optional `targetSpeciesIds`, `needsPivot`, `generationKw`, `fuelReserveL`.

## Do live profiles govern effect and wear rates?

- Power draw: `AUTOMATION_POWER_KW` is derived from the same rows (`automation-profiles.ts:181-190`) and is the single table used by `installedAutomationLoadKw` (`power-system.ts:159-166`) and `pausedAutomationAssetsForState` (`automation-assets.ts:316-330`).
- Labour saving: `automationLabourHoursForState` reduces the profile fields (`automation-assets.ts:431-459`) and feeds both the overhead reserve (`overheadReserveHoursForState`, `capacity.ts:533-563`) and the Night labour charge (`automation.ts:231-270`).
- Maintenance: annual fee from the profile (`automation-assets.ts:482`, `:540`).
- Effect: the profile's `ruleKind` is the binding key between rules and assets (`automation-assets.ts:355`, `:405-429`); the effect itself is dispatched by asset kind in `applyAutomationEffect` (`automation-effects.ts:801-847`).

## What works

Profiles are the single source for power, labour, maintenance and rule-kind binding; no duplicate literal table was found.

## What is missing

- Wear is a flat one point per executed night for every kind (`useAutomationAsset`, `automation-assets.ts:249-272`); the profile has no wear rate or per-kind durability, so "wear/maintenance cost" in the profile is only the annual fee. Low: a profile edit cannot tune durability (F4).
