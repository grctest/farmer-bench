# Stage 7 - Determinism

Does `--seed 1` reproduce the same pressure and treatment decisions?

**Verdict: Fully functional by construction.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | seed is threaded through tool context |
| Reachable | yes | `context?.seed` in wildlife tools (`tools/registry/wildlife.ts:44-45`, `:178`) |
| Executed | yes | all draws are stateless hash-addressed |
| Effective | yes | same seed/day/year/field -> same draw |
| Observable | n/a | no wall clock |
| Settled/durable | n/a | stateless |
| Repeatable | yes | `uniform` is a pure hash of coordinates (`src/farmbench/core/rng.ts:94-95`) |

## Trace

- Draws: `uniform(seed, 'wildlife', clock.day, phase, index)` (`wildlife.ts:223`, `:263`).
- Species order is the stable `Object.keys(WILDLIFE_PROFILES)` order (`wildlife.ts:91-93`).
- No `Date.now`, no mutable RNG cursor in these paths.
- Docs: `lat.md/design-decisions.md` (Determinism first).
- Evidence class: source-verified.

## What works

Determinism holds. (Runtime reproduction was not re-probed; see verification.)
