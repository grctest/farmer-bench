# Testing

Tests protect determinism, scoring comparability, and architectural boundaries across unit, integration, property, and golden suites.

The suite is unusually strict for a simulator: parallel paths must match single-threaded results bit-for-bit, and the sampled golden canary pins early-run identity at 24 consecutive ticks. See [[simulation#Determinism]] for why this matters. Test files use `bun:test` with `expect-type` guards that are checked by `tsc --noEmit` and erased at runtime, so a type regression fails the type gate rather than quietly passing a runtime assertion.

## Test layout

Unit, integration, property, and golden suites each guard a different contract. Generated-file specs under [[tests]] share the same enforced backlink rules as hand-written ones.

[[tests/unit]] covers engine, runner, tools, catalog, persistence, providers, season, scoring, validity, and CLI modules. [[tests/integration]] holds opt-in live-provider checks. [[tests/property]] uses generated inputs for engine and core invariants, and [[tests/golden]] pins whole-run hashes.

The split is by failure mode, not by directory convenience. `tests/property/core` and `tests/property/engine` generate inputs to probe invariants that hand-picked fixtures miss; `tests/integration/providers-live.test.ts` is opt-in because it needs live provider credentials; and the golden canary stores 24 consecutive-tick hashes in code rather than four committed shard files. Each unit test file ends with a compile-time block, and each top-level `describe` maps to a spec leaf listed in [[tests#Test specifications]] — see [[testing#Test specifications]]. The unit tree also holds nested suites such as `tests/unit/entity-readiness`, so a directory link is not always one file; the spec index enumerates each suite separately.

## Test specifications

Every test file has an enforced spec section under [[tests]] with `require-code-mention: true`. The linkage is bidirectional and machine-checked.

Each top-level `describe` carries a `// @lat:` backlink to its spec, and each spec links back to its test file. `lat check` fails on an unreferenced spec or a dangling code reference, so adding a test group without its spec is visible in review.

The `require-code-mention: true` frontmatter appears on each leaf-bearing spec file (unit, property, integration, golden), not just the index. A spec leaf must be cited at the test that covers it with exactly one `@lat:` comment; duplicated or top-of-file-only markers are flagged. The practical upshot for a coding agent is that a new test group is not complete until both its spec section and its code reference land in the same change — see [[golden#Golden test suite]] for an example with a hand-written spec. The index also records which suite owns each spec, so a new suite needs both a spec file and an index entry.

## Golden runs

The 24-tick golden canary pins early-run identity so physics or ordering drift fails loudly in that window; later drift is covered by nightly and property suites. Canary edits are gated independently of the test run.

[[tests/golden/noop-run.test.ts]] compares generated hashes against the in-code canary in [[tests/golden/canary-hashes.ts]]. Updates require the golden-update trailer and a changelog comparability note, enforced by [[scripts/check-golden-updates.ts]].

The golden test advances an empty run 24 phases and compares every `snapshot(run).stateHash` against [[tests/golden/canary-hashes.ts]], plus the seed, catalog hash, initial state hash and final clock. The previous 1,460-tick committed shards were removed because a full-year replay is impractically slow on the realism grid; long-horizon drift detection now rests on the nightly double-run, property suites and the separate reference-year artifact. [[scripts/check-golden-updates.ts#validateGoldenUpdate]] is a diff-time gate: a change under `tests/golden/` needs a `Golden-Update: true` commit trailer, a `CHANGELOG.md` edit and an `Unreleased` bullet carrying a `comparability:` note, so a silent hash rewrite cannot slip into a comparability-sensitive release. The published economic anchor remains [[docs/reference/scripted-year-baseline.json]], checked by `reference:check`.

## Determinism and parallelism

Determinism tests prove RNG isolation, parallel parity, and cache correctness. They compare canonical checksums rather than raw floats where rounding is legitimate.

[[tests/unit/rng-isolation.test.ts]] asserts stream independence, while [[tests/unit/parallel-determinism.test.ts]] and [[tests/unit/parallel-pool-persistent.test.ts]] prove sharded Night close matches the reference. [[tests/unit/parallel-rollup-cache.test.ts]] guards cache invalidation never changes math.

The parity tests build 8,192-cell × 3-layer rasters plus a 256-head herd, then compare [[src/farmbench/engine/spatial/parallel/kernels.ts#checksumScalar]] of `nightCloseSync`, `nightCloseShardedInline`, one-shot and persistent pools at 0/1/2/4/8 workers; a reused pool must stay identical across ticks and reject runs after `close()`. The cache test asserts `cachedZoneMean` equals a fresh `zoneMean`, that a dirty bump forces exactly one recompute at the new version, and that [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#notifyZoneCommits]] with zero commits does not bump. `rng-isolation` checks that the eight reserved streams (including `grid.soil` and `herd.individual`) are registered in [[src/farmbench/core/rng.ts#RNG_STREAMS]] and that drawing from a new stream cannot perturb an existing one. These tests lock the invariants described in [[spatial-realism#Parallel determinism and caching]]. `checksumScalar` rounds to six decimals so harmless float ordering noise does not fail the gate while a genuine divergence still does.

## Architecture and size gates

Scripted checks enforce module boundaries, file and function size, and security rules. These gates run on source, not on test outcomes, so a boundary violation fails before behavioral tests matter.

[[scripts/check-architecture.ts]] enforces the engine-to-runner dependency direction, [[scripts/check-file-length.ts]] and [[scripts/check-function-length.ts]] bound module size, and [[scripts/check-orphan-modules.ts]] catches unwired modules. [[scripts/check-security.ts]] scans for secret leakage. These run inside the aggregate `check` script.

[[scripts/check-architecture.ts#forbiddenSegmentsFor]] currently enforces the engine hop only: engine files may not import `tools`, `providers`, `runner`, `observe`, `persistence`, `season`, `validity` or `cli`, while the full nine-layer `LAYER_ORDER` table is exposed but still has known upward edges in other layers. The gate also rejects committed backup artifacts such as `.new`/`.bak` files. [[scripts/check-security.ts#auditSecurity]] scans source, scripts, tests and docs for committed key patterns, checks that `bun.lock` is version 1 with sha512 integrity records and no missing direct dependencies, rejects floating version ranges as a medium finding, and verifies that the logger redacts a configured secret. Only high-severity findings fail the gate.

## Type-level contracts

Guarded suites use erased `expect-type` guards checked by `tsc --noEmit`, not runtime assertions.

A guard is a top-level `expectTypeOf(...).not.toBeAny()` statement, not a test case, so it adds no spec surface and no runtime cost. Guard coverage is not universal across the tree, so a new or migrated test file must add its own block rather than assume one is inherited.

A guarded test file ends with a `Compile-time type contracts` block asserting its project imports are not `any`, so type regressions fail the type gate instead of passing silently at runtime. Foundation suites additionally pin exact contracts: the branded [[src/farmbench/core/money.ts#Money]] result of money construction and allocation, frozen literals such as [[src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR]] and the phase tuple, bushel test weights, and the [[src/farmbench/core/rng.ts#RNGStream]] alias. Guards are top-level statements rather than new `describe` blocks, so they add no spec surface and stay clear of spec-backlink and function-size gates. The golden no-op test, for example, guards `createRun`, `endPhase` and `snapshot` at file scope; dropping one of those imports from the type block would fail compilation, not the test.
