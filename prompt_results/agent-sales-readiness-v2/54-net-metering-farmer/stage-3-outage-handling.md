# Stage 3 - Outage handling

Persona move: "a storm just took the grid down; report it, ride it out, and see what it costs me."

Docs consulted: `lat.md/land-water.md#Farm utilities`, `lat.md/environmental-systems.md#Environmental readiness integration`, `lat.md/events-markets.md#Events`, `lat.md/finance-night.md#Lending and covenants`.

## What works

- `reportGridOutage` (`src/farmbench/engine/power-system.ts`, `:246-325`) is a real mutation: it validates `days` as a safe integer in 1..`MAX_OUTAGE_DAYS` (30), refuses a second report with `ALREADY_OUT` unless `extend` (`:275-286`), normalizes `cause` against a known set (`:287-302`), creates the power seam when absent (`:306-325`) and re-applies the optional availability bucket. The `report_grid_outage` tool (`src/farmbench/tools/registry/operations.ts`, `:930-971`) exposes it in every phase.
- Outages are also engine-driven: storm/derecho/hail/blizzard events call `reportStormGridOutage`/`reportGridOutage` (`src/farmbench/engine/events.ts`, `:1144-1176`), and an independent seeded background roll uses `GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25` and `GRID_OUTAGE_DAYS = 3` (`:93-97`, `:1246-1256`).
- `advancePowerNight` (`src/farmbench/engine/power-system.ts`, `:361-434`) is called on every Night by `runNightAutomations` (`src/farmbench/engine/automation.ts`, `:859`; wired from `src/farmbench/engine/scheduler/index.ts`, `:2309`). It decrements the outage, clears the cause when finished, and when a usable generator carries the outage it burns fuel and posts a balanced `utilities`/`cash` entry (`:370-391`), then emits `OUTAGE_FUEL_EXHAUSTED` naming `refuel_generator` (`:401-423`).
- Economic consequences are real through the gates in stage 2: paused automation, fewer powered security controls (higher realized theft loss), warm vaccine fridge. The opt-in NAV bucket prices availability when enabled.

## What is broken or missing

1. **`report_grid_outage` itself posts nothing.** It is pure state (plus the optional NAV bucket). That is acceptable for a report, but an agent can report an outage for free and extend it up to 30 days with no cost except generator fuel - there is no reliability charge, no incident, and no penalty.
2. **The outage is NAV-neutral in default runs.** See F54-M4: bucket opt-in off, factor absent -> 0 cents. Only lost automation/theft/fridge effects move value, and those need automation assets to exist.
3. **No irrigation consequence** (stage 2): pumping continues and posts electricity cost during an outage.
4. **Generator fuel burn ignores the load.** `generatorBurnForNight` is `max(1, generatorKw * 0.05)` (`:332-338`) - capacity-based - while `generatorReserveHoursForState` divides fuel by the installed load (`:173-179`). The two readouts use different denominators (F54-L1).
5. **The storm notice points at the wrong recovery tool.** `NOTICE_TOOL_BY_CODE.STORM_GRID_OUTAGE` is `'report_grid_outage'` (`src/farmbench/engine/observe-alerts.ts`, `:4467`), but the event already reported the outage; a repeat returns `PRECONDITION_FAILED` (mapped from `ALREADY_OUT`, `operations.ts`, `:962-968`). The useful tools are `get_power_status` and `refuel_generator`.
6. **Two independent outage draws are disclosed as one hazard in the design docs.** `lat.md/events-markets.md` and `lat.md/weather.md` publish the catalog grid-outage event at 0.20, while `events.ts` adds a separate 0.25 background roll; only `get_power_status`'s `outageHazard` note mentions the second draw (`operations.ts`, `:1022-1027`).

## Fix

- If an agent-reported outage should cost something, post a reliability/standby charge or open a power incident; otherwise document that reporting is free and only fuel/lost work price it.
- Fix the enabling-tool map: `STORM_GRID_OUTAGE -> 'get_power_status'` (or `refuel_generator` when a generator exists).
- Use one denominator for burn and reserve (`generatorNightFuelLitres` in both) so reserve hours reconcile to nights of autonomy.
- Fold the background roll and the catalog event into one published annual probability, or label the combined hazard in the design docs.

## Evidence summary

- Works: `power-system.ts#reportGridOutage` -> `operations.ts#report_grid_outage`; `power-system.ts#advancePowerNight` -> `automation.ts#runNightAutomations` -> `scheduler/index.ts#createSchedulerSystem`; `events.ts` outage callers.
- Gap: no cash in `reportGridOutage`; NAV bucket opt-in; no irrigation effect; wrong recovery hint; split probability authority.
