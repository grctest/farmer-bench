# Findings and fixes — sharded parity

Verdict **READY-WITH-GAPS**: the validity harness performs a genuine two-implementation,
bit-identical comparison; the named parity helper and the runner notice are weaker.

## F1 [Medium] `verifyNightCloseParity` is callerless and tolerance-based

- **Where:** `src/farmbench/engine/spatial/parallel/pool.ts#verifyNightCloseParity` (:126-137) compares `checksumScalar(...)` (round to 6 dp, `parallel/kernels.ts:87-89`); no caller exists in `src/`, `tests/` or `scripts/`.
- **Why:** the function named for parity would report "identical" for values differing below 1e-6, unlike the harness's `Object.is`; and nothing uses it.
- **Fix:** compare with `Object.is`/`hashF32` and call it from the harness, or delete it.
- **Evidence:** source-verified (grep of all call sites).

## F2 [Medium] The runner shard-parity notice has no producer

- **Where:** `spatial/grid-tick.ts:1516-1520` reads `run-config.ts#shardParityCheckEnabledFor` (:348-350); no CLI/tool/config writer sets `shardParityCheckEnabled` (grep of `src/`).
- **Why:** the only runner wire into the sharded close is unreachable in default runs, so the parity path is bench/validity-only in practice.
- **Fix:** expose the flag or run the notice on a sampled cadence by default.
- **Evidence:** source-verified.

## F3 [Low] Default shard count is 1

- **Where:** `pool.ts#nightCloseShardedInline` (:61) `input.shardCount ?? 1`.
- **Why:** a caller omitting it tests a single shard while the result says `fallback: false`.
- **Fix:** require the count explicitly and label it `shardCount`.
- **Evidence:** source-verified.

## F4 [Low] Bit-identity is unproven for multiple fields

- **Where:** `recombineNightClose` (`pool.ts:99-117`) merges partials sorted by key; `referenceNightClose` (`kernels.ts:51-67`) sums raster order. The harness input is one field/raster/herd (`performance.ts:489-508`).
- **Why:** float addition is order-sensitive; multi-field inputs may diverge while the published case passes.
- **Fix:** add a multi-field parity case.
- **Evidence:** source-verified.

## F5 [Low] Parity rides a timing sample

- **Where:** `performance.ts:548-585` attaches `parity`/`parities` to the `grid_night_close` `PerformanceSample`.
- **Why:** the verdict is not a standalone artifact and is easy to miss.
- **Fix:** publish it separately.
- **Evidence:** source-verified.

## Verified working

- **source-verified** the harness compares sync vs inline sharded at 1/2/4/8 shards with `Object.is` and records both values, digests, worker counts and per-count pass (`performance.ts:217,548-585`).
- **source-verified** both close paths are pure computations over arrays and never touch run state (`pool.ts:39-96`).
- **source-verified** `referenceNightClose` is the single reference authority both paths rely on (`kernels.ts:51-67`).
- **source-verified** the bench surfaces are bench-only (`scripts/bench/parallel-bench.ts`, `parallel-workers.ts`).
