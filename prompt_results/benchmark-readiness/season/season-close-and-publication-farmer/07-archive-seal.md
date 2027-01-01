# 7. Archive seal

## Contract
`sealSeasonArchives` hashes actual archive bytes when a reader is supplied (falling back to hashing the path otherwise) and folds sorted hashes into one `archiveSeal` (`lat.md/season-workflows.md#Cost and closure reporting`).

## Evidence
- Code: `src/farmbench/season/manager.ts#sealSeasonArchives` uses `seasonArchiveContentHash(readArchiveContent(path))` when a reader is present, else `canonicalHash({ archivePath })`; the seal is `canonicalHash` over sorted `{runId, hash}`.
- Probe: `seal.withReader: 2a28cb8febca`.

## What works
- The seal is deterministic and content-bound when a reader is supplied.

## Gaps
- Production season CLI never supplies the reader (see stage 1 of the orchestration report / F3), so in the normal season path the "seal" is a hash of the archive path, which carries no integrity value.
- `writeSeasonManifest` stores this value as `archiveContentSeal` only when the caller passes a seal; the default close path in `runSeasonCli` does not.

## Fix
- Wire an archive-content reader in `runSeasonCli` (read archive bytes) and pass `archiveContentSeal` to `writeSeasonManifest`; fail closed if the reader is missing in publication mode.

