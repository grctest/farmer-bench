# Sharded-parity farmer audit

Lens: the reference/sharded night-close parity harness actually compares two implementations and publishes a trustworthy result.

**Verdict: PARTIAL** (1 High, 2 Medium, 3 Low)

Premise corrections:
- `nightCloseShardedInline` does **not** hard-code one shard. It reads `input.shardCount ?? 1` (`src/farmbench/engine/spatial/parallel/pool.ts:66-75`) and the harness exercises 1, 2, 4 and 8 (`NIGHT_CLOSE_PARITY_SHARD_COUNTS`, `src/farmbench/validity/performance.ts:210`).
- `src/farmbench/engine/spatial/io.ts#benchNightClose` does not exist in this source. The parity work lives in `validity/performance.ts#runPerformanceProfile`.

The real defect is in the comparison's coverage: the sharded grid kernel strides by `layers` from each shard's start offset, so multi-layer parity is only correct when shard boundaries are layer-aligned. The synthetic input uses `layers: 1`, so the harness cannot see the error.

Evidence policy: source-only audit. No harness run, app run, full test suite or live model provider, per `_rerun/RULES.md`. Runtime behavior is **not re-probed**.

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation: which close path a run uses, worker knob |
| [stage-2-reference-close.md](stage-2-reference-close.md) | `nightCloseSync` and `hashF32` |
| [stage-3-sharded-close.md](stage-3-sharded-close.md) | `nightCloseShardedInline` bit-identity |
| [stage-4-single-shard.md](stage-4-single-shard.md) | Is the sharded path single-shard? |
| [stage-5-caller-trace.md](stage-5-caller-trace.md) | Live callers of both paths |
| [stage-6-cell-fingerprint.md](stage-6-cell-fingerprint.md) | `hashF32` digests across paths |
| [stage-7-run-state-effect.md](stage-7-run-state-effect.md) | Do the close paths mutate run state? |
| [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Is the published verdict trustworthy? |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | Method and coverage limits |

## Core reading

- `lat.md/spatial-realism.md#Parallel determinism and caching`
- `lat.md/spatial-internals.md#Shards and reference close`
- `lat.md/validity.md#Nightly harness`, `#Performance profile evidence`
- `src/farmbench/engine/spatial/parallel/pool.ts`, `shards.ts`, `kernels.ts`
- `src/farmbench/validity/performance.ts`
