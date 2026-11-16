---
lat:
  require-code-mention: true
---
# Unit test suite

Top-level unit tests covering architecture boundaries and cross-cutting engine behavior.

## architecture boundaries

Verifies architecture boundaries: engine files do not import tools, providers, runner, observe, or persistence; node:.

Covers [[tests/unit/architecture.test.ts]] with 2 tests.

## models, season and play CLI entrypoints

Verifies models, season and play CLI entrypoints: describes the new entrypoints in help; prints command-specific help without running a season.

Covers [[tests/unit/cli-season-models.test.ts]] with 6 tests.

## CLI

Verifies CLI: prints help and version; runs a deterministic one-day smoke test.

Covers [[tests/unit/cli.test.ts]] with 9 tests.

## structured logger

Verifies structured logger: writes structured JSONL, filters by level, and redacts secrets; drops invalid day context without throwing into business logic.

Covers [[tests/unit/logging.test.ts]] with 2 tests.

## H determinism across worker counts

Verifies H determinism across worker counts: 0/1/2/4/8 workers agree (1 vs 2 vs 4 vs 8 + fallback); auto-LOD never silent + snapshot delta round-trips.

Covers [[tests/unit/parallel-determinism.test.ts]] with 2 tests.

## no wall-clock in engine paths

Verifies no wall-clock in engine paths: spatial/parallel + engine grid paths are clock/random free; ${f} matches ${re.source}: false.

Covers [[tests/unit/parallel-no-clock.test.ts]] with 2 tests.

## persistent pool determinism

Verifies persistent pool determinism: --workers=0 fallback is bit-identical to inline/sharded paths; persistent pool on/off agree across ticks (reused workers).

Covers [[tests/unit/parallel-pool-persistent.test.ts]] with 3 tests.

## roll-up cache (dirty-version)

Verifies roll-up cache (dirty-version): cached zone mean equals recompute, then hits without rescan; dirty bump forces exactly one recompute with the new value.

Covers [[tests/unit/parallel-rollup-cache.test.ts]] with 4 tests.

## LOD enforcement (briefing warning live)

Verifies LOD enforcement (briefing warning live): degraded decision always carries a briefing warning; fitting budget is silent (null warning).

Covers [[tests/unit/parallel-rollup-cache.test.ts]] with 2 tests.

## RNG isolation

Verifies RNG isolation: reserved realism streams are registered; new-stream draws do not perturb existing streams.

Covers [[tests/unit/rng-isolation.test.ts]] with 4 tests.

## settings

Verifies settings: loads defaults without requiring provider credentials; validates and normalizes configured values.

Covers [[tests/unit/settings.test.ts]] with 3 tests.

## todo v3 contracts

Verifies todo v3 contracts: every non-placeholder tool has a closed schema and one view; required mutation args and unknown fields fail at the boundary.

Covers [[tests/unit/zz-todo-v3-contracts.test.ts]] with 38 tests.
