# 02 — Event rolling

**Question:** does `createEventSystem` actually roll a seeded `price_spike` in a
default `--seed 1` run?

**Result:** the roller is live and will roll `price_spike`, but **it rolls none
in a default `--seed 1` season** (nor in years 1–2). On seed 1 the event is
reachable only through `arm_disaster_campaign` (or a different seed).

## What works

- **Live caller chain.** `createEventSystem`
  (`src/farmbench/engine/events.ts:755`) is assembled by
  `createStandardSystems` (`src/farmbench/engine/systems.ts:237`) whenever
  `options.events` is present. Both session setup
  (`src/farmbench/runner/dispatcher.ts:457`) and raw runs
  (`src/farmbench/engine/facade.ts:312`) pass `run.catalog.events`, so the
  system runs on every tick.
- **Ordering.** `createStandardSystems` pushes the events system before the
  market system, so an event rolled on tick *t* is visible to
  `createMarketSystem` on the same tick.
- **Roll predicate.** Per catalog event, `createEventSystem` computes
  `pTick = 1 - (1 - annualProbability) ** (1 / 1460)` and tests
  `uniform(seed, 'events', clock.day, rngPhaseCoordinate(yearIndex, phase, 'event', definition.id), 0) < pTick`
  (`events.ts#createEventSystem`). `price_spike` carries
  `annual_probability: 0.2`, `duration_ticks: 4`, `severity: "low"`,
  `affected_systems: ["markets"]`
  (`src/farmbench/catalog/data/events/events.json`).
- **Staging path works.** `arm_disaster_campaign` with
  `eventId: "price_spike"` and a future `startDay`
  (`src/farmbench/tools/registry/events.ts:243` → `armCatalogEvent`) returned
  `OK` with `durationTicks: 4`, and the event became live on day 3
  (`probes/probe-price-spike-loop.seed1.out`).
- **Natural rolls exist on other seeds.** The same roller rolls a spike on
  seed 7 day 24 night, seed 9 day 118 night, seed 13 day 216 afternoon,
  seed 16 day 100 evening, and others
  (`probes/probe-event-roll.seed1.out`). A full dispatcher contrast run on
  seed 7 confirmed the event record
  `EV-0-24-night-price_spike` with `startTick: 95, expiresAtTick: 99`
  (`probes/probe-natural-roll.seed7.out`).

## What is broken or missing for an AI agent

1. **Seed 1 has no natural `price_spike` in its 365-day season.**
   At the standard difficulty (shock multiplier 1), `pTick = 0.000152826`.
   The exact draw check over all 1460 ticks of year 0 returns **0 hits**;
   year 0–2 also returns 0 (`probes/probe-event-roll.seed1.out`). That is
   statistically consistent with a 20% annual probability, but the
   "event-timing farmer" persona on the default seed has no event to trade
   unless it stages one. The prompt's fixed `--seed 1` assumption therefore
   cannot rely on a natural roll.
2. **Duplicate, zero-caller `rollEvents`.** `rollEvents`
   (`src/farmbench/engine/events.ts:497`) keeps a separate
   `EVENT_CATALOG` (including `price_spike`) and a duplicate roll predicate.
   It has no production caller — only public re-exports
   (`src/farmbench/public/engine.ts:837`,
   `src/farmbench/public/engine-misc.ts:59`) and `api-manifest.json` reference
   it. The live path is `createEventSystem`; the duplicate can drift.
3. **`trigger` is not enforced.** `events.json`'s `trigger` field is not read
   by `createEventSystem`, so `price_spike` is just a per-tick draw like a
   weather event; there is no "market event" cadence or minimum per season.
4. **Duration/cadence mismatch for timing.** `price_spike` lives for 4 ticks
   (one day) but can start on any of the four phases. That interacts badly
   with the evening-only sale window (see
   [06-sale-decision.md](06-sale-decision.md)).

## Fix

- For this persona, either pre-stage the event through a documented
  `arm_disaster_campaign` step, use a seed that rolls a spike (7, 9, 13, 16…),
  or add a run-config option that guarantees a minimum number of market events
  per season.
- Delete `rollEvents` or make it a thin wrapper over the same
  catalog-driven predicate used by `createEventSystem`; drop the duplicate
  `EVENT_CATALOG`.
- If market events are meant to be scheduleable, honor `trigger: "markets"`
  with a day-level draw rather than the generic per-tick event draw.

## Evidence

- `doc-verified`: `lat.md/events-markets.md#Events`,
  `lat.md/weather.md` (contrast: heat dome/derecho live gates),
  `lat.md/simulation.md` (tick ordering, determinism).
- `source-verified`: `events.ts#createEventSystem`, `events.ts#rollEvents`,
  `systems.ts#createStandardSystems`, `dispatcher.ts#createSession`,
  `facade.ts#endPhase`, `events.ts#armCatalogEvent`,
  `tools/registry/events.ts#eventsToolEntries`.
- `runtime-probed` / `derived`: `probes/probe-event-roll.seed1.out`,
  `probes/probe-price-spike-loop.seed1.out`,
  `probes/probe-natural-roll.seed7.out`.
