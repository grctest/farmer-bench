# Stage 7 - Comparability

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- All stochastic draws are addressed by `(seed, stream, day, phase, index)` via
  `src/farmbench/core/rng.ts#uniform`; `RNG_STREAMS` names each domain, so adding
  a livestock draw cannot perturb weather. See `lat.md/simulation.md#Determinism`.
- One ruleset (`realism_v1`) and one system order are stamped on every opening by
  `src/farmbench/engine/run-config.ts#resolveRunConfig` and applied through
  `applyRunConfigToState` (facade.ts).
- `assertSameSystemSet` plus `validateSystemOrder` keep a pivot run on the same
  physics as its baseline.
- The catalog bundle hash pins the data every run started from
  (`src/farmbench/catalog/loader.ts#hashCatalogBundle`), so a before/after
  comparison under one catalog is well-defined.

## What is broken or missing

- Comparability is per-catalog: a pivot that changes the catalog (none of the
  listed tools do) would change the system set legitimately. The observation
  does not publish the catalog hash, so an agent cannot verify it stayed fixed.
- The active-domain set itself is not part of any committed hash; two runs with
  different domains can share a state hash only if their state is otherwise
  identical, which is the intended canonical-omission behavior.

## Fix

- Add the catalog hash to run provenance that the observation already exposes
  through the season manifest, so a pivot season can be checked for a fixed
  catalog without a hidden lookup.
