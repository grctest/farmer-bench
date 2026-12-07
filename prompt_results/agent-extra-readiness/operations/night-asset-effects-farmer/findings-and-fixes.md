# Findings and fixes - night-asset-effects farmer

Counts: **Critical 0, High 0, Medium 2, Low 3.**

All source-verified. Runtime was not re-probed.

## F15-1 - `ruleKind` is not unique, so a rule can execute the wrong asset kind

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/automation-profiles.ts:100`, `134`, `146`, `159`, `170`; `src/farmbench/engine/automation-assets.ts#assetForRule` (`313-328`), `#boundAssetIdsForRules` (`337-353`); `src/farmbench/engine/automation.ts:682-738`.
- **Live-caller chain:** `runNightAutomations` -> `assetForRule(next, rule.kind, rule.herdId ?? rule.fieldId, rule.assetId)`.
- **Why:** `overnight_work_continuation` maps to `auto_scraper`, `grain_dryer_controller` and `egg_collector`; `security` maps to `generator_auto_transfer` and `security_camera`. For a legacy rule without `assetId` (and no target id), the first installed matching asset wins. A rule intended to scrape manure can instead run the egg collector or the dryer, and the effect applied is the chosen asset's, not the rule's intent. The same asset can also be bound to several rules.
- **Exact fix:** Give each asset kind a unique rule kind, or require `assetId` on non-irrigation rules and reject ambiguous legacy bindings with a `needs_asset_binding` notice in `set_automation`/`assetForRule`.
- **Positive regression:** A rule with an explicit `assetId` always executes that asset; an ambiguous legacy rule reports the ambiguity instead of silently picking one.
- **Negative regression:** A unique-kind rule still binds its only matching asset.

## F15-2 - Service fee duplicates the annual maintenance charge

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` (`462-503`), `#chargeAutomationAnnualMaintenance` (`401-459`); `AutomationAssetState.lastMaintenanceYearIndex` (`31-45`).
- **Live-caller chain:** `service_automation` tool -> `serviceAutomationAsset`; Night -> `chargeAutomationAnnualMaintenance`. Both read `AUTOMATION_ASSET_PROFILES[kind].annualMaintenanceCents`.
- **Why:** Service posts `annualMaintenanceCents` to restore condition but does not stamp `lastMaintenanceYearIndex`. The day-1 Night charge then bills the same amount for the same asset in the same crop year. The agent pays twice with no state distinguishing the two charges.
- **Exact fix:** Either stamp `lastMaintenanceYearIndex: clock.yearIndex` on service (treating it as the year's maintenance), or price service from a separate `serviceCents` profile field so the two are distinct obligations.
- **Positive regression:** Servicing an asset in year Y leaves one maintenance charge on the ledger for Y.
- **Negative regression:** Servicing a worn asset still restores it to 100 and makes it eligible again.

## F15-3 - Wear rate is hard-coded, not profile-governed

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/automation-assets.ts#useAutomationAsset` (`246-269`); `src/farmbench/engine/automation-profiles.ts#AutomationAssetProfile` (`29-61`).
- **Live-caller chain:** `executeAutomationAsset` -> `useAutomationAsset`.
- **Why:** Every asset loses exactly one condition point per executed Night. The profile has capital, maintenance and power fields but no durability/wear field, so a high-capital robotic milker and a cheap camera have the same service interval. The prompt's expectation that profiles govern wear is not met.
- **Exact fix:** Add `wearPerNight` (or `serviceLifeNights`) to `AutomationAssetProfile` and subtract it in `useAutomationAsset`; keep `AUTOMATION_SERVICE_DUE_CONDITION_PCT` as the shared threshold.
- **Positive regression:** A profile with higher durability wears more slowly and reaches service due later.
- **Negative regression:** Default wear is one point for existing profiles.

## F15-4 - `lastAutomationNight` log is dropped without a power seam

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/automation.ts:798-809`.
- **Live-caller chain:** Night -> `runNightAutomations` -> conditional write to `extendedSystems.lastAutomationNight`.
- **Why:** The structured per-night execution log is written only when `next.extendedSystems?.power !== undefined`. Default farms have no power seam, so the log is absent exactly when most agents run. Notices still exist, but the compact log an agent could diff is gone.
- **Exact fix:** Drop the `power !== undefined` condition and persist `lastAutomationNight` whenever `executions.length > 0`.
- **Positive regression:** A default run records the Night's executions in state.
- **Negative regression:** A run with no executions writes nothing.

## F15-5 - Backup load counts idle serviced assets

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/power-system.ts#installedAutomationLoadKw` (`155-162`); `src/farmbench/engine/automation-assets.ts#automationLoadKw` (`278-293`); `#automationLoadWithinBackup` (`289-293`); `#powerAvailable` (`215-224`).
- **Live-caller chain:** `runNightAutomations` power checks -> `automationLoadWithinBackup`/`powerAvailable`.
- **Why:** Load sums every asset with `conditionPct > 0`, whether or not a rule binds it or it runs tonight. An idle asset can push the installed load above generator capacity and block an otherwise-runnable asset during an outage.
- **Exact fix:** Size backup against the load of assets that are actually bound/executing this Night (e.g. `boundAssetIdsForRules`), while keeping the status readout's installed-load figure separate.
- **Positive regression:** During an outage, an asset with a bound rule runs when generator capacity covers the executing set.
- **Negative regression:** With all assets bound the load is unchanged.
