# Stage 1 - Stream isolation

Does `RNG_STREAMS` isolate the `wildlife` draw by seed, day and field?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `RNG_STREAMS` includes `'wildlife'` (`src/farmbench/core/rng.ts:7-86`, entry at `:72`) |
| Reachable | yes | `uniform(seed, 'wildlife', ...)` in `wildlife.ts` |
| Executed | yes | `wildlifePressure` (`src/farmbench/engine/wildlife.ts:204-231`) |
| Effective | yes | phase coordinate includes year and field id (`wildlife.ts:210-215`) |
| Observable | n/a | internal |
| Settled/durable | n/a | stateless draws |
| Repeatable | yes | stateless hash-addressed draws (`rng.ts:94-95`) |

## Trace

- `phase = rngPhaseCoordinate(clock.yearIndex, 'wildlife', 'field', field.id)` (`wildlife.ts:210-215`).
- Draw: `uniform(seed, 'wildlife', clock.day, phase, index)` per species in stable `WILDLIFE_IDS` order (`wildlife.ts:217-228`).
- Noise uses a separate phase `rngPhaseCoordinate(..., 'scout', field.id)` and index offset `20 + index` (`wildlife.ts:247-263`).
- Docs: `lat.md/precision-agronomy.md:79-81`, `lat.md/design-decisions.md` (Determinism first).
- Evidence class: source-verified.

## What works

The wildlife stream is isolated from weather, markets and agronomy, and every draw is addressed by seed, day, year and field.
