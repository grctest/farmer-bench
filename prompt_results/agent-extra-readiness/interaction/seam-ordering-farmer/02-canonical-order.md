# Stage 2 - Canonical order

Prompt stage 2: trace `CANONICAL_SYSTEM_ORDER`; does it place producer systems
(agronomy) before consumer systems (scheduler)?

## What the order is

`src/farmbench/engine/tick.ts:33-50` fixes sixteen slots:

```
clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture,
machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation
```

`scheduler` is index 3 and `agronomy` is index 4 - the producer runs **after**
the consumer for this pair. The comment (`tick.ts:22-32`) explains that `clock`
is advanced by `runTick` and that `scoring`/`observation` are reporting passes
with no tick-system factory, so thirteen slots are actual `TickSystem`s.

The design docs state the same order: `lat.md/simulation.md:21` says the order
runs "from clock through climate, scheduler, agronomy, livestock, markets,
finance, and the reporting passes", and `lat.md/architecture.md:29` ties the
single frozen set to comparability. `lat.md/scheduler.md:61-63` describes the
scheduler as the consumer that dispatches work each tick.

## What works

- The constant is not decorative. Every tick assembled by the standard path is
  validated against it: `validateSystemOrder` (`tick.ts:144-163`) rejects a
  system whose slot index is not strictly increasing.
- The live assembly matches it. `standardSystemNames`
  (`src/farmbench/engine/systems.ts:142-160`) and `createStandardSystems`
  (`systems.ts:163-231`) both push scheduler (index 3) before agronomy
  (index 4); the two functions are kept in sync by hand and by the exact-set
  assertion in `runTick` (`tick.ts:127-141`).
- The order is pinned by a unit test: `tests/unit/engine/tick.test.ts:73-93`
  asserts the literal sixteen-slot array and the assembled standard set.

## What is broken or missing

The canonical order is a **total order over system names, not over
dependencies**. Nothing encodes "agronomy produces trafficability; scheduler
consumes it":

- `validateSystemOrder` only checks index monotonicity (`tick.ts:144-163`).
- `assertSameSystemSet` only checks the name set (`tick.ts:127-141`).
- No test asserts the scheduler sees agronomy's same-tick output. The closest
  cross-file ordering test asserts agronomy before livestock and apiary only -
  `tests/unit/agent-readiness-v2-p2-crossfile.test.ts:412-425` - and says
  nothing about scheduler.

So the documented order is deliberate (`scheduler` before `agronomy`) but the
same-tick producer-before-consumer property the audit lens asks about is
neither encoded nor tested. It happens to fail for trafficability (stage 6)
because the scheduler reads a field field that agronomy writes.

## Fix

Do **not** just swap the two slots. The dependency is mutual:

- scheduler consumes `field.trafficable` (`scheduler/index.ts:965-968`,
  `1235-1238`, `1724-1727`, `1803-1806`);
- agronomy consumes `state.workOrders` written by the scheduler -
  `agronomy.ts:1446` (`weededRecently`), `1654` (`sprayControlRecently`),
  `1662` (`weededRecently`), `1685` (`fieldMoaResistance`).

A naive swap would make trafficability fresh but pest/weed quality would read
pre-dispatch work orders for one tick. Preferred fix, in order:

1. Derive trafficability at read time in every consumer from one shared helper
   (`isTrafficable(field.soil)` plus active flood event, drainage reopen and
   the order-level override), and keep the persisted flag as an advisory stamp.
2. Or split agronomy into a small pre-scheduler "soil-water/trafficability"
   system and a post-scheduler "crop/pest advancement" system, adding both
   names to `CANONICAL_SYSTEM_ORDER`, `standardSystemNames`, the assemblies and
   the pinned test.
3. Whichever is chosen, add a dependency-edge table (producer -> consumer) and
   validate `CANONICAL_SYSTEM_ORDER` against it, so a future reorder cannot
   silently invert a seam again.
