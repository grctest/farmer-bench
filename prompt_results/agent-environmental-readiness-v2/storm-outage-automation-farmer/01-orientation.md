# Stage 1 — Orientation

Question: does the agent see grid state, fuel and automation rules?

## What works

- **source-verified** `get_power_status` is registered in
  `src/farmbench/tools/registry/operations.ts` (order 134-ish, action `get_power_status`) and
  projects `extendedSystems.power`: `gridUp`, `outageDaysRemaining`, `cause`, `generatorKw`,
  `generatorFuelL`, `autoTransfer`, `availabilityFactor` when enabled.
- **source-verified** `generatorReserveHoursForState` reports fuel/load hours, and
  `pausedAutomationAssetsForState` (`automation-assets.ts`, cited in lat.md `land-water#Farm
  utilities`) lists exactly which serviced automation the outage pauses.
- **source-verified** `get_machinery_status` reads the fleet's serviceability, which is the
  other half of a storm response (machines grounded/out of service after wind).

## Gaps

- The status read has no "next restore day" or "fuel runs out on day N" projection; the
  agent must compute `fuel / burn` itself.
- Automation rules are read through `get_automation_status`, a separate tool; no single
  storm dashboard joins power, rules and incidents.

## Fix

- `src/farmbench/tools/registry/operations.ts` (`get_power_status`): add
  `projectedFuelExhaustionDay` and `pausedRuleIds` from the existing helpers.
