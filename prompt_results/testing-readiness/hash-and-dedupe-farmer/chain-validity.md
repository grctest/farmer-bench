# Path 3 — Chain validity

**Verdict: GUARDED. Archives, manifests and snapshot rows each re-derive their own hash and fail closed on mismatch.**

## Intent

`lat.md/provenance-integrity.md#Snapshot integrity` (lines 19-23) says snapshots store a state hash and re-verify it on every read; tampered ledger/event rows raise `ROW_HASH_MISMATCH`. `#Archive roots` (lines 33-39) says the root is a canonical hash over sorted entries and verification recomputes it. `#Manifest and result sealing` (lines 25-31) says `sealManifestContentHashes` sorts by `runId` and a missing seal is `legacyUnsealed`. `lat.md/persistence.md#Manifests and archives` adds that `verifyRunManifest` re-checks state/catalog hashes on read.

## Reality (source-verified)

- `src/farmbench/persistence/archive.ts:250-257` — `verifyRunArchive` calls `buildRunArchive` to rebuild the tree and compares `canonicalHash(rebuilt) === canonicalHash(archive)`. `:245-246` (`verifyRunArchiveManifest`) also checks the declared run id before verifying. `:259-289` refuses to export an unverified archive.
- `src/farmbench/season/manifests.ts:98` (`attemptContentHash`) hashes an attempt core; `:107` (`sealManifestContentHashes`) seals the sorted set; `:307` marks `sealStatus: parsed.archiveSeal === undefined ? 'legacyUnsealed' : 'sealed'`. The documented write path is atomic and exclusive.
- `src/farmbench/persistence/snapshot-storage.ts:328-350` (`parseSnapshotRow`) recomputes `sha256HexUtf8(canonicalStringify(state))`, compares it to the stored digest, and throws `PersistedDataError('STATE_HASH_MISMATCH', ...)` at `:337-342`; it then re-runs `assertStateInvariants`. `:361-377` (`readSnapshotImpl`) routes every snapshot read through this parser.
- `src/farmbench/persistence/snapshot-storage.ts:166-183` (`persistLedgerAndEvents`) stores per-row `row_hash`; `:243` raises `ROW_HASH_MISMATCH` on a mismatch; `readLedgerRows`/`readEventRows` (`:270-283`) re-derive on read.
- `src/farmbench/persistence/run-manifest.ts:61,102` — manifest writes `canonicalHash(state)` and verification compares that same formula.

## Observed effect

A tampered snapshot digest, ledger/event row, archive tree or manifest core is rejected on read. After a deduplicated commit the reused snapshot row's digest is still re-derived, so the chain stays verifiable. The one reconciliation to note is the two digest formulas in [snapshot-identity.md](snapshot-identity.md): they are consistent *within* each artifact but not equal *across* artifacts.

## Classification

| Check | Class |
|---|---|
| Archive root recomputation | guarded |
| Manifest seal / `legacyUnsealed` | guarded |
| Snapshot + per-row hash recheck on read | guarded |
| Cross-artifact hash identity | not asserted by any code found |

**Runtime probe:** not run.
