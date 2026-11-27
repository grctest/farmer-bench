# Archive verification

**Verdict: guarded.** Archive roots are rebuilt from the directory and compared by canonical hash.

## Intent

`lat.md/provenance-integrity.md#Archive roots` and `persistence#Manifests and archives` require the root to be `canonicalHash({runId, entries:[{path,size,hash}]})` over path-sorted entries, with independent verification on import.

## Reality (source-verified)

- `src/farmbench/persistence/archive.ts:250-257` — `verifyRunArchive(runDirectory, archive)` calls `buildRunArchive(...)` and returns `canonicalHash(rebuilt) === canonicalHash(archive)`.
- `:245-247` — the manifest verifier checks `isRunArchive`, run-id match, then delegates to `verifyRunArchive`.
- `:260-301` — `exportRunBundle` verifies the archive before writing, refuses to write inside the run directory, uses a temporary file and hard-links to a non-overwriting destination.
- `:303+` — `verifyRunBundle` reads a bounded bundle, requires `archive.json`, and checks declared sizes/entry hashes before staging (documented in `lat.md/provenance-integrity.md#Archive roots`).
- `lat.md/provenance-integrity.md:39` publishes `DEFAULT_ARCHIVE_LIMITS`: 10,000 entries, 2 GiB/file, 8 GiB total, 8 GiB compressed bundle, and `ARCHIVE_TOO_LARGE` failure.

## Observed

Source-verified only. `exportRunBundle`/`verifyRunBundle` use `Bun.Archive`, so this audit did not execute them under Node; no tampered-bundle probe is claimed.

## Classification

**Guarded** on the verification algorithm. Design note: archive handling is Bun-specific, so provider-free Node audits cannot exercise it; that is a tooling limitation, not a correctness finding.
