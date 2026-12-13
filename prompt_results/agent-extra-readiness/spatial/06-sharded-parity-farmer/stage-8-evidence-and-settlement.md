# Stage 8 — Evidence and settlement

Question: does the harness publish a comparison of two real implementations with a trustworthy verdict, or is parity asserted without evidence?

## What works

- `runPerformanceProfile` (`src/farmbench/validity/performance.ts:400-474`) computes the sync and sharded closes on the same synthetic input, compares them with `Object.is`, hashes both, and records per-shard-count entries (`shardCount`, `syncValue`, `shardedValue`, `bitIdentical`, digests, worker counts, `pass`) plus an aggregate. The `grid_night_close` sample carries `parity` and `parities` (`:466-474`).
- `lat.md/validity.md#Performance profile evidence` states the verdict is a release-gate input through `comparePerformanceProfile`, which fails on any shard-count mismatch.
- The two implementations are genuinely distinct code paths (reference loop versus shard planning + sorted merge).

## What is weak

- The input is one layer and one field, so the multi-layer stride error is outside the tested surface (stage 3).
- The aggregate `parity` entry copies the first per-count entry and then overrides `shardCount: 0` and `bitIdentical` (`performance.ts:457-465`), so reading `parity` alone can mislead about which count was compared; the `parities` array is the trustworthy detail.
- No golden digest pins the reference implementation, so a shared regression passes.
- No published artifact in this folder records a run; the harness is code only.

## Assessment

The harness is a real two-implementation comparison with a bit-identical verdict, but its coverage is narrower than a multi-layer parity claim needs, and the aggregate summary can obscure the per-count detail.

Runtime behavior: **not re-probed**.
