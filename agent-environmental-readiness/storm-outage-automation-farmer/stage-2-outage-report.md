# Stage 2 — Outage report

The pivotal question: can the agent report a bounded grid outage, and do storms actually produce one? **The tool is real and bounded; the storm link is absent.** `report_grid_outage` mutates real power state, but the only automatic outage is a seeded random event independent of weather, and the compound-disaster outage steps never call it.

## What works

- `report_grid_outage` (`src/farmbench/tools/registry/operations.ts:688-710`, phase `*`) reads `days` from `input['days']` and calls `reportGridOutage(state, days)`. On success it returns `data.days` and `data.powerAvailable = powerAvailable(result.state)` (`:701-706`). The fallback schema is `['action','days']`, so a typed caller can supply `days` (verified in `input-schema-fallbacks.json`).
- `reportGridOutage` (`src/farmbench/engine/power-system.ts:51-77`) enforces `MAX_OUTAGE_DAYS = 30` (`:26`) with a safe-integer/1..30 check (`:57-59`) and writes a new `PowerState` with `gridUp:false`, preserved generator fields, and `outageDaysRemaining: days` (`:60-76`). This is real state mutation, not a notice.
- An automatic outage does occur in long runs: `events.ts#createEventSystem`'s wrapper (`src/farmbench/engine/events.ts:249-287`) runs on Night ticks (`:254`), draws a seeded outage day (`:257-261`) and a 25% annual roll (`:262-265`, `GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25` at `:23`), then calls `reportGridOutage(next, GRID_OUTAGE_DAYS)` (`:266`, `GRID_OUTAGE_DAYS = 3` at `:26`) and emits a `GRID_OUTAGE_REPORTED` notice (`:268-284`). The `events` system is included when the catalog supplies `events` (`systems.ts:124,145-146`; `dispatcher.ts:395`; `catalog/loader.ts:84`), and canonical order places it before `scheduler` (`tick.ts:18-35`), so the same Night sees the outage.

## What is broken or missing for an AI agent

- **F-01 — storms never cause outages.** `reportGridOutage` is called from exactly one production site: `events.ts:266`. The seeded day is `uniform(seed,'events',yearIndex,'grid-outage-day',0)*365` (`:257-261`) — uniform and uncorrelated with weather, storms, wind, derecho or hail. No storm/derecho/flood event path calls it. [[lat.md/weather#Climate regimes]] describes storms and compound campaigns as if they interact with power, but the only link is this independent random event.
- **The manual tool is unverified and free.** `report_grid_outage` is phase `*` with no cost, no evidence requirement, and no link to a real storm; an agent can declare a 30-day outage at will. It models the *consequence* of a report but not the *cause*.
- **F-07 — campaign outage steps are dead data.** `COMPOUND_DISASTER_CAMPAIGNS` (`src/farmbench/engine/weather.ts:1002-1064`) contains `power_outage` steps (`derecho_recovery` at `:1017-1022`; `wet_spring_chain` at `:1056-1061`) with `durationDays` and `severity`, but `compoundDisasterSchedule` (`:1067-1097`) and `activeCompoundDisasters` (`:1100-1111`) have no production callers; only `weather.ts` itself references them. No tool registers a campaign start or reads active steps, so a campaign never becomes grid state. [[lat.md/weather#Climate regimes]]
- **F-02 — no incident is opened by the outage.** The `GRID_OUTAGE_REPORTED` notice (`events.ts:280-283`) recommends `buy_automation` and `refuel_generator`, but never opens the `power_outage` incident in `INCIDENT_PLAYBOOKS`. See [stage 5](stage-5-compound-disaster.md).

## How to fix

1. Wire storms to outages: in the weather/event tick, when a storm/derecho/hail event of sufficient severity is active, call `reportGridOutage(state, boundedDays)` and record the causal event id. Keep the seeded random event only as a background baseline.
2. Wire `activeCompoundDisasters` into a tick system that maps an active `power_outage` step to `reportGridOutage(state, Math.ceil(durationDays))` and a recovery deadline; expose a `get_compound_disaster_status` read tool and a campaign-start action.
3. Add an evidence field (storm event id) to `report_grid_outage` so manual reports are distinguishable from engine-reported ones, and gate absurd `days` values behind a documented override.

## Evidence

`operations.ts:688-710`; `power-system.ts:26,51-77`; `events.ts:23-26,249-287`; `weather.ts:1002-1111`; `systems.ts:119-147`; `dispatcher.ts:395`; `tick.ts:18-35`; `input-schema-fallbacks.json`. Runtime probe unavailable (environment EIO), see folder README.
