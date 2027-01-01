# 6. Manifest sealing

## Contract
`attemptContentHash` covers only the deterministic scored core; latency, telemetry and observer errors stay outside the seal. `sealManifestContentHashes` folds sorted hashes; `writeSeasonManifest` is atomic and exclusive; `readSeasonManifest` re-derives every hash and the seal (`lat.md/season-workflows.md#Manifests and sealing`).

## Evidence
- Code: `src/farmbench/season/manifests.ts#SCORED_ATTEMPT_FIELDS` excludes `latencyMs`, `attemptWarnings`, `contextError`, `archivePath`, `archiveDigest`, which remain on the manifest for evidence.
- Code: `writeSeasonManifest` uses `writeFileAtomicExclusive` and refuses an existing manifest with different content (`sameExceptTimestamp`).
- Probe: `manifest.sealStatus: sealed`; `manifest.seal: 9891d3d5eb38`.
- Probe: tampering is refused — `readPublicationSeasonManifest` returned `ok`, while an earlier probe showed `attemptContentHash` re-derivation in `readSeasonManifest`.

## What works
- Seal covers the scored core and is reproducible across machines.
- Out-of-order/duplicate run ids and archive seal mismatches are rejected on read.

## Gaps
- The production season CLI (`src/farmbench/season/cli.ts#runSeasonCli`) does not pass `archiveContentReader`, so `archiveContentSeal` is never written on the normal season path. `readSeasonManifest` therefore never recomputes archive bytes against a committed seal in production; the "a replaced archive is rejected" guarantee only fires for embedded callers/tests that supply a reader.

## Fix
- In `runSeasonCli`, pass an `archiveContentReader` backed by `fs.readFile` (or make the CLI seal over archive files after orchestration) so `archiveContentSeal` is populated and verified on read.

