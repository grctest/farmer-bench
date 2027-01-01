# 7. Export/import

## Contract
`runExportRun` and `runImportRun` report entries/rootHash plus a `verification` object and `roundTripDigest` with actual verification outcomes (`lat.md/cli-commands.md#Archive export and import`).

## Evidence
- Command: `export-run /tmp/fb-cli/run /tmp/fb-cli/run.tar.gz` → exit 0, `entries: 2`, `rootHash: 2ab4b8e2...`, `verification: { manifestVerified: true, archiveVerified: true, roundTripDigest: "dfa3c4f4..." }`.
- Command: `import-run /tmp/fb-cli/run.tar.gz /tmp/fb-cli/imported` → exit 0, `entries: 2`, `rootHash: 2ab4b8e2...`, `verification: { manifestVerified: true, archiveVerified: true, roundTripDigest: "dfa3c4f4..." }` — identical digest.
- Command: `verify-run /tmp/fb-cli/imported` → exit 0, `ok: true`, `archiveVerified: true`.
- Code: `verificationFor` calls `verifyRunArchiveManifest` and `verifyRunArchive` against the actual directory; `roundTripDigestFor` hashes `{runId, entries[path,size,hash], rootHash}`.

## What works
- The round trip preserves the digest and both verification booleans are genuine outcomes.

## Gaps
- None observed.

## Fix
- None.

