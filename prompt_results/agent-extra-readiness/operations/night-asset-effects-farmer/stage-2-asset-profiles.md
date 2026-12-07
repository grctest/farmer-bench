# Stage 2 - Asset profiles

Does `AUTOMATION_ASSET_PROFILES` define each asset's effect rule and wear/maintenance cost?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | Static registry plus status readout. |
| Registration/availability | `AUTOMATION_ASSET_PROFILES` is defined in `src/farmbench/engine/automation-profiles.ts:65-172` and re-exported from `automation-assets.ts:22-28`. |
| Handler | Live consumers: `buyAutomationAsset` (capital, scale), `automationLoadKw`/`AUTOMATION_POWER_KW` (power), `automationLabourHoursForState` and `chargeAutomationLabourNight` (labour), `chargeAutomationAnnualMaintenance`, `serviceAutomationAsset`, `automationServiceObservation`, `assetForRule` (`ruleKind`). |
| Engine mutation | Profiles feed purchase cost, annual fee, labour charge and power load. |
| Scheduler/Night caller | `runNightAutomations` -> maintenance/labour charges and rule resolution. |
| Persisted state/invariants | Asset condition is the only wear state (`conditionPct`). |
| Observation/alert | Status publishes the full profile table. |
| Ledger/NAV | Capital debit, annual maintenance and labour upkeep debit `equipment`/`utilities`/`custom_work` against `cash`. |
| Source symbol | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`. |
| Evidence class | source-verified. |

## Trace

The profile table governs effect scope (`ruleKind`, `targetSpeciesIds`, `needsPivot`), capital, annual maintenance, power, saved/still-required labour and purchase scale. It does **not** govern the wear rate: `useAutomationAsset` always subtracts exactly one point (`src/farmbench/engine/automation-assets.ts:246-269`). There is no per-asset wear or durability field, so a 180,000-cent milker and a 4,000-cent camera wear identically. That is finding F15-3.

The `ruleKind` field also is not unique per kind (finding F15-1): `overnight_work_continuation` is shared by `auto_scraper`, `grain_dryer_controller` and `egg_collector`, and `security` by `generator_auto_transfer` and `security_camera` (`src/farmbench/engine/automation-profiles.ts:100`, `134`, `146`, `159`, `170`).

This stage is partially functional.
