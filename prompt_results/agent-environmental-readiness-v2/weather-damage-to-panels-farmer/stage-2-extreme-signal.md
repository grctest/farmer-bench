# Stage 2 — Extreme signal

Question: can hail, derecho and blizzard actually occur with real intensity?

## Design intent

`lat.md/events-markets.md#Events`: calibrated return intervals, impact bands and opt-in extreme packs for derecho, hail, blizzard etc. live in `CALIBRATED_EXTREMES`, with `extremeEnabled` gating heavier scenarios.

## What works

- `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` (`:282-356`) publishes all eight extremes including `derecho` (15-20y), `severe_hail` (3y) and `blizzard` (4y) with severity bands.
- `DEFAULT_ENABLED_EXTREME_PACK` (`:369-371`) enables every extreme, and `src/farmbench/engine/run-config.ts:287-288` stamps it by default — so the prior "no run-config field / dead table" finding is resolved.
- `src/farmbench/engine/events.ts#heatDomeArmedForYear` (`:183-193`) uses `extremeEnabled` + `extremeAnnualProbability` for heat dome; `createEventSystem:242-268` wires it. `get_extreme_outlook` in `src/farmbench/tools/registry/events.ts:95-143` exposes `enabled`, `armedThisYear`, `annualProbability` and severity midpoint.
- `hail` (0.08/yr) and `winter_storm` (0.12/yr) have positive catalog probability and therefore fire through the ordinary event roll (`events.ts:246-287`).

## What is broken / missing

- The calibrated return intervals for `derecho`, `severe_hail` and `blizzard` are **not used to roll those events**. Only `heat_dome` calls `extremeAnnualProbability` (`events.ts:247-253`); all other events use `catalog.events[].annual_probability`. `src/farmbench/catalog/data/events/events.json` gives `storm`, `derecho`, `blizzard`, `wind` and `power_outage` a probability of **0**, so they can only arrive through a compound campaign.
- A read-only seed-1 year tick (`createRun` + 1460 `endPhase` calls) produced **no storm event and no outage** — consistent with the 8%/12% annual rolls not landing on that seed. The persona's headline extremes are therefore scenario-dependent, not guaranteed in a fixed-seed year.
- `get_extreme_outlook` is hard-wired to `heat_dome` details (`registry/events.ts:103,110-137`) even when the caller passes another `eventId`; the returned `triggerTempC`/`hotDayStreak` would be misleading for `derecho`/`blizzard`.

## How to fix

- Drive `derecho`/`severe_hail`/`blizzard` rolls from `extremeAnnualProbability` (with `extremeEnabled`) the way `heat_dome` does, or publish a public `start_disaster_campaign`/`--scenario` selector so campaigns are reachable from the tool surface.
- Generalise `get_extreme_outlook` to return band data for the requested `eventId`, not only heat-dome fields.
- Publish a fixed-seed storm scenario in the reference artifact so seed 1 demonstrates the mechanic.
