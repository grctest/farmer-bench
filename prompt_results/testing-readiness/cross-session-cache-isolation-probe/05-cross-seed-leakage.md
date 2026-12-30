# Cross-seed leakage

## Scope

Changing the seed must change exactly the seeded streams and never reuse a stale cached value from another seed. Two concurrent sessions with different fixed seeds (`1` and `2`) must remain fully independent.

Design anchors: `lat.md/simulation.md` ("Determinism"), `lat.md/design-decisions.md` ("Hash order", "Immutable state"), `lat.md/spatial-internals.md` ("Cell addressing and hashing").

## Runtime probe (2026-12-29)

Scripts: `/tmp/cache-isolation-probe.ts`, `/tmp/grid-status-leak-probe3.ts`.

| Check | Seed `1` | Seed `2` | Result |
|---|---|---|---|
| `stateHash` after 4 phases (day 2 morning) | `23f7d9e4…dcb05` | `b55ed34b…7cdcaf` | differ |
| `gridLiveChecksum` | same for two seed-1 sessions | differs from seed 1 | independent |
| `gridWorld.rollupCache.scope` | `world-5` | `world-6` | unique per session |
| Session roll-up cache stats after 4 phases | `version=4, bumps=4` | `version=4, bumps=4` | each bumped by its own tick |
| `get_grid_status` zone moisture | own world (`Z-01=139.11888486716188`) | own world | no cross-read |
| Cross-seed `cachedZoneMean` check on identical field ids | `16.5` (seed-1 gradient) | `100` (seed-2 uniform) | fresh recompute, no leak |

No seeded draw changed because of caching: the `stateHash` for two independent seed-1 sessions (one created and advanced after the seed-2 session) stayed byte-identical.

## Exception: cross-session telemetry (not a seeded value)

`get_grid_status` on the seed-2 session reported `lod.phase: "afternoon"` read from the process-global `lastGridTickStats()` after the seed-1 session ticked; the seed-2 session's own world stat was `morning`. This leaks grid telemetry between sessions (F-01) but does not alter state, rasters or hashes. See [02-process-global-maps.md](02-process-global-maps.md).

Rejection codes: all state-advancing calls returned `OK`; `PHASE_NOT_ALLOWED` occurs only at the reflection boundary. Score effect: none — differing seeds preserve differing state hashes and NAV inputs as expected.

## Status

- Evidence class: `runtime-probed`
- Outcome: **Pass for seeded state and caches; F-01 telemetry leak recorded separately**
