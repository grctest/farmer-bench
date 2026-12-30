# Orientation

## Scope

`get_power_status`, `get_machinery_status`; does the agent see grid state, fuel, and automation rules?

## What works

- `get_power_status` (operations order 80, phase `*`) and `get_machinery_status` are registered in
  `src/farmbench/tools/registry/operations.ts` / `machinery.ts`.
- `get_power_status` publishes grid state (`power.gridUp`, `cause`, `outageDaysRemaining`), generator
  capacity/fuel, transfer-switch condition, `lowReserveAlert`, `available`, the export quote and the
  `gridOutageHazard` background roll. `get_automation_status` (operations order 78) publishes rules,
  installed assets, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup` and `service`.
- `buildObservation` projects `infrastructure.power` from `power-system` and
  `observe-views.ts#projectInfrastructureView`, including `pausedAutomation`, `criticalLoads`,
  `generatorReserveHours`, `maxOutageDays` and `reportAgainExtends`.
- Runtime probe (seed 1): before any outage `get_power_status` returned `power: null`,
  `available: true`; after `report_grid_outage` it returned `available: false`,
  `power.gridUp: false`, `outageDaysRemaining: 3`, and `get_observation` returned
  `infrastructure.power.gridUp: false`, `pausedAutomation: [{assetId: "AUTO-ASSET-1",
  reason: "power_unavailable"}]` and `criticalLoads[].powered: false`, plus a high-severity
  `power:outage` alert naming `get_power_status`. (`runtime-probed`)

## What is broken or missing for an AI agent

- The default farm has no power seam, so `get_power_status` returns `power: null` until a generator
  is bought or an outage is reported. That is additive by design but easy to read as "no power state
  exists"; no explicit `"no power seam; grid assumed up"` message is attached. (`source-verified`)
- `get_machinery_status` does not carry power or automation state; the agent must know to call
  `get_automation_status` (which is not named in the prompt) or read `get_observation`. (`source-verified`)
- The power tool names (`get_power_status`, `report_grid_outage`, `get_automation_status`,
  `refuel_generator`) are absent from `lat.md/tool-catalog.md` and `lat.md/tool-plumbing.md`; the seam
  is documented only indirectly in `lat.md/land-water.md#Farm utilities` and
  `lat.md/machinery-labor.md#Automation and energy entities`. (`source-verified`, Low F-09)

## Fix

- Keep the additive `power: null` contract, but add an explicit `note`/`assumedUp: true` field on the
  no-seam response so an agent does not conclude the feature is missing.
- Add the power/automation tool names to the operations group in `lat.md/tool-catalog.md`.
