# Stage 2 - Hidden pressure

Does `wildlifePressure` draw per-species pressure that never leaves the engine?

**Verdict: Partially functional - the draw is private in sightings but leaks through derived decision fields.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `wildlifePressure` is exported (`src/farmbench/engine/wildlife.ts:204`) |
| Reachable | yes | engine + tool paths |
| Executed | yes | on every damage/status/decision call |
| Effective | yes | seasonal band and host-crop gating (`wildlife.ts:217-229`) |
| Observable | **leaks indirectly** | `fieldDamageFactor` (`tools/registry/wildlife.ts:199`) and stale-fallback decision values (`:184-188`) |
| Settled/durable | no | recomputed |
| Repeatable | yes | seeded |

## Trace

- Hidden draw: `raw = uniform(...)`, `seasonal = max(0, 1 - |day - peakDay|/spreadDays)`, `values[id] = round(raw * seasonal, 2)` (`wildlife.ts:223-228`).
- Intended agent view: `wildlifeObservation` (`wildlife.ts:234-271`).
- Leak paths: `installWildlifeControl` falls back to `wildlifePressure` when no fresh observation exists (`wildlife.ts:672-683`); `get_wildlife_status` does the same for `decisionValues` (`tools/registry/wildlife.ts:184-188`); `fieldDamageFactor` is `wildlifeFieldFactor` computed from hidden pressure (`wildlife.ts:506-531`, published at `tools/registry/wildlife.ts:199`).
- Docs: `lat.md/precision-agronomy.md:73`, `:79`.
- Evidence class: source-verified.

## What is broken

The raw record is not returned, but monotone functions of it are: net benefit, economic payback and damage factor. See HP-1 and HP-2.
