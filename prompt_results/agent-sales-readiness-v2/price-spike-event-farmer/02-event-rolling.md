# 02 · Event rolling — does `createEventSystem` roll a seeded `price_spike` in a default run?

**Verdict: PASS (mechanism live) / occurrence unverified (not re-probed)** `[source-verified]`

## Live rolling path

`createEventSystem(catalog)` (`src/farmbench/engine/events.ts:747`) runs every
tick when assembled; assembly chain: `createSession` passes
`events: sessionRun.catalog.events` (`runner/dispatcher.ts:467`) →
`createStandardSystems` pushes `createEventSystem(options.events)` iff present
(`engine/systems.ts:160-162`) → `standardSystemNames` includes `'events'`
(`systems.ts:139`).

Per tick, for each catalog definition it draws
`uniform(seed,'events',day,coordinate(year,phase,'event',id),0) < pTick` where
`pTick = 1 − (1 − pYear)^(1/TICKS_PER_CROP_YEAR)` (`events.ts:766-806`).
For `price_spike`: `annual_probability 0.2`, `duration_ticks 1`, severity `low`
(`catalog/data/events/events.json:32-39`), so `pTick ≈ 1.53e-4` and
P(≥1 spike in a 365-day year) ≈ 20%, expected count 0.2/yr. **Whether seed 1
rolls one is not probed this run** (operator override) — the persona's edge
exists in only ~1 year in 5 at catalog parameters (F-03).

## Dead helper (F-04)

`rollEvents` (`events.ts:500-522`) — the 4-entry `EVENT_CATALOG` roller
(drought/frost/breakdown/price_spike) — has **no live caller** (grep: definition
+ public-barrel exports only). `createEventSystem` re-implements rolling inline
over the full catalog. The prompt's stage-2 symbol is thus the dead one; the
live one is correct. Also live: `stageForTick` via `stagedEventNotices`
(`events.ts:330-335`, called at :1230), `armCatalogEvent`/`armDisasterCampaign`
for scripted spikes (`events.ts:599-728`, campaign step map :739).

## Event record

Triggered events append to `state.events` with
`startTick = clock.ticks`, `expiresAtTick = startTick + duration_ticks`
(= +1 for price_spike), plus compound factor stamping (`events.ts:825-915`)
and an `EVENT_PRICE_SPIKE` notice (`:1055-1067`).
