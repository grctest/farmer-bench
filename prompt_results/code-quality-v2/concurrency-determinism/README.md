# Concurrency determinism — audit index

Analysis-only audit of canonical-outcome stability under provider-session concurrency. No code was changed.

## Evidence basis

- **Source-verified**: `runner/semaphore.ts`, `runner/session-commit.ts`, `runner/session-snapshot.ts`, `runner/phase-advance.ts`, `runner/dispatcher.ts#createSession`, `engine/spatial/parallel/pool.ts`, `kernels.ts`, `shards.ts`, `core/canonical.ts`, plus cited `lat.md` sections.
- **Runtime-probed**: fixed-seed in-memory probes (`--seed 1` equivalent), `bun run check`/`types`/`arch`, `bun run reference:check`, `node_modules/.bin/lat check`. No live provider was invoked and no run artifacts were written.

## Documents

| File | Step |
|---|---|
| [step-1-concurrency-inventory.md](step-1-concurrency-inventory.md) | Concurrency inventory |
| [step-2-interleaving-invariance.md](step-2-interleaving-invariance.md) | Interleaving invariance |
| [step-3-checkpoint-arithmetic.md](step-3-checkpoint-arithmetic.md) | Checkpoint arithmetic |
| [step-4-sharded-vs-inline-close.md](step-4-sharded-vs-inline-close.md) | Sharded vs inline close |
| [step-5-validation.md](step-5-validation.md) | Validation |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings |

## Verdict

**Locks and arithmetic are sound; the shared-state boundary is not.** Semaphore FIFO/abort semantics, checkpoint `Math.max` merging, transcript slicing/trimming, and snapshot completeness all check out in source. Two real gaps: `createSession` mutates the shared `run.state` outside any lock, and worker-count parity is proven only at 6-dp checksum level — raw night-close floats diverge by ~1e-16 at 2/4/8 workers. The doc claim of "bit-identical" is accurate only for the `--workers=0` vs inline (`workers=1`) pair.
