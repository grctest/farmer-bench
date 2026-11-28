# Chain validity — hash-and-dedupe farmer

审计路径 3: archives and manifests must remain verifiable after a deduplicated commit.

## Intent (lat.md)

`lat.md/provenance-integrity.md#Snapshot integrity` and `lat.md/persistence.md#Run store` require read-time re-derivation of every stored digest so a mutated payload fails closed.

## Current source

- `src/farmbench/persistence/archive.ts` — `verifyRunArchive` re-derives canonical hashes over manifest/archive members; reader hooks fail closed on mismatch.
- `src/farmbench/season/manifests.ts` — `sealManifestContentHashes` seals content hashes; verification recomputes at `:307`.
- `src/farmbench/persistence/snapshot-storage.ts:240,328-350` — `parseHashedRow` recomputes `sha256HexUtf8(canonicalStringify(decoded))` and throws `ROW_HASH_MISMATCH` when the stored digest disagrees (a null digest marks unverified legacy data).
- **Recently hardened:** `src/farmbench/persistence/run-manifest.ts:80-88` — `verifyRunManifest` now calls `assertStateInvariants(state)` and returns `false` on `TypeError` / `PersistedDataError` before comparing hashes (`:111` still checks `manifest.stateHash === canonicalHash(state)`).

## Observed state / rejection codes / score effect

- **source-verified:** each artifact family re-derives its own digest; a deduplicated snapshot row still carries a digest consistent with its stored JSON because `writeSnapshotImpl` serializes once and hashes that same string (`snapshot-storage.ts:72-73`).
- **runtime-probed:** no archive/manifest replay probe was executed (read-only constraint plus transitive `bun:` imports); conclusion is source-verified.
- **Rejection codes:** `ROW_HASH_MISMATCH` on snapshot/ledger/event row drift; `verifyRunManifest` returns `false` (now also on invariant failure); archive verification fails closed.
- **Score effect:** none — verification is side-effect only.

## Verdict

**GUARDED / PASS.** Chain verification remains sound; the recent `assertStateInvariants` addition strengthens it. The one caveat is the digest-authority mismatch recorded as F-3 in `findings-and-fixes.md` (cross-artifact comparison, not intra-artifact validity).

## Fix (proposal only)

None required for chain validity. If F-3 is resolved by unifying on `canonicalHash`, keep the read-time re-derivation and the `assertStateInvariants` guard intact.

**Evidence:** source-verified.
