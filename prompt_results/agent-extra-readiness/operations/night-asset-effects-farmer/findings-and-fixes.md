# Findings and fixes - night-asset-effects farmer

Counts: **Critical 0, High 0, Medium 2, Low 3.** (After the enhancement pass: Medium 1, Low 4 - F15-2 re-graded, NEW-01 added.)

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
- **Re-verified:** `src/farmbench/engine/automation-profiles.ts:100,134,146,159,170` still share `overnight_work_continuation` (three kinds) and `security` (two kinds); `src/farmbench/engine/automation-assets.ts#assetForRule` (313-328) and `#boundAssetIdsForRules` (337-353) still resolve by `ruleKind` when `assetId` is absent (source-verified).
- **Scope extension:** `set_automation` still accepts a rule without `assetId` (`src/farmbench/tools/registry/operations.ts:434-476`), so the ambiguous binding is reachable through the public tool surface, not only from legacy saves.
- **Fix assessment:** Valid as written.

## F15-2 (Medium -> Low) - Service fee duplicates the annual maintenance charge

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` (`462-503`), `#chargeAutomationAnnualMaintenance` (`401-459`); `AutomationAssetState.lastMaintenanceYearIndex` (`31-45`).
- **Live-caller chain:** `service_automation` tool -> `serviceAutomationAsset`; Night -> `chargeAutomationAnnualMaintenance`. Both read `AUTOMATION_ASSET_PROFILES[kind].annualMaintenanceCents`.
- **Why:** Service posts `annualMaintenanceCents` to restore condition but does not stamp `lastMaintenanceYearIndex`. The day-1 Night charge then bills the same amount for the same asset in the same crop year. The agent pays twice with no state distinguishing the two charges.
- **Exact fix:** Either stamp `lastMaintenanceYearIndex: clock.yearIndex` on service (treating it as the year's maintenance), or price service from a separate `serviceCents` profile field so the two are distinct obligations.
- **Positive regression:** Servicing an asset in year Y leaves one maintenance charge on the ledger for Y.
- **Negative regression:** Servicing a worn asset still restores it to 100 and makes it eligible again.
- **Re-verified:** `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` (462-503) still charges `annualMaintenanceCents` and writes only `conditionPct`; `#chargeAutomationAnnualMaintenance` (401-459) still stamps the year (source-verified).
- **Correction:** The year stamp being service-independent is documented intent, not an oversight: `AutomationAssetState.lastMaintenanceYearIndex` is "set only by the Night maintenance pass, never by a caller or by `service_automation` (which is a repair, not billing)" (`src/farmbench/engine/automation-assets.ts:38-43`), and the ledger memos distinguish `Automation service: <kind>` from `Automation annual maintenance`. "Duplicates" is therefore only true when service precedes the day-1 Night charge, not in general. Severity re-graded Medium -> Low.
- **Residual defect:** there is no `NO_REPAIR_NEEDED` guard - servicing a 100%-condition asset wastes the full fee (`src/farmbench/tools/registry/operations.ts:707-731`). Tracked as NEW-01.
- **Fix assessment:** The proposed year stamp would collapse two distinct obligations and contradict the documented contract; prefer a separate repair price plus a condition guard.

## F15-3 - Wear rate is hard-coded, not profile-governed

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/automation-assets.ts#useAutomationAsset` (`246-269`); `src/farmbench/engine/automation-profiles.ts#AutomationAssetProfile` (`29-61`).
- **Live-caller chain:** `executeAutomationAsset` -> `useAutomationAsset`.
- **Why:** Every asset loses exactly one condition point per executed Night. The profile has capital, maintenance and power fields but no durability/wear field, so a high-capital robotic milker and a cheap camera have the same service interval. The prompt's expectation that profiles govern wear is not met.
- **Exact fix:** Add `wearPerNight` (or `serviceLifeNights`) to `AutomationAssetProfile` and subtract it in `useAutomationAsset`; keep `AUTOMATION_SERVICE_DUE_CONDITION_PCT` as the shared threshold.
- **Positive regression:** A profile with higher durability wears more slowly and reaches service due later.
- **Negative regression:** Default wear is one point for existing profiles.
- **Re-verified:** `src/farmbench/engine/automation-assets.ts#useAutomationAsset` (246-269) still subtracts exactly one point, and `AutomationAssetProfile` (`src/farmbench/engine/automation-profiles.ts:29-61`) still has no wear/durability field (source-verified).
- **Fix assessment:** Valid as written; keep `AUTOMATION_SERVICE_DUE_CONDITION_PCT` (`automation-assets.ts:575`) shared with status and alerts.

## F15-4 - `lastAutomationNight` log is dropped without a power seam

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/automation.ts:798-809`.
- **Live-caller chain:** Night -> `runNightAutomations` -> conditional write to `extendedSystems.lastAutomationNight`.
- **Why:** The structured per-night execution log is written only when `next.extendedSystems?.power !== undefined`. Default farms have no power seam, so the log is absent exactly when most agents run. Notices still exist, but the compact log an agent could diff is gone.
- **Exact fix:** Drop the `power !== undefined` condition and persist `lastAutomationNight` whenever `executions.length > 0`.
- **Positive regression:** A default run records the Night's executions in state.
- **Negative regression:** A run with no executions writes nothing.
- **Re-verified:** `src/farmbench/engine/automation.ts:798-809` still guards the log write on `extendedSystems.power !== undefined`, and `advancePowerNight` (`src/farmbench/engine/power-system.ts:342-349`) leaves a no-power-seam state untouched (source-verified).
- **Fix assessment:** Valid, with one check: `lastAutomationNight` is read by `get_power_status` (`src/farmbench/tools/registry/operations.ts:878`), so verify that readout handles the field appearing on farms without a power seam.

## F15-5 - Backup load counts idle serviced assets

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/power-system.ts#installedAutomationLoadKw` (`155-162`); `src/farmbench/engine/automation-assets.ts#automationLoadKw` (`278-293`); `#automationLoadWithinBackup` (`289-293`); `#powerAvailable` (`215-224`).
- **Live-caller chain:** `runNightAutomations` power checks -> `automationLoadWithinBackup`/`powerAvailable`.
- **Why:** Load sums every asset with `conditionPct > 0`, whether or not a rule binds it or it runs tonight. An idle asset can push the installed load above generator capacity and block an otherwise-runnable asset during an outage.
- **Exact fix:** Size backup against the load of assets that are actually bound/executing this Night (e.g. `boundAssetIdsForRules`), while keeping the status readout's installed-load figure separate.
- **Positive regression:** During an outage, an asset with a bound rule runs when generator capacity covers the executing set.
- **Negative regression:** With all assets bound the load is unchanged.
- **Re-verified:** `src/farmbench/engine/power-system.ts#installedAutomationLoadKw` (155-162) still sums every serviced asset and `#powerAvailable` (215-224) still compares generator capacity against it; `src/farmbench/engine/automation-assets.ts#automationLoadKw` (278-293) duplicates the same sum for the automation gates (source-verified).
- **Fix assessment:** Valid, but `installedAutomationLoadKw` also feeds `derivePowerAvailabilityFactor` (`power-system.ts:175-195`), the NAV availability bucket; changing it changes NAV, so keep the status readout separate and re-check golden hashes. The two load helpers are a second authority pair - they agree today only because `AUTOMATION_POWER_KW` is derived from the profiles (`automation-profiles.ts:181-190`); consolidate them while fixing.

## New findings (enhancement pass)

## NEW-01 - `service_automation` has no "no repair needed" guard (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` (462-503); tool entry `src/farmbench/tools/registry/operations.ts:707-731`.
- **Live-caller chain:** `service_automation` tool -> `serviceAutomationAsset(state, assetId, clock)` -> posts `equipment`/`cash` for `annualMaintenanceCents` and sets `conditionPct: 100`.
- **Why:** There is no precondition on condition: servicing an asset at 100% (or any healthy level) charges the full annual fee for no state benefit. The status tool only advertises the enabling tool when `conditionPct <= AUTOMATION_SERVICE_DUE_CONDITION_PCT` (10), but the tool itself accepts the waste. Infrastructure repair already refuses this case with `PRECONDITION_FAILED`/`NO_REPAIR_NEEDED` (`src/farmbench/tools/registry/infrastructure.ts:326-332`), so the inconsistency is visible.
- **Exact fix:** Return `PRECONDITION_FAILED` with `reason: 'NO_REPAIR_NEEDED'` when `conditionPct >= 100` (or above the service-due threshold), and post nothing.
- **Positive regression scenario:** `service_automation` on a 100%-condition asset returns `NO_REPAIR_NEEDED` with cash and condition unchanged.
- **Negative regression scenario:** A worn or due asset still pays the fee and returns to 100%.

## Enhancement pass summary

- F15-1: Confirmed (scope extended to the public `set_automation` path).
- F15-2: Corrected - Medium -> Low; the year stamp is documented intent and duplication is conditional.
- F15-3: Confirmed.
- F15-4: Confirmed.
- F15-5: Confirmed (fix must respect the NAV availability consumer).
- NEW-01: New Low - missing no-repair-needed guard.
- Counts: 4 confirmed / 1 corrected / 0 invalidated / 1 new.
