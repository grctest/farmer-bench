# Findings and fixes — hash-and-dedupe farmer (re-run)

Severity is relative to the audit question: *can in-place mutation plus a duplicate commit desynchronise hashes and derived timeline rows?* All fixes are **proposals only**; no code, fixture, artifact or doc was edited. Every finding was re-verified against the current tree; resolved items are listed separately.

## Ranked open findings

### F-1 (HIGH) — `stateHash` now returns a stale digest after in-place mutation (regression)

`src/farmbench/engine/facade.ts:398-400` delegates to `canonicalHashCached`, which now serializes through the identity-keyed `CANONICAL_STRING_CACHE` (`src/farmbench/core/canonical.ts:16-27,53-57`; `encode` returns cached subtrees at `:100-101` and caches the root at `:160`). A mutation on the same object leaves the cached digest unchanged. The prior audit's "stateHash cannot go stale" conclusion is invalid on current source; the docs disclose the immutability assumption but the prompt's tactic violates it. **Evidence: runtime-probed + source-verified.** Runtime: hash `09ca647b…c84e720f26` before and after `cashCents += 12345`; uncached `canonicalHash` changed.

**Fix:** make `stateHash` call uncached `canonicalHash`, or add a cache-generation counter checked by `canonicalHashCached` and bumped at mutation seams. Add a regression asserting a changed hash after in-place mutation; keep the facade comment truthful.

### F-2 (HIGH) — Observation cache is not invalidated by in-place state mutation

`src/farmbench/engine/observe.ts:637-639` keys a `WeakMap` by state identity; `observationCacheKey` (`:642-666`) contains no state digest; `cachedObservation` returns the cached object (`:683-685`). Runtime probe: `cachedObservation(state).cashCents` stayed `10,000,000` after state cash became `10,012,345`; same object returned. Prompt check 4 fails. **Evidence: runtime-probed + source-verified.**

**Fix:** include `stateHash(state)` in `observationCacheKey` (optionally accept a precomputed digest), or expose `invalidateObservationCache(state)` and call it from facade mutation seams; add a same-object mutation regression. Preserve FIFO eviction.

### F-3 (MEDIUM) — Snapshot/run-store and manifest use different state-hash digest authorities

`src/farmbench/persistence/snapshot-storage.ts:72-73` and `run-store.ts:863-864,920-921` store `sha256HexUtf8(canonicalStringify(state))` (unprefixed); `run-manifest.ts:62,111` uses prefixed `canonicalHash(state)`. Each artifact is internally sound, but the "single state hash chain" in `lat.md/provenance-integrity.md#Snapshot integrity` is two formulas with no cross-check. **Evidence: source-verified.**

**Fix:** unify on `canonicalHash(state)` with a migration/backfill, or document the two formulas explicitly in `lat.md/provenance-integrity.md#Snapshot integrity`.

### F-4 (LOW, input hygiene) — Prompt section 4 cites the wrong cache module

`src/farmbench/runner/observability.ts` contains no cache (it is `applyObservability` fidelity transforms); the cache is `src/farmbench/engine/observe.ts#cachedObservation`. `lat.md/runner-internals.md#Observation and result caching` cites it correctly. **Evidence: source-verified.** The prompt file is an input and was **not** edited.

**Fix:** update `testing_prompts/50-hash-and-dedupe-farmer.md` section 4 to cite `engine/observe.ts#cachedObservation` / `#observationCacheKey`; optionally add an `@lat:` reference at the cache definition.

## Now fixed / held since the prior audit (source-verified)

- **Snapshot dedupe** still uses `(run_id, tick, state_hash)` with a unique index and `SELECT`-before-insert (`snapshot-storage.ts:72-84`); no duplicate derived rows from that path.
- **Chain verification** is unchanged and now stronger: `verifyRunManifest` calls `assertStateInvariants` before hash comparison (`run-manifest.ts:80-88`); snapshot/ledger/event rows throw `ROW_HASH_MISMATCH` on drift (`snapshot-storage.ts:240,328-350`).
- **`canonicalHash` (uncached)** still recomputes correctly (runtime-probed): the regression is isolated to the cached facade path, not the core serializer.
- **The prior F-3 "wrong module" finding in `lat.md` is not present** — the doc already cites `engine/observe.ts`; only the prompt input is stale.

## What held (do not regress)

- Canonical serialization is locale-independent and rejects unsafe values (`canonical.ts:78-88,131-159,167-183`).
- `canonicalHash` and `canonicalHashCached` are byte-identical for unmutated objects (runtime-probed), so the optimization itself is not harmful for immutable state updates.
- Archive/manifest/snapshot verification fails closed; no golden or reference artifact was regenerated.

## Validation performed

- Seven documents rewritten under `testing-readiness/hash-and-dedupe-farmer/`; no other repo file changed.
- **runtime-probed:** Node 26 + minimal `Bun.Glob`/`Bun.file` shim, read-only, via `createRun` on seed 1 — stale `stateHash` and stale `cachedObservation` confirmed. **source-verified:** direct reads of `canonical.ts`, `facade.ts`, `observe.ts`, persistence modules and `lat.md`. **committed-artifact:** none relied upon for these findings. No live provider was called.
