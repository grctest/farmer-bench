# Stage 08: Interaction with the enterprise it serves

Entity: `auto_scraper` (Auto scraper). Run a control Night with no asset/power/input (source-only) and confirm named downstream reads consume the persisted delta.

Overall verdict for this audit: **Partially functional** (technical support partial; economics not verifiable by source-only audit). Runtime probes: **none executed** — all claims below are source-verified from the current tree.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Control Night is a no-op for the effect | source-verified | `automation.ts#runNightAutomations` rule loop | PASS — no rule/asset means no effect call |
| Named downstream read | source-verified | effect + settlement seams | See downstream note below |
| Failed/unpowered asset does not silently serve | source-verified | `automation.ts` `no_execution_seam` / `power_unavailable` notices | PASS — enterprise stays unserved and the agent is told why |
| Caller-forged labels ignored | source-verified | `buyAutomationAsset`, `applyAutomationEffect` | PASS — scale and effect scope derive from state |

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

Control and downstream behaviour are source-verified; no runtime Night was executed by this audit.
