# Stage 3 — Archive verification

Requirement: `verifyRunArchive` must detect a tampered bundle.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `verifyRunArchive`, `verifyRunArchiveManifest` (`src/farmbench/persistence/archive.ts:225-257`) | source-verified |
| Reachable | Export (`src/farmbench/cli/commands/export-run.ts:32-36`), manifest verify (`season/manifests.ts:288-291`), public API (`src/farmbench/public/persistence.ts:8-9`) | source-verified |
| Executed | Directory is rebuilt with `buildRunArchive` and hashed (`archive.ts:250-257`) | source-verified |
| Effective | Any changed, added or missing file changes the rebuilt archive hash | source-verified |
| Observable | Returns `false`; export throws "Run archive checksum verification failed" (`archive.ts:278-281`) | source-verified |
| Settled/durable | Export refuses to write a bundle unless verification passes | source-verified |
| Repeatable/economical | Canonical hash comparison; bounded by `DEFAULT_ARCHIVE_LIMITS` | source-verified |

## Trace

`verifyRunArchiveManifest` parses the saved manifest, checks the run id, then calls `verifyRunArchive` (`archive.ts:225-247`). `verifyRunArchive` does not trust the stored manifest: it rebuilds the archive from the directory and compares canonical hashes (`archive.ts:250-257`). `exportRunBundle` verifies before writing and streams files into a gzip bundle with a non-overwriting link (`archive.ts:259-299`).

No finding: this stage is fully functional.
