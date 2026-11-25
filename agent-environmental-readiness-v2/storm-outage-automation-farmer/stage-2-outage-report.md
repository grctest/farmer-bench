# Stage 2 — Outage report

Question: can the agent report an outage, and is it bounded and modelled?

## Design intent

`lat.md/land-water.md#Farm utilities`: `reportGridOutage` models a bounded outage that burns fuel and stops automation until supply returns.

## What works

- `src/farmbench/engine/power-system.ts#MAX_OUTAGE_DAYS = 30` (`:51`); `#reportGridOutage` (`:106-134`) validates `1..30` and writes `gridUp:false`, `outageDaysRemaining`, `cause`; `powerAvailable` (`:95-103`) then depends on `generatorUsable` (`:53-69`) and installed load.
- Tool exposure: `src/farmbench/tools/registry/operations.ts:701-726` registers `report_grid_outage` (`phase '*'`), returns `days` and `powerAvailable` in data; schema fallback `['action','days']` (`input-schema-fallbacks.json`) so `days` is expressible.
- Storm-driven reporting: `src/farmbench/engine/events.ts:504-530` calls `reportStormGridOutage` for each storm event, persisting the event id as `cause` and emitting `STORM_GRID_OUTAGE` with a `refuel_generator` hint. `power-system.ts#stormOutageDays` (`:232-241`) scales 1-4 days by severity.
- Baseline roll: `events.ts:571-599` reports a 3-day outage on a seeded night with `GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25` (`:58`), with a deduplicated notice.

## What is broken / missing

- A manual `report_grid_outage` call is **unverified by weather or state**: any agent can declare an outage for up to 30 nights, which is a legitimate test/manual lever but means the tool is not itself a storm consequence — the storm link is in the event system.
- `reportStormGridOutage` overwrites an existing outage countdown rather than taking the max; a longer ongoing outage could be shortened by a weaker storm (`reportGridOutage:123-130` writes `days` unconditionally).
- Seed-1 read-only probe produced no outage at all (neither storms nor the 25% baseline roll landed on that seed), so the persona's fixed seed is non-consequential.

## How to fix

- Preserve the longer outage when a new event arrives (`outageDaysRemaining: Math.max(prior?.outageDaysRemaining ?? 0, days)`).
- Publish a fixed-seed storm-outage scenario in the reference artifact so seed 1 exercises the mechanic.
