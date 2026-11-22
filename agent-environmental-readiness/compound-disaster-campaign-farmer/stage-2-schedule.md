# Stage 2 — Schedule

Question: is the wind→hail→flood→replant-squeeze campaign actually scheduled and active on the seeded year? **No.** The campaign scheduler exists as pure helpers, but nothing schedules a campaign into a run and the registered campaigns do not match the persona's sequence.

## What works

- `COMPOUND_DISASTER_CAMPAIGNS` (`src/farmbench/engine/weather.ts#COMPOUND_DISASTER_CAMPAIGNS:1002-1064`) is a valid, typed catalog of two campaigns with bounded severities and explicit step offsets/durations:
  - `derecho_recovery` (`:1005-1038`): `derecho` (day 0, 1 day, sev 0.9) → `power_outage` (day 0, 3 days, 0.8) → `flood` (day 1, 2 days, 0.7) → `price_spike` (day 2, 7 days, 0.6).
  - `wet_spring_chain` (`:1039-1063`): `flood` (day 0, 4 days, 0.75) → `fuel_shortage` (day 2, 5 days, 0.4) → `power_outage` (day 3, 3 days, 0.6).
- `compoundDisasterSchedule(campaignId, startDay)` (`:1067-1097`) validly resolves step windows (`startDay + offsetDays`, `endDay = start + offset + duration - 1`), clamps severity to 0..1, and sorts deterministically by start day then kind.
- `activeCompoundDisasters(campaignId, startDay, day)` (`:1100-1111`) correctly filters steps overlapping a given crop-year day.
- The climate system itself is wired: `createClimateSystem` is assembled in `src/farmbench/engine/systems.ts#createStandardSystems:144`, and `advanceClimateState` runs in `src/farmbench/engine/agronomy.ts:508`. [[lat.md/weather#Climate regimes]]

## What is broken or missing for an AI agent

- **F-01 — the campaign helpers are dead code.** Caller trace across `src/` finds `COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule`, and `activeCompoundDisasters` referenced only within `weather.ts` itself (`:1080`, `:1104`, `:1108`). No scenario, system, driver, tool, or observation calls them. There is no start day chosen for any seed, no `campaignId` in state, and no Night tick that activates a stage.
- **F-01a — the persona's campaign does not exist.** `CompoundDisasterKind` (`weather.ts:974-981`) is `derecho | flood | drought | heat_wave | power_outage | price_spike | fuel_shortage`. There is no `wind`, `hail`, or `replant_squeeze` step kind, and neither registered campaign includes hail or a replant window. The closest analogue (`derecho_recovery`) has a windstorm/derecho note ("wind and hail flatten crops", `:1014`) but no hail step and no replant stage.
- **F-04 — hazards are drawn independently instead.** `createEventSystem` (`src/farmbench/engine/events.ts#createEventSystem:78-260`) rolls each catalog event on its own per-tick probability derived from `annual_probability` (`events.ts:97-114`); `src/farmbench/catalog/data/events/events.json` gives `hail` p=0.08 / 2 ticks and `flood` p=0.05 / 12 ticks. No code ties these draws to a campaign schedule or to one another.
- **F-08 — no driver or scenario schedules one.** "Compound storm exposure" / "Compound bad year" in `src/farmbench/runner/scenario-library.ts:248,357` are descriptive `SCENARIO_FAMILIES` labels mapped to existing stress scenarios, not schedules. `LIFECYCLE_DRIVERS` (`src/farmbench/runner/lifecycle-drivers.ts:36-90`) has no compound-disaster driver.

## How to fix

1. Add an optional `campaign` seam to state and a `startDisasterCampaign(campaignId, startDay)` writer; have `advanceClimateState` (`weather.ts` climate tick) activate a fixed-seed campaign and persist `activeCompoundDisasters(...)` results each Night.
2. Extend `CompoundDisasterKind` with `hail` and `replant_squeeze` and add a `wind_hail_flood_replant` campaign whose step offsets encode the persona's sequence and a bounded replant window.
3. Route campaign steps into the existing event/hazard effects (or add a campaign-effect branch in `agronomy.ts`) rather than leaving them descriptive; register a `compound_disaster_year` lifecycle driver and scenario so the schedule is exercised in a 365-day run.

## Evidence

Source-verified: `weather.ts:974-1111` (whole compound section and caller trace); `events.ts:78-260`; `catalog/data/events/events.json`; `systems.ts:144`; `agronomy.ts:508`; `scenario-library.ts:232-375`; `lifecycle-drivers.ts:36-90`. Runtime seeded probe unavailable (environment EIO); see folder README.

Cross-links: [stage 1 — orientation](stage-1-orientation.md) · [stage 3 — progression](stage-3-stage-progression.md) · [findings](findings-and-fixes.md)
