# Stage 4 — Producer system (agronomy)

**Question:** does `createAgronomySystem` write the state (trafficability) the
scheduler consumes in the same tick?

**Verdict: it writes a real, deterministic `field.trafficable` every tick — but
it is scheduled after the consumer, and it stamps no provenance with the write.**

## Design intent (lat.md, non-test docs)

- `lat.md/weather.md#Per-field weather and soil settlement` —
  `settleFieldWeatherAndSoil` derives local weather, frost, drainage and
  soil-water state for one agronomy tick (weather.md:33–43).
- `lat.md/weather.md#Work windows` — trafficability has two gates in
  `soil.ts#isTrafficable`: frozen ground and a ~95 % field-capacity wet
  threshold (weather.md:76–82).
- `lat.md/land-water.md#Drainage` — `drainageTrafficabilityGain` /
  `tileReopensField` reopens drained fields sooner (land-water.md:41–47).
- `lat.md/spatial-internals.md` — the grid tick runs at the tail of the agronomy
  system, after the scheduler and before livestock.

## Source-verified trace

1. `src/farmbench/engine/agronomy.ts#createAgronomySystem` (1256–1262) returns a
   `TickSystem` named `'agronomy'`. Live caller:
   `src/farmbench/engine/systems.ts#createStandardSystems` (175–181) →
   `facade.ts#endPhase` (319) → `runTick` → `.run` (tick.ts:102–104).
2. The producer resolves weather/events from the **pre-advance** clock:
   `weatherForRunDay({ seed, climate, yearIndex: context.completedClock.yearIndex,
   day: context.completedClock.day, events: state.events, tick:
   context.completedClock.ticks })` (1267–1274); `isEventActive(...,'flood',
   completedClock.ticks)` (1447–1451).
3. The write: `soilTrafficable = isTrafficable(cropNutrients.soil) ||
   (field.drainage && tileReopensField(...))` (1457–1467), then
   `trafficable = !floodActive && (soilTrafficable || field.trafficOverride ===
   true)` (1468–1472), committed into the returned field at line **1562**.
   `isTrafficable` / `soilTrafficabilityReason` are in
   `src/farmbench/engine/soil.ts` (465–475, 683–685); `tileReopensField` is the
   live drainage consumer (also referenced by `weather.md`).
4. All helpers named above have live callers inside this system — none is a
   published orphan on the producer side.

## What works

- Genuine state mutation on every tick, derived from seeded weather, soil water,
  flood events and tile drainage — not advisory-only and not a no-op.
- Deterministic: draws use `systemSeed(context)` (1263) and stream-addressed RNG.
- The written flag is what the observation layer and tool gates read.

## What is broken / missing for an agent

- **F1 (High):** the write happens after the consumer has already run this tick.
- **F2 (Medium):** no write tick is persisted; the observation inventively
  stamps the read clock instead (observe.ts:4439).
- **F5 (Low):** `field.trafficOverride` is read here through an `unknown` cast
  (1471–1472) but no code in `src/` ever writes that field-level property; the
  real override lives on work orders (`scheduler/index.ts#trafficOverrideFor`,
  587–592). The branch is dead.
- `FieldState.trafficable` is a bare boolean (`state/field-state.ts:45`), with
  no `trafficableSettledTick` / `trafficableReason` provenance to inspect.

## Fix

See [F1, F2 and F5 in findings-and-fixes.md](findings-and-fixes.md): reorder the
slot, persist the write tick beside the value, and delete the dead field-level
override read (or wire a real writer), keeping the work-order override as the
single authority.
