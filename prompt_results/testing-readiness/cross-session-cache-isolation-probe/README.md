# Cross-session cache isolation probe

Isolation audit: two concurrent seeded sessions must not share module-level
caches or memoized rollups.

## Verdict

**Mostly isolated, one shared mutable global.** Grid truth is per-session
(`GridWorld.store` + a per-world `RollupCache` whose keys carry scope, grid
identity, geometry, strips and dirty version), the RNG caches are keyed by seed
and bounded, canonical subtree caching is identity-keyed, and catalog/tool
schema memoization is immutable or keyed. The exception is
`activeEquipmentView` in the machinery system: a module-global catalog view
written at system construction and read by a different tick system, so two
sessions built from different catalogs in one process can read each other's
equipment. Two lower-severity global caches (the legacy world-less grid store
and an unpruned rollup-cache registry) are also recorded.

## Evidence setup

- Seeds: 1 and 2 (as suggested by the brief; runtime not re-probed).
- Ruleset: `realism_v1`. Opening: canonical standard. Horizon: 365 days.
- Runtime: **not re-probed**. No test suite, no check chain, no model provider.
  Evidence is `source-verified`.
- Docs read: `README.md` and the non-test `lat.md/*.md` pages, with
  `spatial-internals`, `runner-internals`, `design-decisions` and `validity` as
  the load-bearing ones.

## Cache surfaces covered

| Document | Surface | Objective |
| --- | --- | --- |
| [01-grid-world-isolation.md](01-grid-world-isolation.md) | grid worlds, rollup cache keys | 1. Grid-world isolation |
| [02-dirty-invalidation.md](02-dirty-invalidation.md) | `markRollupDirty`, zone commits | 2. Dirty invalidation |
| [03-registry-memoization.md](03-registry-memoization.md) | catalog, schema, tool-name, system-set caches | 3. Registry memoization |
| [04-determinism-and-seed-isolation.md](04-determinism-and-seed-isolation.md) | RNG caches, canonical cache, seed keys | 4. Determinism preserved; 5. No cross-seed leakage |

## Findings

Critical 0, High 0, Medium 1, Low 3. See
[findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).
