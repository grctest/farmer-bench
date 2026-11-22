# Stage 1 — Orientation

The opening question: can the agent see grid state, generator fuel, and standing automation rules before it commits to a storm-continuity plan? **Partly.** `get_power_status` is live and returns the real power record; `get_machinery_status` and `get_automation_status` expose machines and purchased assets. But the compact observation contains no grid or fuel view, no read tool returns the actual standing rules, and there is no storm/outage-campaign briefing.

## What works

- `get_power_status` (`src/farmbench/tools/registry/operations.ts:715-729`, phase `*`) returns `data.power = state.extendedSystems?.power ?? null` and `data.available = powerAvailable(state)`. The power record is the real `PowerState` (`src/farmbench/engine/power-system.ts:10-16`): `gridUp`, `generatorKw`, `generatorFuelL`, `autoTransfer`, `outageDaysRemaining`. Its fallback schema is `['action']`, so a read call needs no arguments (`src/farmbench/tools/input-schema-fallbacks.ts:11-13`; `input-schema-fallbacks.json`).
- `get_automation_status` (`operations.ts:669-682`, phase `*`) returns installed `automationAssets.assets` and the full `AUTOMATION_ASSET_PROFILES` table. `AUTOMATION_ASSET_PROFILES.generator_auto_transfer` publishes 20 kW, 200 L reserve, $28,000 capital, $1,600 annual maintenance (`src/farmbench/engine/automation-assets.ts:133-145`).
- `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts#get_machinery_status`) returns the fleet with condition, hours, service-due, grounding and machine-fuel fields. (This file was unreadable in the audit environment due to injected EIO; tool identity and surface are corroborated by committed audits at `agent-readiness-v3/combine-settings-farmer/README.md:22` and `agent-readiness/custom-hire-operator-farmer/01-orientation.md:15`.)
- The dispatcher assembles every tool through `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`), and the operations domain is spread into it. `report_grid_outage`, `get_power_status`, `set_automation`, `buy_automation` and `service_automation` are all registered in `operations.ts` (`:285,612,643,669,688,715`).
- A power-loss deadline is published when a seam exists: `observe.ts:1883-1898` pushes `power_outage_end` with `enablingTool: 'get_power_status'`, so an agent reading its observation is at least pointed at the right read tool during an outage. [[lat.md/tools#Agent tools#Observations]]

## What is broken or missing for an AI agent

- **F-05 — no power/fuel in the compact observation.** `Observation` (`src/farmbench/engine/observe.ts:444`) has no grid/fuel field; the only power-derived entries are the two deadlines at `:1883-1909`. `buildObservation`'s alert assembly has no power or automation-skip alert. An agent that only reads `get_observation` cannot tell that the grid is down, how much fuel remains, or that a rule was skipped — it must issue a separate `get_power_status` call. [[lat.md/land-water#Farm utilities]]
- **No read tool for standing rules.** `get_automation_status` returns only assets + profiles (`operations.ts:675-682`); it never returns `state.automation.rules`. `buildObservation` contains no automation key. The agent can set rules with `set_automation` (`operations.ts:285-373`) but cannot read back a rule's `kind`, `fieldId`, `triggerPct`, `amount` or `enabled` flag through any tool. [[lat.md/scheduler#Work scheduling#Standing night automations]]
- **No storm/outage campaign briefing.** `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`) exposes the active climate regime, bounded history and catalog definition ([[lat.md/weather#Climate regimes]]), but nothing surfaces `COMPOUND_DISASTER_CAMPAIGNS` or a storm forecast tied to power. The persona cannot see an approaching storm-outage window to prepare for.
- **Misleading enablement on the low-fuel deadline.** `observe.ts:1899-1907` publishes `generator_refuel` with `enablingTool: 'refuel'`; `refuel` is a *machine* fuel tool, not a generator-fuel action (see [stage 3](stage-3-fuel-burn.md)).

## How to fix

1. Add `power` (grid/fuel/outage fields) and `automation` (rules summary + assets) to `Observation` and populate them in `buildObservation` (`observe.ts:444,1883-1909`).
2. Add a `get_automation_status` field `rules: state.automation?.rules ?? []` (`operations.ts:675-682`) so standing rules are readable.
3. Surface a `storm_outage_watch` alert from `compoundDisasterSchedule` (once that helper is wired) with `enablingTool: 'report_grid_outage'` / `'buy_automation'`.
4. Change the `generator_refuel` deadline's `enablingTool` to the real refuel tool added in F-04 (not `refuel`).

## Evidence

`operations.ts:285-373,669-682,715-729`; `power-system.ts:10-16,28-48`; `automation-assets.ts:133-145`; `observe.ts:444,1883-1909`; `input-schema-fallbacks.ts:11-13` + `input-schema-fallbacks.json`; `calendar.ts:6,8`; `tick.ts:18-35`. Runtime probe unavailable (environment EIO), see folder README.
