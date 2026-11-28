# Replay determinism — hash-and-dedupe farmer

审计路径 5: replaying the deduplicated run must reproduce identical hashes.

## Intent (lat.md)

`lat.md/provenance-integrity.md#Snapshot integrity` and `lat.md/remediation-state.md#Baselines` present a single "state hash" chain across snapshots, manifests and archives. `lat.md/runner-internals.md#Observation and result caching` covers cached views.

## Current source

- `src/farmbench/persistence/snapshot-storage.ts:9,72-73` — snapshot digest = `sha256HexUtf8(canonicalStringify(state))`, **unprefixed**.
- `src/farmbench/persistence/run-store.ts:863-864,920-921,948` — run-store digests use the same unprefixed form.
- `src/farmbench/persistence/run-manifest.ts:4,62,111` — manifest `stateHash` = `canonicalHash(state)`, which prefixes `farmbench-canonical-json-v1\0` (`canonical.ts:37-45`).
- Each reader recomputes its own formula, so each artifact is internally sound, but the two `stateHash` values are never equal and no cross-check exists between them.

## Observed state / rejection codes / score effect

- **source-verified:** replay of a snapshot row reproduces the unprefixed digest; replay of a manifest reproduces the prefixed digest; nothing compares the two. A deduplicated commit keeps both internally consistent — determinism within each family holds.
- **runtime-probed:** the standalone `canonical.ts` probe confirmed `canonicalHash` and `canonicalHashCached` produce the *same* prefixed digest for an unmutated value (both are byte-identical by design), so the two-family mismatch is specifically the unprefixed `sha256HexUtf8(canonicalStringify(state))` family vs the prefixed `canonicalHash` family — not a `canonicalHash`/`canonicalHashCached` split.
- **Rejection codes:** none for the cross-artifact mismatch; `ROW_HASH_MISMATCH` only fires within a family.
- **Score effect:** none directly; the risk is interpretive — a reader comparing snapshot `state_hash` to manifest `stateHash` will always see a false mismatch.

## Verdict

**PARTIAL — finding F-3 (MEDIUM).** Replay is deterministic per artifact, but the documented single "state hash" chain is implemented as two different digest formulas with no cross-check.

## Fix (proposal only)

Choose one authority — preferably `canonicalHash(state)` — for the snapshot column, run-store rows and the manifest field, and migrate existing rows through `persistence/migrations.ts` with a one-time backfill. If compatibility forbids a migration, state explicitly in `lat.md/provenance-integrity.md#Snapshot integrity` that the persisted snapshot digest and the manifest `stateHash` are deliberately different formulas and must not be compared. Keep read-time re-derivation unchanged.

**Evidence:** source-verified + runtime-probed (digest identity).
