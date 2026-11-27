# Step 2 — Interleaving invariance

**Runtime-probed** (in-memory, no files written, no provider):

```
two independent seed-1 runs byte-identical: true
createSession mutates run.state: true
```

Method: `await createRun({ seed: '1' })` twice; compare `canonicalHash(state)`. Then `createSession(runA)` and compare `canonicalHash(runA.state)` before/after. Full transcript/idempotency-envelope interleaving comparison across concurrent provider sessions was **not run** — it requires a provider session harness and would need operator authorization for a live provider; no such claim is made here.

## Source-level invariance reasoning

- Pure draws: `src/farmbench/core/rng.ts#uniform` is stateless, addressed by `(seed, stream, day, phase, index)`; no scheduler-order dependency in the draw itself.
- Canonical ordering: `src/farmbench/core/canonical.ts#encode` sorts object keys via `compareCodeUnits`; `Set`/`Map` entries are sorted before serialization (lines 106-127, 146).
- Tick order: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` is fixed and `assertSameSystemSet` rejects subsets/extras.
- Grid checksum: `src/farmbench/engine/spatial/grid-tick.ts#gridLiveChecksum` sorts store keys before hashing (line 211), so snapshot iteration order cannot leak into the checksum.

## Where a scheduling decision could still leak

`createSession` in-place mutation (step 1) is the only observed shared-state write outside a lock. If an identity-keyed canonical cache is enabled (`canonicalHashCached` → `canonicalStringifyCached`), a hash taken by session A before session B's `createSession` mutation can be stale. This is a real interleaving hazard even though the mutation itself is deterministic when performed once. Proposed fix in `findings-and-fixes.md`.

## Transcript / idempotency

`session.transcript` and `session.idempotency` are session-local (`ToolSession` created per `createSession`), so interleaving across sessions cannot cross-contaminate them; snapshots restore both from captured copies. No failure observed in source.
