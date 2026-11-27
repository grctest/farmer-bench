# Findings and fixes — hash-and-dedupe farmer

Severity is relative to this audit's question: *can in-place mutation plus a duplicate commit desynchronise hashes and derived timeline rows?* All fixes are **proposals only**; no code, fixture, or doc was edited.

## Ranked findings

### F-1 (HIGH) — Observation cache is not invalidated by in-place state mutation

`src/farmbench/engine/observe.ts:664-683` (`cachedObservation`) is a `WeakMap` keyed by the state object; `:632-656` (`observationCacheKey`) has no state digest. An agent that mutates a persisted field on the same object and then reads an observation gets the pre-mutation view, while `stateHash` (`facade.ts:397-399`) reports the new bytes. `lat.md/runner-internals.md#Observation and result caching:93` claims a cached view can never mix two states — true only for *new* objects, not for mutated ones. The prompt's check 4 fails on its exact tactic.

**Proposed fix:** add `stateHash(state)` (or `canonicalHash(state)`) to `observationCacheKey` at `observe.ts:632-656`, accepting an optional precomputed hash from callers that already have one so the digest is not recomputed twice; or expose an explicit `invalidateObservationCache(state)` and call it from the facade's in-place mutation seams. Add a regression that mutates a field on the same state object and asserts the second `cachedObservation` reflects it. Do not change the WeakMap's bounded-FIFO eviction.

### F-2 (MEDIUM) — The cache symbol cited by the prompt is the wrong module

`src/farmbench/runner/observability.ts` contains no cache; it is a fidelity-transform module (`applyObservability` at `:185`). The cache lives at `src/farmbench/engine/observe.ts:664`. A prompt-driven auditor following the citation literally would report a missing symbol rather than the real gap. No current `lat.md` doc makes this exact error — `lat.md/runner-internals.md#Observation and result caching:91` cites `engine/observe.ts` correctly — but the testing prompt's section 4 is stale.

**Proposed fix:** update `testing_prompts/50-hash-and-dedupe-farmer.md` section 4 to cite `src/farmbench/engine/observe.ts#cachedObservation` / `#observationCacheKey` (this prompt file is an input, not an output, so it was **not** edited by this audit). Optionally add an `@lat:` cross-reference at `observe.ts:664` to `runner-internals#Observation and result caching` so future readers land on the right symbol.

### F-3 (MEDIUM) — Snapshot and manifest state hashes use different digest authorities

`src/farmbench/persistence/snapshot-storage.ts:72-73` stores `sha256HexUtf8(canonicalStringify(state))` with no version prefix; `src/farmbench/persistence/run-manifest.ts:61` records `canonicalHash(state)`, which prefixes `farmbench-canonical-json-v1\0` (`canonical.ts:37-45`). `run-store.ts:864,921` also use the unprefixed form. Each reader recomputes its own formula, so each artifact is internally sound, but the two `stateHash` values are never equal and no cross-check exists. `lat.md/provenance-integrity.md#Snapshot integrity:21-23` presents a single "state hash" chain.

**Proposed fix:** choose one authority — preferably `canonicalHash(state)` — for both the snapshot column and the manifest field, and migrate existing rows through the `MIGRATIONS` table (`persistence/migrations.ts`) with a one-time backfill. If compatibility forbids a migration, document in `lat.md/provenance-integrity.md#Snapshot integrity` that the persisted snapshot digest and the manifest `stateHash` are deliberately different formulas and must not be compared directly.

## What held (do not regress)

- `stateHash` recomputes via the uncached canonical serializer (`facade.ts:397-399`, `canonical.ts:37-55`); an in-place mutation cannot produce a stale hash.
- Snapshot dedup uses the documented `(run_id, tick, state_hash)` key with a schema unique index (`snapshot-storage.ts:77-82`, `migrations.ts:200`) and avoids duplicate derived rows.
- Archive/manifest/snapshot/per-row hash verification re-derives every digest and fails closed (`archive.ts:250-257`, `manifests.ts:307`, `snapshot-storage.ts:328-350,243`).
- Canonical serialization is memo-only and locale-independent (`canonical.ts:16-27,63-181`).

## Validation performed

- Seven documents written under `testing-readiness/hash-and-dedupe-farmer/`; no other file changed.
- All findings are **source-verified** by direct reads and symbol searches. **No runtime probe was executed** — Bun is not on `PATH`, and Node 26 TS imports hit intermittent `EIO` errors. No live provider was called.
