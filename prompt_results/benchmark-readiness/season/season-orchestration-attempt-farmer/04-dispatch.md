# 4. Dispatch

## Contract
`orchestrateSeason` bounds concurrency by `MAX_PARALLEL_RUNS_CAP` and an optional per-provider `ProviderSemaphore`, keeps attempts in stable order, and associates results with declared attempts (`lat.md/scoring.md#Season orchestration`).

## Evidence
- Code: `src/farmbench/season/orchestration.ts#orchestrateSeason`:
  - sorts `ordered` by `runId`; `effectiveParallel = min(maxParallel, MAX_PARALLEL_RUNS_CAP, ordered.length)`;
  - builds a `ProviderSemaphore(perProviderLimit)` per provider;
  - outcomes are sorted by `attempt.runId` before settling.
- Probe: `season1.effectiveParallel: 2` for `maxParallelRuns: 2`.
- Probe: `season1.manifests: 2` with matching `contentHash`.

## What works
- Concurrency is hard-capped and per-provider-limited; aborted signals return early.
- Results stay associated with the declared attempt (`outcomes.push({ attempt, ... })`) and re-sorted for deterministic medians.

## Gaps
- `readMaxParallelRuns` is a dead wrapper (`options.maxParallelRuns ?? 1` reached only after the caller already defaulted it); harmless.
- Provider semaphore release happens in `finally`, so an exception cannot leak a permit.

## Fix
- None required; optional cleanup of `readMaxParallelRuns`.

