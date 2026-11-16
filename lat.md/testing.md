# Testing

Tests protect determinism, scoring comparability, and architectural boundaries across unit, integration, property, and golden suites.

The suite is unusually strict for a simulator: parallel paths must match single-threaded results bit-for-bit, and golden no-op hashes pin whole-run identity. See [[simulation#Determinism]] for why this matters.

## Test layout

Unit, integration, property, and golden suites each guard a different contract.

[[tests/unit]] covers engine, runner, tools, catalog, persistence, providers, season, scoring, validity, and CLI modules. [[tests/integration]] holds opt-in live-provider checks. [[tests/property]] uses generated inputs for engine and core invariants, and [[tests/golden]] pins whole-run hashes.

## Test specifications

Every test file has an enforced spec section under [[tests]] with `require-code-mention: true`.

Each top-level `describe` carries a `// @lat:` backlink to its spec, and each spec links back to its test file. `lat check` fails on an unreferenced spec or a dangling code reference, so adding a test group without its spec is visible in review.

## Golden runs

Golden no-op run hashes pin full-run identity so any physics or ordering drift fails loudly.

[[tests/golden/noop-run.test.ts]] compares generated hashes against committed fixtures such as `noop-run-hashes-001.json`. Updates require the golden-update trailer and a changelog comparability note, enforced by [[scripts/check-golden-updates.ts]].

## Determinism and parallelism

Determinism tests prove RNG isolation, parallel parity, and cache correctness.

[[tests/unit/rng-isolation.test.ts]] asserts stream independence, while [[tests/unit/parallel-determinism.test.ts]] and [[tests/unit/parallel-pool-persistent.test.ts]] prove sharded Night close matches the reference. [[tests/unit/parallel-rollup-cache.test.ts]] guards cache invalidation never changes math.

## Architecture and size gates

Scripted checks enforce module boundaries, file and function size, and security rules.

[[scripts/check-architecture.ts]] enforces the engine-to-runner dependency direction, [[scripts/check-file-length.ts]] and [[scripts/check-function-length.ts]] bound module size, and [[scripts/check-orphan-modules.ts]] catches unwired modules. [[scripts/check-security.ts]] scans for secret leakage. These run inside the aggregate `check` script.

## Type-level contracts

Every suite carries compile-time type guards via `expect-type`, checked by `tsc --noEmit` and erased at runtime.

Each test file ends with a `Compile-time type contracts` block asserting its project imports are not `any`, so type regressions fail the type gate instead of passing silently at runtime. Foundation suites additionally pin exact contracts: the branded [[src/farmbench/core/money.ts#Money]] result of money construction and allocation, frozen literals such as [[src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR]] and the phase tuple, bushel test weights, and the [[src/farmbench/core/rng.ts#RNGStream]] alias. Guards are top-level statements rather than new `describe` blocks, so they add no spec surface and stay clear of spec-backlink and function-size gates.
