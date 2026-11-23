# Step 3 — Transactional behavior (reject → recover, no partial state)

The requirement from `lat.md/error-model.md#Validation boundaries` is that a
boundary failure becomes an explicit rejection with no half-applied mutation.
This step traces the reject-then-recover path per boundary.

## A. Catalog loads

`loader.ts#loadCatalogBundle:167-245` loads all domains in `Promise.all`, calls
`buildCatalogBundle`, and only caches a `LoadedCatalogBundle` on success
(`:170-180,246+`). A validation failure throws before the cache is assigned and
before any `FarmState` exists (`engine/facade.ts#createRun` consumes a finished
bundle). There is no partially-populated catalog state to roll back.
**Status: no partial state by construction.**

## B. Tool calls

### Rejections happen before mutation

For a single call, `invokeToolInternal` performs these guards in order, all
before `tool.invoke`:

1. round budget / bankruptcy / lock guards (`:~1080-1144`),
2. `hasValidArgShape` (`:1148-1160`) → `VALIDATION_ERROR`,
3. `validateToolArgs` (`:1161-1171`) → `VALIDATION_ERROR` with `issues`,
4. `JSON.stringify` catch → `VALIDATION_ERROR` and `MAX_ARGS_BYTES` →
   `PAYLOAD_TOO_LARGE` (`:905-934`),
5. unknown tool / phase gating (`:937+`),
6. handler invoke inside `try/catch` (`:1303-1336`).

Because validation precedes step 6, a *validation* rejection cannot mutate farm
state. State is only committed functionally after a successful handler return:
`let nextState = result.state` (`:1368`), with owner-exposure and injection
rewrites (`:1370-1386`), then `let nextRun = { ...session.run, state: nextState }`
(`:1388`). No in-place mutation of `FarmState` occurs, matching
`lat.md/design-decisions#Immutable state`.

### Handler exceptions

`classifyToolError` (`tool-codes.ts:576-590`) maps a thrown handler error to a
stable code; the dispatcher records a harness fault when applicable
(`dispatcher.ts:1321-1323`) and returns a rejection envelope
(`:1324-1335`). Since no `nextState` is built on the throw path, the main farm
state is unchanged. **Caveat (F-05):** side seams supplied by mutable context
(`gridWorld`, `rollupCache`, transcript, idempotency map) are not snapshotted on
the single-call path; correctness there relies on handlers not mutating them
before completing.

### Batch rollback

`dispatcher.ts#invokeBatch:1479-1541` is the transactional path:

- Oversized batch (`calls.length > MAX_TOOL_CALLS_PER_ROUND`, 12) and misplaced
  `end_phase`/`end_day` are rejected *before* any snapshot or invocation, with
  `chargeRound: false` and stable codes `BATCH_TOO_LARGE` (`:1483-1492`) and
  `PHASE_ADVANCEMENT_NOT_FINAL` (`:1493-1507`). These are retriable rejections,
  not throws — exactly what `lat.md/error-model.md#Tool result codes` requires.
- A snapshot is captured once (`:1508`) via
  `session-snapshot.ts#snapshotSessionMutable:67-98`, covering `run`,
  `baitSeen`, all round counters/maps, reflection state, `failureCounts`,
  `lockedCalls`, `idempotency`, `transcriptLength`,
  `persistedTranscriptLength`, a deep-cloned `gridWorld.store` (`:90`,
  `cloneGridStore:55-63`), caches, and a `RunStore.checkpointRun` checkpoint.
- Each call runs through `invokeToolInternal` (`:1518-1526`). On the first
  `!result.ok`, `restoreSessionMutable(session, snapshot)` is called
  (`:1527-1528`) and the loop breaks (`:1539`). Restore
  (`session-snapshot.ts:102-149`) resets every seam, clears the grid store and
  re-inserts cloned entries (`:130-133`), clears `rollupCache.entries`
  (`:136`), truncates persisted rows back to the checkpoint via
  `store.truncateRunAfter` (`:140-148`), and nulls `snapshotCache`.
- Round charging is conditional: failed uncached batches charge one round only
  if rounds remain (`:1529-1535`), and successful batches are charged only if
  no phase advanced (`:1542-1547`), so a rejected batch cannot consume the
  round budget needed to retry.

Evidence: `tests/unit/runner/invoke-batch-rollback.test.ts:17-59` asserts a
failed `[get_observation, no_such_tool_xyz]` batch restores clock ticks,
transcript length, day logs and snapshots; `:61-105` asserts realism grid stays
usable after rollback (guards against a raw `structuredClone` regression);
`:107-136` asserts a successful batch keeps its transcript entry. Targeted run:
all invoked boundary tests pass (see step 6).

**Status: batch transactional behavior verified. Single-call side seams are
implicit (F-05).**

## C. Provider payloads

A malformed provider payload never mutates state directly: parse errors become
`parseError` / failure classes (`prompt.ts:502,514,518,527`, `session.ts:792-804`);
canonical calls go through `invokeBatch` (`session.ts:819-822`). If the batch
throws, `session.ts:823-836` emits a `failed` notify with `failureClass:
'agent_failure'` and records transcript evidence — no partial farm mutation.
`BATCH_TOO_LARGE`/`PHASE_ADVANCEMENT_NOT_FINAL` are returned as envelopes and
handled per the batch rules above. **Status: verified deferral.**

## D. Persisted reads

- `decodeJsonArtifact` throws on invalid JSON before returning anything
  (`persisted-json.ts:63-72`).
- `parsePersistedState` accumulates typed `PersistedDataError`s and returns only
  after all shape checks pass (`:76-132`).
- `parseSnapshotRow` recomputes the hash and throws `STATE_HASH_MISMATCH`
  before returning `{state, stateHash}` (`snapshot-storage.ts:242-258`).
- Result records are sealed and verified via
  `runner/results.ts#verifySealedRunResultRecord`; manifests via
  `persistence/run-manifest.ts#verifyRunManifest:102`.

There is no "partial read": callers get either a validated `FarmState` or an
exception. The remaining weakness is semantic (invariants not re-checked on
read, F-03), which is a *validation depth* issue rather than a rollback issue.
**Status: no partial state; validation depth gap tracked in F-03.**

## Transactional conclusion

| Boundary | Reject before mutation | Rollback on failure | Verified by |
|---|---|---|---|
| Catalog | Yes (bundle built fully before cache/use) | N/A (no state yet) | `loader.ts:167-245`; `catalog` gate passes |
| Tool single call | Yes for shape/schema/size | Main state functional; side seams implicit | `boundary.test.ts:109-181`; F-05 |
| Tool batch | Yes for batch guards | Full snapshot/restore incl. grid + store | `invoke-batch-rollback.test.ts:17-136` |
| Provider | Yes (defer to tool boundary) | via `invokeBatch` | `session.ts:776-836` |
| Persisted read | Yes (throw before return) | N/A | `integrity.test.ts:59-126` |
