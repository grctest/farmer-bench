# Path 3 - Archive verification

Claim under test: `verifyRunArchive` must detect a tampered bundle.

Design basis: `lat.md/persistence.md#Manifests and archives` (lines 19-25:
"Archive verification rebuilds the tree and compares the canonical archive
hash") and `lat.md/provenance-integrity.md#Archive roots` (lines 35-41: root is
`canonicalHash({runId, entries:[{path,size,hash}]})`, WAL checkpointed first,
transient files excluded, limits fail closed with `ARCHIVE_TOO_LARGE`, import
verifies before renaming).

## Source evidence (source-verified)

- `buildRunArchive` (`src/farmbench/persistence/archive.ts:139`) checkpoints the
  SQLite WAL (`:145`, `:116-135`), walks the tree skipping the root
  `archive.json` and WAL/SHM/lock files (`:163-209`), sorts by path and roots
  `canonicalHash({runId, entries:[{path,size,hash}]})` (`:148-159`).
- `verifyRunArchive` (`archive.ts:252`) rebuilds the tree from bytes and compares
  `canonicalHash(rebuilt) === canonicalHash(archive)` - it never trusts the
  stored root. `verifyRunArchiveManifest` (`:228`) parses `archive.json`,
  requires a matching `runId`, then delegates.
- `verifyRunBundle` (`archive.ts:306`) parses the bundle manifest, validates
  shape and root (`:320`), checks limits before reading contents (`:323`), and
  verifies every bundled file's size and SHA-256 against the manifest, rejecting
  unexpected/missing files (`verifyBundledFiles`, `:487-515`).
- `importRunBundle` (`archive.ts:331`) stages extraction, rejects
  symlink/non-regular entries (`:368`, `:425-442`), re-verifies the archive
  manifest (`:369`) and only then renames into place (`:372`).
- Limits: `DEFAULT_ARCHIVE_LIMITS` (`archive.ts:64`) and `ArchiveLimitError`
  (`:73`) with `ARCHIVE_TOO_LARGE`.

## Runtime probe (runtime-probed, Bun 1.4.5)

Scratch script: `/tmp/opencode/probe-archive-manifest.ts` on a temp directory
with `a.txt` and `sub/b.txt`.

| Scenario | `verifyRunArchive` | `verifyRunArchiveManifest` |
|---|---|---|
| clean tree | true | true |
| one byte changed in `a.txt` | false | false |
| extra file added | false | false |
| `archive.json` rootHash replaced with zeros | n/a | false |
| expected runId mismatch | n/a | false |

Not re-probed at runtime: `verifyRunBundle` / `importRunBundle` (source-verified
only; the CLI paths are `verify-bundle` and `import-run`).

## Observed state changes

Verification writes nothing, but `buildRunArchive` runs `PRAGMA
wal_checkpoint(TRUNCATE)` on `run.sqlite` first, so verification can fold WAL
bytes into the main SQLite file. That is deliberate (a complete archive needs
committed rows) and idempotent for an unchanged tree.

## Rejection codes

`false` from `verifyRunArchive`/`verifyRunArchiveManifest`; `ArchiveLimitError`
with `ARCHIVE_TOO_LARGE`; thrown errors for unsafe paths, non-regular entries,
unexpected/missing files, checksum mismatch and `Run bundle destination already
exists`.

## Score effect

A tampered archive cannot be imported or published, and the validity V3 gate
compares the recomputed root against the declared one
(`src/farmbench/validity/production-verifiers.ts:287-298`), so a bad bundle
cannot support a ranked season.

## Verdict

**PASS.** The claim holds at runtime for tampered bytes, added files and edited
roots, and the import path verifies before committing. As with any checksum
manifest, an attacker who rewrites both the tree and `archive.json` consistently
can make `verifyRunArchive` return true - the external anchor is the root
published through validity evidence, not the manifest alone.
