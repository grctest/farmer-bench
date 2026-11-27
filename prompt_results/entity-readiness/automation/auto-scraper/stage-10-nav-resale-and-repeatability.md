# Stage 10: NAV, resale and repeatability

Entity: `auto_scraper` (Auto scraper). Verify capital/maintenance appear once in NAV/cash and that a second season keeps condition, service stamp and rule binding.

Overall verdict for this audit: **Partially functional** (technical support partial; economics not verifiable by source-only audit). Runtime probes: **none executed** — all claims below are source-verified from the current tree.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Capital marked to condition in NAV | source-verified | `scoring.ts#automationCapitalCents` | PASS — `capitalCents * conditionPct / 100` in the `automationAssets` bucket |
| No double-count with structures/power | source-verified | `scoring.ts#rawNavSums`, `#applyNavHaircuts` | PASS — separate `automationAssets` bucket; ledger `equipment` debit is not re-added |
| Annual charge stamped once/year | source-verified | `automation-assets.ts#chargeAutomationAnnualMaintenance` | PASS — `lastMaintenanceYearIndex` gate |
| Rule/condition persist across tick/year | source-verified | `tick.ts#runTick`, `state/types.ts` | PASS — fields are on persisted state |
| Resale action exists | source-verified | `operations.ts#operationsToolEntries` | FAIL — no `sell_automation` (F-04) |

## Complete trace (public surface → persisted truth)

- **Public tool / action / schema:** `buy_automation`, `set_automation`, `service_automation`, `get_automation_status`, `get_power_status`, `report_grid_outage`, all in the `operations` domain, phase `M/A/E` (reads `*`). Schema status: see F-01 — exported schemas are empty closed objects though handlers read named keys.
- **Registration & availability:** `src/farmbench/tools/registry.ts#TOOL_REGISTRY` assembles `operationsToolEntries` once; `providerVisibleTools()` includes them (`placeholder` is not set); `availableToolsForState` applies phase, `available`/`prerequisite` and the livestock-only set. No duplicate registration was found for any of these names.
- **Handler:** `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (`buy_automation` at order 76, `service_automation` 77, `get_automation_status` 78, `report_grid_outage` 79, `get_power_status` 80, `set_automation` 59.5).
- **Scheduler/Night caller:** `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` calls `src/farmbench/engine/automation.ts#runNightAutomations` at Night, which calls `executeAutomationAsset` → `applyAutomationEffect` and `advancePowerNight`.
- **Persisted state & invariants:** `ExtendedSystemsState.automationAssets` (`automation-assets.ts#AutomationAssetStateCollection`); `assertLeverageState` in `src/farmbench/engine/state/invariants-extra.ts` caps the collection at `MAX_AUTOMATION_ASSETS = 20` and validates `conditionPct ∈ [0,100]`. `runTick` (`src/farmbench/engine/tick.ts#runTick`) carries the state forward to the next phase/year.
- **Ledger/NAV settlement:** capital debits `equipment`/credits `cash` once (`buyAutomationAsset`); annual maintenance debits `utilities`/credits `cash` once per year (`chargeAutomationAnnualMaintenance`); service debits `equipment`/credits `cash` (`serviceAutomationAsset`); `src/farmbench/engine/scoring.ts#automationCapitalCents` marks capital to condition in the separate `automationAssets` NAV bucket.

## Asset-specific mutation

multiplies every targeted herd's `manureKg` by 0.6 (floored at 0). Note code: `AUTOMATION_SCRAPING_DONE`. 

## Economics reconciliation

4,000,000c capital + 240,000c/yr service + power vs 1 h/day saved (booked only as 0.25 h/day still-required cost; net 0.75 h/day feeds capacity reserve, not cash) and a 40% manure removal.

## Findings referenced

F-01,F-02,F-03,F-04. See `findings-and-fixes.md` for exact fix and regression scenarios.

## Conclusion

NAV and durability are source-verified; resale is missing as an agent action.
