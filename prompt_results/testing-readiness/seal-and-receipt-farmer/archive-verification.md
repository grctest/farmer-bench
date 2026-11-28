# Archive verification

**Verdict: guarded.** Archive roots are rebuilt from the directory and compared by canonical hash.

## Intent

`lat.md/provenance-integrity.md#Archive roots` and `lat.md/persistence.md#Archives and bundles` require the root to be `canonicalHash({runId, entries:[{path,size,hash}]})` over path-sorted entries, with independent verification on import.

## Reality (source-verified)

- `src/farmbench/persistence/archive.ts:250` — `verifyRunArchive(runDirectory, archive)` calls `buildRunArchive(...)` and compares `canonicalHash(rebuilt) === canonicalHash(archive)`.
- The manifest verifier checks `isRunArchive`, run-id match, then delegates to `verifyRunArchive`.
- `exportRunBundle` verifies the archive before writing, refuses to write inside the run directory, uses a temporary file and hard-links to a non-overwriting destination.
- `verifyRunBundle` reads a bounded bundle, requires `archive.json`, and checks declared sizes/entry hashes before staging.
- A fresh grep this pass confirms `Bun.Archive.write`/`new Bun.Archive` at `:289/:309/:335` — bundle export/import is Bun-specific.

## Observed

Source-verified this pass; no tampered-bundle probe was executed under Node because of the `Bun.Archive` dependency. No runtime verification is claimed.

## Classification

**Guarded** on the verification algorithm. Design note: provider-free Node audits cannot exercise bundle export/import; that is a tooling limitation, recorded in `findings-and-fixes.md`.
