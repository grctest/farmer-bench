# Stage 1 — Orientation

Do status tools disclose session limits, failing-batch risk and snapshot seams before the agent calls?

## Intent (docs)

`lat.md/runner-internals.md#Session snapshots and perturbation`: batch rollback snapshots every mutable seam; `lat.md/runner-internals.md#Guards, limits, and validation`: published numeric caps.

## Source-verified

- `src/farmbench/runner/limits.ts` publishes `MAX_TOOL_CALLS_PER_ROUND = 12`, `MAX_TRANSCRIPT_ENTRIES = 5_000`, `MAX_PARALLEL_RUNS_CAP = 32`. **[source-verified]**
- `src/farmbench/runner/dispatcher.ts#invokeBatch:1620-1634` enforces `BATCH_TOO_LARGE` and `PHASE_ADVANCEMENT_NOT_FINAL`. **[source-verified]**
- `src/farmbench/runner/semaphore.ts#ProviderSemaphore.active/waiting:44-52` exposes contention internally. **[source-verified]**
- `src/farmbench/engine/observe.ts#buildObservation:2546` surfaces `rounds` but no batch limit, semaphore contention, transcript tail or rollback-policy field. **[source-verified]**

## Verdict

**Partial.** Internal limits exist and are enforced; the agent cannot see them through `get_observation`. Medium-severity observability gap (F4).
