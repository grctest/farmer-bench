# Stage 2 — Outage report

Question: can the agent report an outage, and is it bounded and modelled?

## Design intent

`lat.md/land-water.md#Farm utilities` says `reportGridOutage` models a bounded outage that burns fuel nightly and stops automation until supply returns.

## What works (source-verified + runtime-probed)

- `src/farmbench/tools/registry/operations.ts#report_grid_outage` (order 79, phase `*`, `:966-992`) takes `days`, calls `reportGridOutage` and returns `powerAvailable` on success. The fallback schema is `['action','days']` (`input-schema-fallbacks.json:tools.report_grid_outage`), so native callers can express the bound.
- `src/farmbench/engine/power-system.ts#reportGridOutage` (`:167-196`) requires a safe integer `1 <= days <= MAX_OUTAGE_DAYS` (`:174`, `MAX_OUTAGE_DAYS = 30` at `:103`), sets `gridUp: false`, `outageDaysRemaining: days` and preserves generator/transfer fields (`:177-195`).
- Storm events also report outages: `src/farmbench/engine/events.ts#STORM_OUTAGE_EVENT_IDS` (`:65-71`) lists `storm`, `derecho`, `hail`, `blizzard`, `winter_storm`; triggered events call `reportStormGridOutage` (`:582-608`), which derives `1..ceil(severity*4)` days bounded at 30 (`power-system.ts:293-319`). **Runtime-probed:** `stormOutageDays('storm', 1) = 4`, `MAX_OUTAGE_DAYS = 30`.
- A separate seeded background roll at night reports `GRID_OUTAGE_DAYS = 3` on a random day with `GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25` (`events.ts:58-62,656-667`).

## What is broken / missing for an AI agent

- Two outage authorities coexist: catalog event `power_outage` has `annual_probability: 0.2` (`catalog/data/events/events.json:302-308`) while the background roll is a separate hardcoded 0.25. Realized annual outage frequency is therefore higher than either number and is not published.
- `report_grid_outage` returns `powerAvailable` but not `outageDaysRemaining` or the expected fuel bill; the agent must call `get_power_status` again.

## How to fix

- Make the background roll read the catalog probability (or document it as an explicit second hazard) and publish one combined `annualOutageProbability` in `get_power_status`.
- Include `outageDaysRemaining` and `estimatedGeneratorLitres` in the report result.
