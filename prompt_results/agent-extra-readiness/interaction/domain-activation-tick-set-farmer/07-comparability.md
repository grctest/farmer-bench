# Stage 7 - Comparability: is a pivot run deterministic under the same ruleset?

## Design intent

`lat.md/architecture.md#Rulesets and comparability`: every run shares one pinned
realism system set, one seed-addressed RNG and one leaderboard; a pivot must stay
comparable, so adding an enterprise may not change physics.

## What the code does

- `resolveRunConfig` always resolves `rulesetId: 'realism_v1'`
  (`src/farmbench/engine/run-config.ts`, cited by the architecture section); the
  realism mode is forced (1 m grid, zones on, individual livestock detail).
- The system set is assembled from catalog options only (stage 5), and the
  assembly cache key is catalog hash plus an options digest
  (`src/farmbench/engine/facade.ts:49-77`, `:319-329`). Domains are absent from
  the digest, so activating an enterprise cannot evict or change the cached set.
- Randomness is seed-addressed per domain/stream (`src/farmbench/core/rng.ts`,
  `lat.md/simulation.md#Determinism`), so an added enterprise draws from its own
  stream rather than perturbing the weather/markets stream.
- `assertSameSystemSet` would throw on any drift (stage 6).

## What works

By construction, a fixed-seed run before and after activation uses the identical
system set and the same ruleset. This is the strongest part of the lens: the
guarantee is enforced by the type of the function (`systems.ts` never receives
state) plus the runtime assertion.

## What is broken or missing

- No replayed hash comparison was run for a pivot (no dispatcher probe was
  authorized). The claim "bit-identical replay after a pivot" is therefore
  source-derived, **not re-probed**.
- Apiary establish consumes cash and writes a colony; the RNG streams for apiary
  draws exist, but determinism of the post-establish state is only as good as
  those streams - not verified here.
- The standard opening already has livestock, so a "baseline before activation"
  run in the product sense means apiary/aquaculture/manure activation, not the
  first herd. The persona in the prompt assumes a baseline with no apiary, which
  matches the opening (`apiary: []`, `scenario.ts:785`).

## How to fix

No source change. For evidence, run a fixed-seed probe: snapshot state hash,
`manage_bees establish`, advance one day, re-run from the saved seed, compare
hashes; and compare `get_observation.systems` against `session.expectedSystems`.

## Runtime status

Not re-probed.
