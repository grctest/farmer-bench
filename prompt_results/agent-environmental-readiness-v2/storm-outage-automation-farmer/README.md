# Storm-outage automation farmer — agentic readiness audit (v2)

## Verdict

**Core continuity loop works; compound-campaign outage wiring and profit evidence are incomplete.** Grid outages are bounded and modelled, generators burn fuel and post a ledger cost nightly, standing automation rules and assets skip with explicit `power_unavailable` execution reasons, and power restores when the outage expires. Two gaps: a `power_outage` compound-campaign step opens an incident but does **not** take the grid down (only storm-family event ids do), and the committed profit lens is a 1-day power/NAV proxy rather than a 365-day continuity run.

Method: docs first (root `README.md`, non-test `lat.md/`), then direct source reads. One read-only probe of pure power helpers was run with Node's TS stripper; no live provider was invoked and nothing outside this folder was modified. Claims are labelled **source-verified** / **runtime-probed**.

## Lens

Storm-driven grid outages only: do storms cut power and stop automation with real fuel costs, or are they notices? Out of scope: crop agronomy, livestock, energy sales except where a power decision changes them.

## Key design docs

- `lat.md/land-water.md#Farm utilities` — generator/transfer, `powerAvailable`, `reportGridOutage`, `advancePowerNight`.
- `lat.md/weather.md#Climate regimes` — compound campaigns and Night automation.
- `lat.md/cli-and-operations.md` — operations tooling and Night controls.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — power/automation groups and fallback schemas.

## Key source symbols (verified present)

- `src/farmbench/engine/power-system.ts#powerAvailable` (`:155`), `#reportGridOutage` (`:167`), `#advancePowerNight` (`:232`), `#MAX_OUTAGE_DAYS` (`:103`, 30), `#generatorUsable` (`:124`), `#stormOutageDays` (`:293`), `#reportStormGridOutage` (`:309`).
- `src/farmbench/engine/automation.ts#runNightAutomations` (`:374`; power skips `:445-462`, `:545-560`, `:599-614`; `advancePowerNight` `:638`).
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (`:1844`, night call `:1858`); included by `src/farmbench/engine/systems.ts:174`.
- `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS` (`:37`), re-exported from `src/farmbench/engine/weather.ts:1649-1656`.
- `src/farmbench/engine/events.ts#createEventSystem` (`:290`), `#STORM_OUTAGE_EVENT_IDS` (`:65`), `#armDisasterCampaign` (`:223`), `#CAMPAIGN_STEP_EVENT_IDS` (`:277`).
- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` (`:29`; `power_outage` `:77-93`).
- `src/farmbench/tools/registry/operations.ts` — `report_grid_outage` order 79 (`:966`), `get_power_status` order 80 (`:993`).
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#powerLens` (`:522`), lens entry (`:933-939`).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Outage report](stage-2-outage-report.md)
3. [Fuel burn](stage-3-fuel-burn.md)
4. [Automation skip](stage-4-automation-skip.md)
5. [Compound disaster](stage-5-compound-disaster.md)
6. [Recovery](stage-6-recovery.md)
7. [Profit](stage-7-profit.md)

## What works

- Both power tools are registered phase-`*` with closed schemas; `get_power_status` publishes grid state, fuel, transfer switch, low-reserve alert and available automation.
- Storm-family events auto-report bounded grid outages (`reportStormGridOutage`), open `power_outage` incidents and emit notices.
- Every standing rule/asset path checks `powerAvailable` (and backup load capacity) before execution, emitting `POWER_UNAVAILABLE` notices; `advancePowerNight` runs after rule evaluation so all down nights are seen.
- Fuel is burned with a load-based draw and posted to `utilities`/`cash` (`power-system.ts:203-280`).

## What is broken / missing

- **High:** `power_outage` campaign steps map to event id `power_outage` (`events.ts:277-287,376-402`) which is **not** in `STORM_OUTAGE_EVENT_IDS` (`events.ts:65-71`), so a storm campaign's outage step opens a 12k/day incident without cutting the grid.
- **High:** profit lens is a 1-day power/NAV proxy (`lifecycle-drivers-environmental.ts:933-939`).
- **Low:** two independent outage authorities (catalog 0.20 and a hardcoded 0.25 background roll, `events.ts:58-62,656-667`) make the realized outage rate undocumented.

Full ranking and fixes: [findings-and-fixes.md](findings-and-fixes.md).
