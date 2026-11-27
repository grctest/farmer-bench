# Stage 2 — Canonical hash

Trace `canonicalHash` and confirm a single deterministic serialization feeds the state hash.

## Intent

`lat.md/provenance-integrity.md#Canonical hashing` says canonical JSON + SHA-256 gives stable identity independent of key order or locale. `lat.md/design-decisions.md#Determinism first` says wall-clock time is excluded from state and hashing. `lat.md/core-primitives.md#Random draws and canonical hashing` names `CANONICAL_VERSION`, `sha256HexUtf8`, and `canonicalStringifyCached`. `lat.md/design-decisions.md#Hash order` requires UTF-16 code-unit ordering, never `localeCompare`.

## What works

- `src/farmbench/core/canonical.ts#canonicalHash:37-45` wraps `canonicalStringify(value)` with an explicit version domain `farmbench-canonical-json-v${CANONICAL_VERSION}\0` before SHA-256 — so cross-format reuse is blocked.
- The encoder (`canonical.ts#encode:64-164`) sorts object keys with `compareCodeUnits` (line 180), sorts Map entries and Set values, rejects non-finite/unsafe-integer numbers, symbol keys, accessors, cyclic references and non-plain prototypes. It normalises `-0` to `0`. This is a genuinely deterministic serializer.
- `canonicalHashCached` (`canonical.ts:48-56`) uses the same bytes through a `WeakMap` subtree cache; docs claim byte-identical output.
- **Probe (seed 1):** `canonicalHash(opening) === canonicalHashCached(opening) === 42f76096…`; rebuilding the state object with reversed top-level key insertion order produced the same hash (`keyOrderIndependent: true`).

## What is broken or missing

- **Two hash wrappers over one serializer.** State snapshots are hashed with `sha256HexUtf8(canonicalStringifyCached(state))` in `src/farmbench/persistence/run-store.ts:854-855,911-913` and `src/farmbench/persistence/snapshot-storage.ts:73-74,249`, while manifests/facade use `canonicalHash` with the `farmbench-canonical-json-v1\0` prefix. Both are deterministic, but a reader comparing `replay` frame `stateHash` values to `manifest.json#stateHash` will see different digests for the same state. `lat.md/provenance-integrity.md#Snapshot integrity` describes one chain; the code has two hash domains with no documented equivalence.
- **The cached path is unsafe under in-place mutation.** `canonicalHashCached` keys its `WeakMap` by object identity (`canonical.ts:16,99-100,159`), so mutating a cached object makes `canonicalHashCached` disagree with `canonicalHash`. `createSession` mutates state in place (`src/farmbench/runner/dispatcher.ts:366-377`, adding `extendedSystems.marketRhythm`), which violates `lat.md/design-decisions.md#Immutable state`. **Probe (seed 1, probe D):** after `stateHash(run.state)` cached the opening state, `createSession(run)` changed the state, and a fresh `canonicalHash(run.state)` returned `fb1aed98…` while `stateHash` kept returning `7952f8be…` (`cachedStale: true`). This is the concrete mechanism behind finding F2; see [03-facade-hash.md](03-facade-hash.md).

## Fix

1. Choose one hash domain for state identity: make run-store/snapshot-storage call `canonicalHash` (or have `sha256HexUtf8` take the versioned prefix), and document that replay frames and manifests share one digest.
2. Remove the cache's correctness dependency on immutability — either invalidate on write (structural sharing with frozen objects) or drop `canonicalHashCached` for state hashing and keep it only for provably immutable prompt/catalog payloads.
3. Make `createSession` build a new state object instead of mutating `run.state.extendedSystems`, restoring the documented immutable-state contract.

See findings F2 in [findings-and-fixes.md](findings-and-fixes.md).
