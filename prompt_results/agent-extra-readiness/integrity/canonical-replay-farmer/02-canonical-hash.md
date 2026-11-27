# Stage 2 — Canonical hash

**Design claim.** `lat.md/provenance-integrity.md#Canonical hashing`: `canonicalHash` is the single canonical serialization source; `canonicalHashCached` delegates to it with no identity cache; `canonicalStringifyCached` holds the separate subtree cache.

**Source-verified implementation.** `src/farmbench/core/canonical.ts`:
- `canonicalStringify` (`:11-13`) → `encode(value, new Set<object>())`;
- `encode` (`:63-163`) rejects non-finite/unsafe-integer numbers, `-0` is normalized to `0` (`:76-86`), circular references (`:94-96`), symbol keys (`:134-137`), accessor properties (`:147-155`), reserved `$farmbenchType` tag (`:140-144`), non-plain prototypes (`:129-132`); Map entries/Set values sorted (`:106-128`);
- key order is by UTF-16 code units via `compareCodeUnits` (`:165-181`), never `localeCompare`;
- `canonicalHash` (`:37-45`) prefixes `farmbench-canonical-json-v${CANONICAL_VERSION}\0` (`CANONICAL_VERSION = 1`, `:8`) and SHA-256s the bytes with `@noble/hashes`;
- `canonicalHashCached` (`:53-55`) simply returns `canonicalHash(value)` — no cache, so in-place mutations are visible;
- `canonicalStringifyCached` (`:16-27`) uses a `WeakMap` identity cache and is used only where callers keep objects immutable.

**Live callers.** `engine/facade.ts#stateHash:398`, `persistence/run-manifest.ts:61,102`, `season/manifests.ts:103,110`, `persistence/archive.ts:149,256,519`, `runner/results.ts` (via manifests), `validity/*`, `catalog/loader.ts:159,338`, etc. No divergent hashing implementation was found in the cited paths.

**What works.** A single deterministic serializer/hash feeds state, manifests, archives and provenance; key insertion order and locale cannot change a digest.

**What is broken/missing.** `canonicalStringifyCached` exposes a cache whose correctness depends on caller immutability (`core/canonical.ts:19-27`); if a caller mutates a cached object, bytes can go stale. The docs warn about this, but no guard enforces it.

**Fix.** Restrict `canonicalStringifyCached` to internal hot paths with frozen objects, or key the cache by a structural version counter.

**Evidence class:** source-verified. No runtime probe run.
