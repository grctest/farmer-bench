# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that explicit standard flags are hash-neutral, or is the mechanic cosmetic?

## Observable from source

- `runConfig.spatial` is part of canonical state and therefore part of `stateHash`.
- `resolveSpatialConfig` is a pure function of the override, so equal overrides produce equal objects.
- `CANONICAL_SYSTEM_ORDER` and `assertSameSystemSet` make the system set deterministic.
- NAV is recomputed from state by `scoreFarmRun`.

## What cannot be shown without a runtime probe

- An actual `stateHash` equality for two `--seed 1` runs differing only in an explicit equal flag.
- An actual NAV equality with differing hashes for `gridEnabled:false`.
- Whether any downstream consumer (leaderboard, validity gate) would reject the hash drift.

## Assessment

The source supports hash neutrality for explicit *equal* flags and hash drift without physics change for explicit *different inert* flags. The strongest version of the lens ("explicit standard flags do not change stateHash") holds only for equal values; the flags themselves do not select physics. A fixed-seed run could evidence this, but it was not performed in this audit.

Runtime behavior: **not re-probed**.
