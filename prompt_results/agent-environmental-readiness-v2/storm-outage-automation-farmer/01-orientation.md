# Stage 1 - Orientation

Question: does the agent see grid state, fuel and automation rules before acting?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **`get_power_status`** (`src/farmbench/tools/registry/operations.ts:877-960`, phase `*`) publishes the whole power picture: `power` seam, `available`, `generatorKw`, `generatorFuelL`, `autoTransfer`, `installedSwitchConditionPct`, `lowReserveNights`/`lowReserveAlert`, `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay`, an `outageHazard` block (background annual probability 0.25 and 3-day default), `lastNightExecutions`, and a `standaloneSurplus` quote for a hypothetical `generatedKwh`.
- **`get_automation_status`** (`src/farmbench/tools/registry/operations.ts:779-830`) lists standing rules and serviced assets; `set_automation` (`:387`) creates them.
- **Paused assets are named.** `pausedAutomationAssetsForState` (`src/farmbench/engine/automation-assets.ts:316-330`) lists exactly which serviced automation an insufficient backup pauses, and the low-reserve alert names `refuel_generator` (`src/farmbench/engine/power-system.ts:816-839`).
- **The observation carries the power state.** `buildObservation` projects power/automation alerts and the `automation` block, and `lat.md/land-water.md:73-83` documents the seam as the durable farm utility surface.
- **The machinery side** is available through `get_machinery_status` for generator/automation assets, with service-due and condition data from `AutomationAssetServiceInfo` (`src/farmbench/engine/automation-assets.ts:644-680`).

## What is broken or missing

1. **The readout is current-state only.** Nothing reports season-to-date outage nights, fuel spent, skipped executions or carried load over the year; `lastNightExecutions` is just the latest night (`src/farmbench/tools/registry/operations.ts:923-931`; `src/farmbench/engine/automation.ts:812-825`). An agent cannot see how much continuity it has actually delivered (SOA-02).
2. **`enablingTool: 'settle_power_export'` on the whole status payload** is misleading when the actionable item is refuel, buy automation or report an outage (`operations.ts:931`).
3. **No forecast of outage likelihood beyond a flat annual probability.** `outageHazard` is a constant background roll, not the storm campaign that may be armed (`operations.ts:923-928`).

## Fixes

- Add a bounded per-year continuity ledger to state (outage nights, generator nights carried, litres burned, rules skipped by reason) and publish it in `get_power_status`.
- Make `enablingTool` per-field (refuel for the reserve alert, buy_automation for load over backup, report_grid_outage for the manual path).
- Include the armed disaster campaign and its outage steps in the outage-hazard readout when one is active.
