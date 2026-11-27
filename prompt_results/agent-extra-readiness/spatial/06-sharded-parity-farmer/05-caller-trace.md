# Stage 5 — Caller trace

## Question

Who calls each close path, and is either reached from the runner tick?

## Live-caller chains

| Symbol | Live callers found | Runner tick? |
|---|---|---|
| `pool.ts#nightCloseSync:41` | `validity/performance.ts:368` (profile), `scripts/bench/parallel-bench.ts:171,228,288`, `scripts/bench/parallel-workers.ts:41,222`, `scripts/bench/year-proof.ts:136,167`, `tests/unit/parallel-*.test.ts` | **No** |
| `pool.ts#nightCloseShardedInline:60` | `validity/performance.ts:369,378`, `scripts/bench/parallel-workers.ts:42,223`, `tests/unit/parallel-*.test.ts` | **No** |
| `pool.ts#recombineNightClose:97` | `scripts/bench/parallel-workers.ts:79,284` | **No** |
| `kernels.ts#referenceNightClose:60` | `pool.ts:43` (sync only), `tests/unit/parallel-determinism.test.ts:64` | **No** |
| `kernels.ts#hashF32:83` | `scripts/bench/parallel-bench.ts:179,242` only | **No** |
| `kernels.ts#checksumScalar:95` | `scripts/bench/parallel-bench.ts:242,249,348,378`, `scripts/bench/year-proof.ts:187,208,215,233`, unit tests | **No** |
| `io.ts#benchNightClose:179` | **None** — formally unused (`scripts/unused-exports-baseline.json:163`) | **No** |
| `validity/performance.ts#runPerformanceProfile:335` | **None** — formally unused (`scripts/unused-exports-baseline.json:251`); only `tests/unit/zz-todo-v3-contracts.test.ts` calls it | **No** |
| `validity/performance.ts#comparePerformanceProfile:516` | `tests/unit/zz-todo-v3-contracts.test.ts:279` only; baseline default at `:518` | **No** |

A repo-wide grep for all close/shard symbols over `src/farmbench/runner/**/*.ts` returned **no files**. `scripts/validity-gates.ts#runSelfCheck:173` calls only `runPerformanceSuite()`, which measures tick/observation/scoring/dispatch/provider-day budgets (`performance.ts:153-191`) and never calls `runPerformanceProfile` or either close path.

`src/farmbench/validity/nightly-harness.ts#buildNightlyArtifact:357-367` wraps a `BlockingReport` of randomized examples/driver samples (`lat.md/validity.md#Nightly harness:13-17`); it has no grid/parity/performance field (grep for `grid|nightClose|parity|performance|shard|hashF32` found no such content in the artifact section).

## What works

- The call graph is small and auditable; every close-path caller is a test, a bench script, or the (uncalled) profile harness. No hidden production mutation path exists.
- `lat.md/engine-support.md#Zone commits and spatial health:59` correctly names `benchNightClose` as a bench surface — but does not note it has no caller at all.

## What is broken or missing for an AI agent

- A published helper with no caller is a defect. `benchNightClose` and `runPerformanceProfile` are both dead exports; the "nightly parity result" described in `lat.md/validity.md#Performance profile evidence:39` has no publisher.
- Neither close path can influence a run's score, settlement, or tool decision — parity is a measurement that cannot change a decision.

## Fix

1. Call `runPerformanceProfile` + `comparePerformanceProfile` from `scripts/validity-gates.ts#runSelfCheck` and `#runCollection`, persist the profile and a parity verdict as evidence, and remove both symbols from `scripts/unused-exports-baseline.json` (lines 251-252).
2. Either wire `benchNightClose` into a real grid snapshot check (and remove it from the unused baseline at line 163) or delete it and its `lat.md/engine-support.md` mention.

## Evidence citations

Repo-wide `grep` over `src/farmbench/runner/**/*.ts` (no matches); `scripts/validity-gates.ts:173`; `src/farmbench/validity/nightly-harness.ts#buildNightlyArtifact:348-367`; `scripts/unused-exports-baseline.json:163,251-252`; `lat.md/validity.md#Performance profile evidence:35-39`.
