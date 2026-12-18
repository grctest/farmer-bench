# Stage 2 - Event rolling: does `createEventSystem` roll a seeded `price_spike` in a default `--seed 1` run?

## The live path

- `src/farmbench/engine/systems.ts#createStandardSystems` pushes
  `createEventSystem(options.events)` whenever the catalog is supplied
  (`events` slot, before scheduler/agronomy/markets), and
  `src/farmbench/engine/facade.ts#endPhase` always supplies
  `run.catalog.events`. There is no opt-out in a normal run.
- `src/farmbench/engine/events.ts#createEventSystem` iterates every catalog
  event and rolls it independently on every completed phase:
  `annualProbability = min(1, definition.annual_probability *
  shockFrequencyMultiplierFor(state.runConfig))`, then
  `tickProbability = 1 - (1 - annualProbability) ** (1 / 1460)` and
  `uniform(seed, 'events', day, rngPhaseCoordinate(yearIndex, phase, 'event',
  eventId), 0) < tickProbability`.
- `src/farmbench/catalog/data/events/events.json` gives `price_spike`
  `annual_probability: 0.2`, `duration_ticks: 4`, `severity: "low"`.
- `shockFrequencyMultiplierFor` resolves to 1 on the default `standard`
  difficulty (probe read `runConfig.shockFrequencyMultiplier = 1`).

## Fixed-seed probe results

Probe A - exact RNG replication of the formula above (`bun -e`, seed `'1'`,
year 0, all 365 days x 4 phases):

```
pTick 0.0001528263697058163
seed 1 hits: 0
first seed 1..100 with a hit: 7 at day 24 night
```

Probe B - the real event system only, driven through
`src/farmbench/engine/facade.ts#endPhase` for 1,460 ticks (one 365-day year),
`createEventSystem` as the sole tick system:

```
seed 1  price_spikes []
seed 7  price_spikes [[24,"night",95,99]]
```

So the answer to the stage question is **no**: on the default seed 1 there is
no `price_spike` in the scored year. At 20% annual probability roughly four in
five seed-1-like seasons have none. The event is live, not dead - seed 7 rolls
one at day 24 night - but the persona's seed is not chosen by the agent.

## Other writers and reachability

- `src/farmbench/tools/registry/events.ts#eventsToolEntries`
  (`arm_disaster_campaign`, order 5.07, phase `M/A/E`) can stage any catalog
  event on a future day by `eventId` through
  `src/farmbench/engine/events.ts#armCatalogEvent`. A probe on a real session
  returned `OK {eventId: 'price_spike', startDay: 5, durationTicks: 4,
  enablingTool: 'get_events'}` with no ledger posting.
- The `derecho_recovery` campaign in
  `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS`
  contains a 7-day `price_spike` step (severity 0.6), so `campaignId` arming can
  also produce a longer spike - together with derecho, flood and outage damage.

## What is broken or missing for an AI agent

1. **The default season has no price spike.** With seed 1 the whole persona has
   nothing to react to; the only ways in are choosing a lucky season seed or
   spending an action on `arm_disaster_campaign`. Since seasons share a
   committed seed set (`lat.md/scoring.md`, V1), an agent cannot pick its seed.
2. **Dead duplicate roller.** `rollEvents`
   (`src/farmbench/engine/events.ts#rollEvents`) is a second event roller with
   its own hard-coded four-event `EVENT_CATALOG` (including `price_spike`) and
   a caller-supplied `pYear`. It has no caller in `src/` - only
   `tests/unit/engine/livestock.test.ts` and `events-chains-e.test.ts` call it.
   Two event authorities can drift: the catalog one is live, this one is not.
3. **Arming is free and repeatable.** `arm_disaster_campaign`'s `eventId`
   branch has no ledger charge and no cap; the same event can be armed on
   different days (the id includes `startDay`). That mints a market event the
   economy's 20% probability was supposed to gate.

## How to fix

- Make the persona's event reachable in a default season: raise
  `price_spike.annual_probability`, or guarantee at least one markets event per
  season in `createEventSystem`, or publish explicit persona seed sets in the
  season manifest.
- Delete `rollEvents` and its private catalog (or make it delegate to the
  catalog-driven roll); keep the tests on the live path.
- Charge the published retainer for single-event arming or cap it to one armed
  event per year, and document that `arm_disaster_campaign` can mint a
  `price_spike`.
