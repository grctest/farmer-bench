# Hot-path profiler — analysis-only audit (v2)

Read-only audit of FarmBench's tick, rollup, observation, and canonical-hashing hot paths against
`code-quality-prompts/18-hot-path-performance.md`. **No repository file was changed** and
**no command-based validation was run** (no `bun`, benchmarks, golden/reference checks, or `lat check`),
per operator instruction. Every "fix" below is a text-only proposal for a later implementation request.

## Scope and method

- Design grounding: all non-test `lat.md/*.md` docs (hot-path sections read in full:
  `design-decisions#Resource discipline`, `simulation#Tick ordering`, `spatial-internals`,
  `testing#Determinism and parallelism`, `validity#Calibration and performance`,
  `provenance-integrity#Canonical hashing`, `runner-internals#Observation and result caching`,
  `remediation-state#Canonical state and persistence`) plus root `README.md`.
- Source verification: exact `file:line` reads of `engine/tick.ts`, `engine/facade.ts`,
  `engine/commands.ts`, `engine/observe.ts`, `engine/state/nav.ts`, `engine/scoring.ts`,
  `core/canonical.ts`, `core/rng.ts`, `engine/spatial/parallel/{rollup-cache,lod,kernels,pool}.ts`,
  `engine/spatial/{grid,grid-tick,layers}.ts`, `runner/dispatcher.ts`, `runner/session-commit.ts`,
  `providers/prompt.ts`, `tools/registry/{observe,grid}.ts`, and all `scripts/bench/*`.
- The earlier audit at `code-quality/hot-path-performance/` was consulted only as a light
  cross-check. All conclusions here were re-derived from current source; several of its
  premises are now stale (see [findings](findings-and-fixes.md)).
- Fixed seed for all projections: `--seed 1`. No live model provider was used or proposed.

## Documents

| File | Contents |
|---|---|
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked in-scope findings with exact file/symbol/line fixes, plus out-of-scope blockers. |
| [step-1-profile.md](step-1-profile.md) | Source-derived hot-path inventory, what the bench scripts measure, and *hypothetical* pass/allocation projections. |
| [step-2-hypotheses.md](step-2-hypotheses.md) | Hypothesis per finding: what work is removed and why values/order are unchanged. |
| [step-3-proposed-optimizations.md](step-3-proposed-optimizations.md) | Concrete before/after code proposals (text only, not applied). |
| [step-4-equivalence-proof.md](step-4-equivalence-proof.md) | Before/after projection table (no measured numbers) and the hash/golden/parity comparison plan. |
| [step-5-resource-bounds.md](step-5-resource-bounds.md) | Each proposal checked against existing cache/LOD/memory caps. |
| [step-6-validation.md](step-6-validation.md) | Validation plan for a later implementer; explicitly records skipped commands. |

## Headline conclusions

1. **The incremental hash path is dead for hashing.** `canonicalHashCached`
   (`src/farmbench/core/canonical.ts:53-55`) is a pass-through to `canonicalHash`, which calls the
   uncached `canonicalStringify` (`:37-45`). The `CANONICAL_STRING_CACHE` WeakMap (`:16`) is used
   only by `runner/reflection.ts:52`. Every `snapshot()` (`facade.ts:349-357`) therefore pays a full
   state reserialization through `dispatcher.ts#snapshotCached:560-577`.
2. **The prior audit's flagship fix is stale and would be a no-op.** `commands.ts#executeCommand`
   still uses `canonicalHash` three times (`:77,87,110`); switching it to today's
   `canonicalHashCached` would not change performance. It also has no production callers in `src/`.
3. **Observation caching is only half-wired.** `cachedObservation` (`observe.ts:55-111`) is used by
   the provider prompt (`prompt.ts:371-383`) but not by the `get_observation` tool
   (`tools/registry/observe.ts:264-268`); `buildObservation` still pays two NAV folds via
   `terminalNavCents` (`:1273-1275` → `state/nav.ts:65-70` → `scoring.ts:796-836`).
4. **RNG and rollup micro-optimizations remain unapplied** (`rng.ts:149,188-210,271-446`;
   `rollup-cache.ts:49,117-125,163-180`), and the rollup registry's `liveCaches` array is never
   pruned.
5. **No optimization can currently be certified.** The standard-tick baseline fixture is absent
   (no `realism/` directory) and both bench gates fail open (`tick-bench.ts:216-228`,
   `check-budgets.ts:73-75`).

## Severity summary

| Severity | IDs |
|---|---|
| High | HP-01 canonical hash hot path, HP-02 observation hot path, HP-03 bench gates fail open |
| Medium | HP-04 RNG allocations/validation, HP-05 rollup gaps, HP-06 `executeCommand` triple hash |
| Low | HP-07 tick set checks, HP-08 `endPhase` option rebuild, HP-09 transcript cache key |
| Info | HP-10 verified-working bounds, HP-11 documentation drift |

Out-of-scope blockers: immutability of `createSession` (`dispatcher.ts:362-373`), missing frozen
performance baseline, live-provider prohibition, and the golden/reference fixture freeze.
