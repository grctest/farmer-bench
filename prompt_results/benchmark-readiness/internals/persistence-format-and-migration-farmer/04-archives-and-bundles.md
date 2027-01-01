# Stage 4 — Archives and bundles

## Documented contract

`lat.md/persistence-formats.md#Archives and bundles` says `buildRunArchive` folds WAL, excludes `archive.json`/`run.sqlite-wal`/`run.sqlite-shm`/`run.lock`, sorts entries and folds path/size/hash triples into `rootHash`; limits are 10,000 entries, 2 GiB per file, 8 GiB total and 8 GiB compressed bundle (`DEFAULT_ARCHIVE_LIMITS`, `ArchiveLimitError`); `verifyRunBundle` checks declared/decompressed metadata, rejects traversal/non-relative paths, verifies SHA-256; `importRunBundle` writes exact bytes and renames staging only after checks; `exportRunBundle` never overwrites and never writes inside the run directory.

## What works

- `src/farmbench/persistence/archive.ts#DEFAULT_ARCHIVE_LIMITS`, `ArchiveLimitError` (`ARCHIVE_TOO_LARGE`), `buildRunArchive`, `writeRunArchiveManifest`, `verifyRunArchiveManifest`, `verifyRunArchive`, `exportRunBundle`, `verifyRunBundle`, `importRunBundle` implement the documented checks; `verifyRunArchive` rebuilds the tree and compares canonical hashes.
- Tests: `tests/unit/persistence/archive.test.ts` and `verify-bundle.test.ts` plus `run-manifest.test.ts` passed (41/41 in the archive/manifest/managers batch), including tampered manifest rejection and traversal/root-hash rejection.

## Broken or missing

- No defect found in this stage. (The operator `mismatch-report` route that can add files to a sealed run directory is reported in the operator audit, not here.)

## Fix

- None required.
