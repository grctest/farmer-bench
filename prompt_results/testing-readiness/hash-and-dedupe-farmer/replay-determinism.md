# Path 5 — Replay determinism

**Verdict: GUARDED for the serialization layer; PARTIAL for an executed replay (not performed in this audit).**

## Intent

`lat.md/provenance-integrity.md#Canonical hashing` (lines 13-15) says canonical serialization rejects unstable inputs, sorts keys by UTF-16 code units, and uses the `farmbench-canonical-json-v1` prefix. `lat.md/design-decisions.md#Determinism first` (lines 11-17) says canonical serialization excludes object-key order so replays are bit-identical, and the cached stringify uses a WeakMap to skip unchanged subtrees. The prompt requires that replaying the deduplicated run reproduce identical hashes.

## Reality (source-verified)

- `src/farmbench/core/canonical.ts:11-13,63-181` — `canonicalStringify`/`encode` sorts object keys via `compareCodeUnits` (UTF-16), type-tags Maps/Sets, and rejects non-finite/unsafe numbers, `-0`, cycles, accessors, symbol keys and non-plain prototypes. This is the same function used by both `canonicalHash` (`:37-45`) and the snapshot writer (`snapshot-storage.ts:72`).
- `src/farmbench/core/canonical.ts:16-27` — `CANONICAL_STRING_CACHE` is a WeakMap of subtree strings; `:19-23` states its output is byte-identical to `canonicalStringify`, so a cache hit is a memo result, not a different hash. `:53-55` confirms `canonicalHashCached` deliberately bypasses it.
- `src/farmbench/persistence/snapshot-storage.ts:77-82` — a deduplicated commit reuses the existing row rather than writing a second one, so replay does not encounter a divergent derived id.
- `src/farmbench/persistence/archive.ts:250-257` and `src/farmbench/season/manifests.ts:98,107` re-derive hashes from bytes, which is the mechanism a replay check would use.
- **Not verified:** no replay was executed. A full replay would need the Bun-based `bun run reference:year` / `check-reference-year.ts` stack; Bun is not on `PATH` in this shell, and a Node 26 TS-import smoke test failed intermittently with `EIO`. The determinism verdict here is therefore structural, not runtime-probed.

## Observed effect

Nothing in the inspected code allows the two commits of identical state to produce different canonical bytes, so the dedup path is compatible with hash-stable replay. The cache layer is memo-only. The absence of a live replay probe is recorded rather than glossed over.

## Classification

| Check | Class |
|---|---|
| Canonical byte stability across key order / machines | guarded (source) |
| Memo cache cannot change a hash | guarded (source) |
| Replayed run reproduces identical hashes | not probed |

**Runtime probe:** not run.
