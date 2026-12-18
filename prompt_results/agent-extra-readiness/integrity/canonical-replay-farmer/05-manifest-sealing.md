# Stage 5 - Manifest sealing: does `verifyRunManifest` verify the sealed artifact against the recorded hash?

## Contract (docs)

- `lat.md/persistence.md#Manifests and archives`: `writeRunManifest` seals identity; `verifyRunManifest` "re-checks state and catalog hashes plus provenance on read".
- `lat.md/provenance-integrity.md#Manifest and result sealing`: `attemptContentHash` hashes a manifest core; `sealManifestContentHashes` seals attempts into `archiveSeal`; a missing seal is `legacyUnsealed`; `verifySealedRunResultRecord` verifies a seal; the local seal binds `archivePath`, `archiveDigest`, diagnostics and `seed`, while `portableProvenanceHash` is the cross-machine artifact.
- `lat.md/season-workflows.md#Manifests and sealing`: "The hash covers only the deterministic scored core ... so a seed's seal is reproducible across machines"; `readSeasonManifest` re-derives every content hash, rejects duplicate/out-of-order run ids, verifies archive roots by default and recomputes the sorted seal.

## Code trace

### Run-level manifest

`src/farmbench/persistence/run-manifest.ts`:
- `writeRunManifest` (line 83) writes `{runId, stateHash: canonicalHash(state), catalogHash, createdAt: manifestTimestampFromClock(state), rulesetId, difficulty, observabilityLevel, perturbationProfile}` atomically.
- `verifyRunManifest` (line 107) first runs `assertStateInvariants(state)`, then reads the JSON, shape-checks it, recomputes `runProvenanceFromState(state)`, and returns true only when `runId`, `stateHash === canonicalHash(state)`, `catalogHash` and the optional provenance fields match.

Callers: `src/farmbench/cli/commands/verify-run.ts#runVerifyRun` (line 37), `src/_elysia/app/src/routes/runs.ts` (lines 159, 866).

### Season-level seal

`src/farmbench/season/manifests.ts`:
- `SCORED_ATTEMPT_FIELDS` (line 30) includes `stateHash` (line 45), `archivePath` (line 66) and `archiveDigest` (line 67).
- `attemptContentHash` = `canonicalHash(scoredAttemptCore(manifest))` (line 99).
- `sealManifestContentHashes` (line 106) sorts by runId and hashes the content hashes.
- `readSeasonManifest` (line 245) re-derives each `contentHash`, checks `archivePath` exists, optionally calls `verifyRunArchiveManifest(dirname(archivePath), runId)`, requires ordering, recomputes `archiveSeal`, and returns `sealStatus`.

`src/farmbench/season/attempt.ts#executeAttempt` builds the attempt core with `stateHash: stateHash(session.run.state)` (line 661), then writes `manifest.json` (line 764), writes `archive.json` (line 770) and puts `archivePath` + `archiveDigest: archive.rootHash` into the sealed core (lines 776-785). `buildAttemptProvenance` puts the same terminal hash into provenance as `bundleHash` (line 402).

## What works

- `verifyRunManifest` genuinely verifies: canonical state hash, catalog hash, run id and provenance, and it rejects domain-invalid state before looking at hashes. The suspected "hash-valid but domain-invalid passes" seam is **not** present at this entry point (it is present elsewhere; see [07-domain-validity-gap.md](07-domain-validity-gap.md)).
- The run manifest is byte-reproducible: `manifestTimestampFromClock` is clock-derived, and `tests/unit/runner/manifest-reproducibility.test.ts` pins identical bytes under a shifted wall clock.
- `readSeasonManifest` recomputes content hashes and the archive seal, and `readPublicationSeasonManifest` requires a seal and a content hash on every attempt.
- Archive verification is independent: `verifyRunArchive` rebuilds the tree and compares canonical hashes (`archive.ts` line 258).

## What is broken or missing

### F-04 (High) The season seal verifies itself, not the run

`readSeasonManifest` checks `attemptContentHash(attempt) === attempt.contentHash` - a self-consistency check over recorded fields - and verifies archive **bytes**. It never checks:

- `attempt.stateHash` against `<runDir>/manifest.json#stateHash` (both are canonical family and should be equal), or against the newest snapshot;
- `attempt.archiveDigest` against the archive root that `verifyRunArchiveManifest` just verified (the function returns a boolean and the root is discarded);
- `attempt.navCents`/`attempt.score` against the persisted `run_score` (the dashboard/report path does compare saved records in `season/reports.ts#seasonArchiveEvidenceInputs`, but `readSeasonManifest` itself does not).

Because `contentHash` is unkeyed and derived from the same fields, an attempt manifest can carry any internally consistent `stateHash`/`archiveDigest` and still pass `readPublicationSeasonManifest`, provided the archive bytes verify. This is the exact "matching hash accepted without checking state" seam the prompt asks about, now located at the season surface rather than `verifyRunManifest`. The dashboard seasons route goes further and reads manifests with `verifyArchives: false` (`lat.md/operator-dashboard.md#Read-only evidence routes`), so its projected leaderboard performs no archive check at all.

### F-05 (High) The local seal is not reproducible for the same seed

`archiveDigest` is the archive root from `buildRunArchive` over every file in the run directory. `run.sqlite` is included, and it is written with wall-clock values:
- `run_meta.created_at` from `createManagedRun` (`run-manager.ts` line 97, `new Date().toISOString()`);
- `state_snapshot.created_at` (`snapshot-storage.ts` line 93);
- `run_opening.created_at` (line 952), `run_score.created_at` (line 460), `provider_turn.created_at` (line 711), `transcript_entry.created_at` (line 1120).

Two runs of the same seed therefore produce different `run.sqlite` bytes, different archive roots, different `archiveDigest`, different `attemptContentHash` and different `archiveSeal`. `archivePath` is absolute and also sealed. This directly contradicts `lat.md/season-workflows.md#Manifests and sealing` ("a seed's seal is reproducible across machines") and makes the stated re-run probe ("compare manifest byte-for-byte") impossible on the local seal. The docs elsewhere do acknowledge the local seal is operator-local (`lat.md/provenance-integrity.md#Manifest and result sealing`).

### F-15 (Medium) The portable seal is produced by nothing and verified only by hand

`src/farmbench/runner/run-provenance.ts#portableProvenanceView` (line 50) has no caller. No attempt manifest, result record or archive stores `portableSeal`; `AttemptManifest` has no such field. `src/farmbench/validity/production-verifiers.ts#verifyPortableSeal` (line 174) is invoked by `publish-gate.ts` only when the operator separately supplies `evidence.portableSeals.declaredSeal`. So the one cross-machine artifact the docs rely on is neither emitted nor persisted by the pipeline.

## Fix

- F-04: extend `readSeasonManifest`. When `archivePath` exists, read `<runDir>/manifest.json` and require `attempt.stateHash === runManifest.stateHash` and `attempt.catalogHash`/provenance identity to match; compare `attempt.archiveDigest` with the root returned by the archive verifier (make `verifyRunArchiveManifest` return the verified `RunArchive` or add `readVerifiedArchiveRoot`); recompute `archiveContentSeal` from `archive.json` and compare when present. All are cheap file reads, no replay.
- F-05: remove wall-clock columns from the archived bytes (archive a logical export, or stamp a deterministic epoch / the run clock in `created_at`), or move `archivePath` and `archiveDigest` out of the scored core into a separate local envelope so the sealed core is portable. The portable digest should be written into the manifest as an additive field outside `SCORED_ATTEMPT_FIELDS` and recomputed by `readSeasonManifest`.
- F-15: write `portableSeal` into the attempt manifest (additive field, outside the local scored core) and verify it in `readPublicationSeasonManifest`.

## Evidence

| Claim | Citation |
| --- | --- |
| Run manifest verification | `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` (lines 107-165) |
| Invariants first | same, lines 113-124 |
| Attempt core fields | `src/farmbench/season/manifests.ts#SCORED_ATTEMPT_FIELDS` (lines 30-73) |
| Season read path | `src/farmbench/season/manifests.ts#readSeasonManifest` (lines 245-319) |
| Archive verify discards root | `src/farmbench/persistence/archive.ts#verifyRunArchiveManifest` (lines 228-249) |
| Terminal hash written | `src/farmbench/season/attempt.ts` (lines 661, 764-785) |
| Wall-clock SQLite values | `src/farmbench/persistence/run-manager.ts` (line 97), `src/farmbench/persistence/snapshot-storage.ts` (line 93), `src/farmbench/persistence/run-store.ts` (lines 460, 711, 952, 1120) |
| Portable view uncalled | `src/farmbench/runner/run-provenance.ts#portableProvenanceView` (lines 50-57) |
| Content seal unverified | `src/farmbench/season/orchestration.ts` (lines 530-543) writes it; no reader recomputes it |
