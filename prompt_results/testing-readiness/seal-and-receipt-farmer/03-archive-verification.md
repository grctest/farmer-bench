# Path 3 - Archive verification

Claim under test: `verifyRunArchive` must detect a tampered bundle
(`lat.md/persistence.md#Manifests and archives`).

## Source evidence (source-verified)

- `buildRunArchive` (`src/farmbench/persistence/archive.ts`) folds the SQLite
  WAL, skips `archive.json`, WAL/SHM and `run.lock`, sorts entries by path and
  roots `canonicalHash({runId, entries: [{path, size, hash}]})`.
- `verifyRunArchive` rebuilds the tree from bytes and compares canonical hashes
  instead of trusting the stored manifest
  (`lat.md/architecture.md#Run persistence and archival`).
- `verifyRunBundle` checks declared sizes before reading, rejects traversal and
  non-relative paths, and verifies each SHA-256; `importRunBundle` stages,
  rejects non-regular entries, re-verifies the manifest and only then renames.
- Limits: `DEFAULT_ARCHIVE_LIMITS` (10,000 entries, 2 GiB per entry, 8 GiB
  total, 8 GiB bundle) raise `ArchiveLimitError` (`ARCHIVE_TOO_LARGE`).

## Observed state changes

None on verification; import writes a verified tree to its destination.

## Rejection codes

`ArchiveLimitError`/`ARCHIVE_TOO_LARGE`, hash mismatch errors, path-traversal
rejections.

## Score effect

A tampered bundle cannot be imported or published.

## Verdict

PASS (source-verified).
