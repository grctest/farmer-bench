# Storm-outage automation farmer — agentic readiness audit (v2, original re-analysis)

## Verdict

**Partially ready.** The power seam is real and storm-linked: `reportStormGridOutage` takes the grid down from `hail`/`winter_storm`/`derecho`/`blizzard`/`storm` events, `advancePowerNight` burns load-based fuel and posts the cash cost, `runNightAutomations` genuinely skips rules/assets with `power_unavailable` notices, and `report_grid_outage`/`get_power_status`/`refuel_generator` are exposed with schemas. The off-by-one skip and missing refuel tool flagged previously are fixed. **Core remaining gap: derecho/blizzard outage steps only exist inside compound campaigns that no public tool or CLI flag can arm (catalog probability 0), and there is no continuity NAV bucket or fixed-seed driver that rewards keeping systems up.** A read-only seed-1 year probe produced no outage at all (storm rolls did not land).

Method: design docs first, then current-source caller/dispatcher/schema/observation tracing plus a read-only 1460-tick seed-1 probe. No live provider or source changes.

## Lens

Storm-driven grid outages: do storms truly cut power and stop standing Night automation, or are they notices only? Out of scope: crop agronomy, livestock, energy sales except where a power decision changes them.

## Key design docs

- `lat.md/land-water.md#Farm utilities`, `lat.md/weather.md#Climate regimes`, `lat.md/cli-and-operations.md`,
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/simulation.md#Phase clock`, `lat.md/tools.md#Observations`, `lat.md/machinery-labor.md`.

## Key source symbols

- `src/farmbench/engine/power-system.ts#powerAvailable` (`:95`), `#reportGridOutage` (`:106`), `#advancePowerNight` (`:170`), `#reportStormGridOutage` (`:248`), `#MAX_OUTAGE_DAYS` (`:51`), `#settlePowerExport` (`:358`), `#lowGeneratorReserveAlert` (`:459`).
- `src/farmbench/engine/automation.ts#runNightAutomations` (`:127`; skip `:194-220`, `:289-304`, `:332-347`, advance `:369-371`).
- `src/farmbench/engine/events.ts#createEventSystem` (`:231`; outage `:504-530`, baseline `:571-599`, campaign `:315-346`).
- `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS` (`:36`).
- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` (`:29`, `power_outage:77-93`).
- `src/farmbench/tools/registry/operations.ts:701-746` (`report_grid_outage`, `get_power_status`), `tools/registry/infrastructure.ts:440-505` (`refuel_generator`).
- `src/farmbench/engine/observe.ts#buildObservation` (`infrastructure.power` `:957-962`), `observe-alerts.ts:911-920`.
- `src/farmbench/tools/input-schema-fallbacks.json` (keys `report_grid_outage`, `get_power_status`, `refuel_generator`).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Outage report](stage-2-outage-report.md)
3. [Fuel burn](stage-3-fuel-burn.md)
4. [Automation skip](stage-4-automation-skip.md)
5. [Compound disaster](stage-5-compound-disaster.md)
6. [Recovery](stage-6-recovery.md)
7. [Profit](stage-7-profit.md)

## What works

- `get_power_status` and `report_grid_outage` are registered and schema-backed; `get_power_status` returns `power` and `available: powerAvailable(state)`.
- `reportStormGridOutage` derives 1-4 outage days from event severity and persists `cause`; storms auto-open `power_outage` incidents through `INCIDENT_PLAYBOOKS.power_outage`.
- `advancePowerNight` is called inside `runNightAutomations` at `automation.ts:371` **after** rule evaluation, so every reported night is seen as down (off-by-one fixed); it burns fuel, posts `utilities`/`cash`, and restores the grid at zero.
- Standing rules and powered assets skip with `power_unavailable` notices; low generator reserve publishes a `refuel_generator` alert.

## What is broken / missing

- **High:** `derecho`, `blizzard`, `storm`, `wind`, `power_outage` have catalog probability 0; their outage steps only fire when a campaign is armed via `startDisasterCampaign`, which has no public tool/CLI flag. Only `hail` (0.08) and `winter_storm` (0.12) and a 25% baseline roll can cut power in an ordinary run.
- **Medium:** no continuity NAV bucket or payoff; `scoring.ts` has no power/generator bucket (the `computeAvailabilityFactor` at `:662-677` exists but only feeds a readiness factor, not NAV cash).
- **Medium:** recovery is mechanical with no explicit notice/event and no fuel reconcilation readout; a seed-1 probe saw no outage at all, so profit consequences are unproven.
- **Low:** `get_automation_status` returns assets/profiles but not `state.automation.rules`, so an agent cannot read standing rules directly.

Full details: [findings-and-fixes.md](findings-and-fixes.md).
