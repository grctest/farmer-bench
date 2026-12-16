# Stage 4 — Canonical envelope construction

Question: trace `toCanonical` and `parseCanonicalEnvelope` to confirm envelopes are built and validated at boundaries.

## What works

- `src/farmbench/engine/state/canonical.ts#toCanonical`, `#parseCanonicalEnvelope`, `#encodeCanonical`, `#hashCanonical` and `#roundTripCanonical` are well-formed helpers over a `version + kind + payload` record with key-order-independent hashing (source-verified).
- The actual commit/read boundary uses `src/farmbench/core/canonical.ts#canonicalStringify` + `sha256HexUtf8` for snapshot hashes (`snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow`) and `canonicalHash` for domain-prefixed digests.

## What is broken or missing

- No production seam calls the envelope helpers: grep finds only `src/farmbench/engine/state/model-canonical.ts`, whose `toModelCanonical`/`hashModel`/`roundTripModel` are called only by `tests/property/engine/state-canonical.test.ts`. `lat.md/state-model.md#Canonical envelopes` documents this explicitly. They are dead code in the live boundary (F2).

## Evidence

- Source-verified: grep for the five symbols; `state-model.md#Canonical envelopes`; `model-canonical.ts` header.
