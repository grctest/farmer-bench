# Stage 3 - Archive verification

Provenance path: run directory -> `buildRunArchive` -> `verifyRunArchive` /
`verifyRunArchiveManifest` / `verifyRunBundle`.

Design intent: [[lat.md/persistence.md#Manifests and archives]] and
[[lat.md/persistence-formats.md#Archives and bundles]] - the archive hashes the
artifact tree and verification re-hashes it.

## Source verification

- `verifyRunArchive`
  ([[src/farmbench/persistence/archive.ts#verifyRunArchive]],
  archive.ts:250-257) rebuilds the archive from the directory and compares
  `canonicalHash(rebuilt)` with the stored manifest, so any changed byte,
  added file or removed file is detected.
- `verifyRunArchiveManifest` (archive.ts:226-247) returns false for a missing
  or malformed manifest and a wrong run id, then calls the rebuild check.
- `buildRunArchive` skips `archive.json`, WAL/SHM and `run.lock`, sorts entries
  by path and folds `{path,size,hash}` triples into `rootHash`
  ([[lat.md/persistence-formats.md#Archives and bundles]]).
- Bundle paths: `verifyRunBundle` (archive.ts:304-326) and `importRunBundle`
  (:329-...) validate the embedded manifest with `hasValidRootHash`
  (archive.ts:516-528), enforce size limits before reading content, reject
  unsafe paths and non-regular entries, and verify every entry's SHA-256
  (`verifyBundledFiles`, archive.ts:485-513).

## State effect (source-derived)

A tampered run directory fails the rebuild comparison. A tampered bundle whose
embedded manifest was not updated fails the per-file hash check.

## Note

Bundle verification is internally consistent, not authentic: an attacker who
rewrites both files and `archive.json` (including `rootHash`) passes
`verifyRunBundle`. The external anchor is the season seal, because
`archiveDigest` is in the scored attempt core (manifests.ts:64-65) and the
season `archiveSeal` binds those content hashes. Verification of a bare bundle
should therefore be paired with a season manifest.

## Verdict

Effective. Runtime not re-probed.
