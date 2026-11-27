# Stage 3 — Sharded close

## Question

Does `nightCloseShardedInline` produce a bit-identical result to the reference on the same synthetic input?

## Probe performed

The same `NightCloseInput` object was passed to both paths in one probe process. Observed:

| Path | value | workers | fallback | checksumScalar |
|---|---|---|---|---|
| `nightCloseSync` | `0.8499602575533354` | 0 | true | `0.84996` |
| `nightCloseShardedInline` | `0.8499602575533354` | 1 | false | `0.84996` |

`bitIdentical(strictEq): true`, `bitIdentical(Object.is): true`, `absDiff: 0`, `tolerance1e-9Pass: true`. The input was unchanged after both calls (`inputUnchanged: true`).

## What works

- The two implementations genuinely produce the same float on this input, and the result is bit-identical — stronger than merely "within tolerance." This is the one part of the documented guarantee (`lat.md/spatial-realism.md#Parallel determinism and caching:21`) that holds under observation.
- The sharded path builds partials via `planGridShards`/`planHerdShards` + `gridShardSum`/`herdShardSum` and folds them through the shared sorted merge `recombineNightClose` (`pool.ts:60-94,97-115`), so it is an independent implementation of the same formula, not an alias.

## What is broken or missing for an AI agent

- Bit-identity is only demonstrated for this fixed synthetic ramp and by the unit test at `tests/unit/parallel-determinism.test.ts:52-66` (which compares `checksumScalar` 6dp values, not raw bits). No run-derived, multi-layer raster is compared bit-for-bit.
- The result's `workers: 1` is fixed regardless of any input: `nightCloseShardedInline.length === 1` (probe), i.e. it takes only `input` and has no worker parameter. "Sharded" here means one shard, not parallel execution.

## Fix

1. Change the harness comparison from `Math.abs(...) > 1e-9` (`performance.ts:370`) to `Object.is(...)` so the published guarantee matches the bit-identity claim.
2. Add a fixed-seed bit-identity test over a real `FieldGrid` with all 12 layers and multiple fields, not just the synthetic ramp.

## Evidence citations

Probe fields `sync.value`, `sharded.value`, `bitIdentical(strictEq)`, `bitIdentical(Object.is)`, `absDiff`, `inputUnchanged`, `arity.nightCloseShardedInline`; `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline:60-94`, `#recombineNightClose:97-115`; `tests/unit/parallel-determinism.test.ts:52-66`.
