# Stage 1 — Stream isolation

**Question:** does `RNG_STREAMS` isolate the `wildlife` draw by seed, day and field?

**Stage verdict: WORKS** (static source evidence; runtime not re-probed).

## Design intent

`lat.md/design-decisions.md#Determinism first` (lines 13–19): every stochastic path is seed-addressed, wall-clock time is excluded, and `uniform` draws by `(seed, stream, day, phase, index)`. `lat.md/precision-agronomy.md#Vertebrate pests#Seeded pressure` (lines 79–85) requires pressure draws to be stream-addressed and seasonal.

## Source evidence

| Claim | Status | Citation |
|---|---|---|
| `wildlife` is a registered stream name | source-verified | `src/farmbench/core/rng.ts#RNG_STREAMS` line 73 (`'wildlife'`), among ~80 fixed names ending line 87 |
| `uniform` is stateless and keyed by seed/stream/day/phase/index | source-verified | `src/farmbench/core/rng.ts#uniform` lines 98–107, delegating to `drawUniform`; no mutable generator state |
| Pressure uses `wildlife` stream with day + field phase coordinate | source-verified | `src/farmbench/engine/wildlife.ts#wildlifePressure` lines 208–213: `rngPhaseCoordinate(clock.yearIndex, 'wildlife', 'field', field.id)`; draw at line 221 `uniform(seed, 'wildlife', clock.day, phase, index)` |
| Observation noise uses a distinct `scout` phase on the same stream | source-verified | `src/farmbench/engine/wildlife.ts#wildlifeObservation` lines 245–250 (`'scout'`) and 261 (`uniform(seed, 'wildlife', clock.day, phase, 20 + index)`) |
| Phase coordinate encodes year, phase label, entity type and id | source-verified | `src/farmbench/core/rng.ts#rngPhaseCoordinate` lines 109–123 (`JSON.stringify([yearIndex, phase, entityType, entityId])`) |
| Species index order is stable | source-verified | `src/farmbench/engine/wildlife.ts#WILDLIFE_IDS` lines 88–91 (`Object.keys(WILDLIFE_PROFILES)`), iterated with `.entries()` at 215 and 255 |

## Live caller chain

`scout_wildlife` / `install_wildlife_control` / `get_wildlife_status` (all in `src/farmbench/tools/registry/wildlife.ts`) → pass `context.seed ?? 'farmbench'` → `wildlifeObservation` / `wildlifePressure` / `wildlifeFieldFactor` → `rngPhaseCoordinate` + `uniform` → `RNG_STREAMS['wildlife']`. The drawer is one-directional: no other stream is consumed by these paths, and the `wildlife` stream is not consumed by weather or livestock paths.

## What works

Adding a draw on the `wildlife` stream cannot shift another domain's sequence; a fixed seed addresses its own vertebrate field before noise or control math. `--seed 1` is the default fixed fallback seed (`src/farmbench/settings.ts#resolveSeed`), so an unpinned run is reproducible.

## What is not verified

Per the operator's no-test/no-probe constraint, the seed-1 replay was **not re-executed**. Determinism here is a static guarantee from the stateless hashing draw and canonical serialization (`src/farmbench/core/canonical.ts#canonicalHash`, `lat.md/design-decisions.md#Hash order`), not a measured runtime result. See [07-determinism.md](07-determinism.md).

## Fix

None needed at stage 1. Keep `'wildlife'` in `RNG_STREAMS` and keep all pressure/noise draws routed through `uniform` with the field-or-scout phase coordinate.
