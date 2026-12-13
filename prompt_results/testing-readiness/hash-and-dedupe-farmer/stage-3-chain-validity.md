# Stage 3 - Chain validity

Objective: after a deduplicated commit, archives and manifests must remain verifiable.

Design references: `lat.md/provenance-integrity.md#Archive roots`, `lat.md/provenance-integrity.md#Manifest and result sealing`, `lat.md/persistence.md#Manifests and archives`.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `buildRunArchive`, `verifyRunArchive`, `verifyRunArchiveManifest`, `exportRunBundle`, `importRunBundle`, `sealManifestContentHashes` are exported (`src/farmbench/persistence/archive.ts:137`, `:226`, `:250`, `:260`, `:329`; `src/farmbench/season/manifests.ts:108`). |
| Reachable | Yes | CLI `archive-run`/`verify-run`, season manifest write/read (`src/farmbench/cli/commands/archive-run.ts:31-32`, `src/farmbench/cli/commands/verify-run.ts:37-45`, `src/farmbench/season/manifests.ts:186-244`, `:247-321`). |
| Executed | Not re-probed | Runtime not re-probed. |
| Effective | Yes | `verifyRunArchive` rebuilds the tree and compares canonical hashes of the full archive object (`archive.ts:250-257`); import re-verifies after extraction (`archive.ts:345-371`). |
| Observable/recoverable | Yes | Boolean verification; size/traversal failures throw `ArchiveLimitError` (`ARCHIVE_TOO_LARGE`). |
| Settled/durable | Yes | Archive manifest written through atomic write (`archive.ts:212-223`); bundle written to a temp file then hard-linked (`:288-299`). |
| Repeatable/economical | Yes | Root hash covers entries sorted by path, so traversal order cannot change it (`archive.ts:144-157`). |

## Trace (source-verified)

- Root: `canonicalHash({runId, entries:[{path,size,hash}]})` after `entries.sort(...)` (`archive.ts:137-158`).
- Consistency: SQLite WAL is checkpointed (`PRAGMA wal_checkpoint(TRUNCATE)`) before any file is hashed (`archive.ts:111-133`, `:143`); transient `run.sqlite-wal`, `run.sqlite-shm`, `run.lock` and `archive.json` are excluded (`:46-52`, `:169-176`).
- Verification: `verifyRunArchiveManifest` shape-checks the saved manifest (`isRunArchive`, run id) then calls `verifyRunArchive` (`archive.ts:226-247`); `verifyRunArchive` compares `canonicalHash(rebuilt)` with `canonicalHash(archive)`, which covers both entries and `rootHash` (`:250-257`). Bundles additionally check `hasValidRootHash` and every file hash (`:304-326`, `:485-528`).
- Import: declared sizes checked before extraction, staged extraction, regular-file check, `verifyRunArchiveManifest` on staging, then rename into place (`archive.ts:329-371`).
- Manifest seal: `sealManifestContentHashes` sorts attempts by `runId` and hashes `{runId, hash}` pairs (`manifests.ts:108-121`); `readSeasonManifest` recomputes the seal and rejects a mismatch (`:306-311`), and publication requires a seal (`:323-334`).
- Dedupe interaction: dedupe changes no file content in the run directory (`snapshot-storage.ts:77-82` returns an existing id; no file rewrite), so a previously built archive verifies unchanged.

## Observed state changes, rejection codes, score effects

| Path | Change | Rejection code | Score effect |
| --- | --- | --- | --- |
| Archive entry byte changed | Verification fails | `false` from `verifyRunArchiveManifest`; `runVerifyRun` exits 1 | none |
| Bundle file hash changed | Import/verify throws | `Error('Run bundle checksum mismatch: ...')` | none |
| Archive over limits | Fail closed | `ArchiveLimitError('ARCHIVE_TOO_LARGE')` | none |
| Manifest seal mismatch | Read rejected | `TypeError('Invalid season manifest: archive seal mismatch')` | none |
| Attempt missing `contentHash` | Accepted by the read path | none (`manifests.ts:272` `continue`) | none; publication can accept a bundle the seal computed via fallback (`:118`) - F-50-7 |

## Result

**Pass.** Deduplicated commits do not invalidate the archive chain: verification is a rebuild-and-compare over the on-disk tree, and the manifest seal is a sorted canonical hash. The only gap found is the lenient missing-`contentHash` read path (F-50-7), which does not affect archive root validity.
