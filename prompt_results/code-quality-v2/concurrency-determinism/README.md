# Concurrency determinism — re-run audit (current source)

Re-run verdict: **PARTIAL — 2 current findings, 1 previously reported high-severity item fixed.** The shared-state mutation that could leak scheduling into a hash is resolved. The remaining findings are an unqualified "bit-identical" claim in comments/docs and an unsorted snapshot record array.

## Evidence legend
Evidence labels used throughout this folder:
- **[SRC]** source-verified — direct read of current `src/`, `scripts/`, `tests/`, `lat.md/`, or root docs.
- **[RT]** runtime-probed — read-only `bun`/`lat`/test command executed against the current tree.
- **[ART]** committed-artifact — value read from `api-manifest.json`, `tests/golden/*.json`, `scripts/file-size-baseline.json`, etc.
No repository file was modified; every fix below is a prose proposal only.


## Previously reported, now resolved
| Prior finding | Current status | Evidence |
|---|---|---|
| F1 (High): `createSession` mutated shared run state outside the semaphore | **RESOLVED** — `src/farmbench/runner/dispatcher.ts:379-388` clones `run` and `run.state` before defaulting `marketRhythm`; two sessions no longer share a mutated seam | [SRC] |

## Current findings
1. **Medium** — "bit-identical" wording over-claims for worker counts >= 2: `kernels.ts:55-58`, `lat.md/spatial-internals.md:5`, `lat.md/spatial-realism.md:25`, `lat.md/tests/unit.md:43`; the test only compares 6-dp `checksumScalar`. [SRC]
2. **Low** — `session-commit.ts#snapshotSessionGrid:28-43` iterates the grid store in Map insertion order, so the snapshot *array* can inherit scheduling order. [SRC]

## Confirmed accurate (no fix)
- `ProviderSemaphore` FIFO wake, abort-splice, and idempotent release tokens (`semaphore.ts:19-108`). [SRC]
- Checkpoint-id merging via `Math.max` and exact transcript splice/drop arithmetic (`session-commit.ts:68-70,111-112`). [SRC]
- `parallel-determinism` 2/2 and `parallel-rollup-cache` 6/6 pass. [RT]

## Document index
`step-1-concurrency-inventory.md`, `step-2-interleaving-invariance.md`, `step-3-checkpoint-arithmetic.md`, `step-4-sharded-vs-inline-close.md`, `step-5-validation.md`, `findings-and-fixes.md`.
