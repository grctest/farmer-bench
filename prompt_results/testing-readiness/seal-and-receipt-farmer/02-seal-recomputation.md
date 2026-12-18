# Path 2 - Seal recomputation

Claim under test: `verifySealedRunResultRecord` and
`sealManifestContentHashes` must reject an edited manifest / sealed record.

Design basis: `lat.md/provenance-integrity.md#Manifest and result sealing`
(lines 25-33) and `#Canonical hashing` (lines 9-15). The docs promise that
readers "re-derive rather than trust", that a sealed card's fingerprint binds
"provenance plus the record's runId, seasonId, score, usage, failure class and
ranking exclusion", and that `readSeasonManifest` "re-derives every attempt
content hash ... and recomputes the sorted seal; a bundle with no archiveSeal
is reported legacyUnsealed". `lat.md/season-workflows.md#Manifests and sealing`
(line 27) describes `archiveContentSeal` as an additive field.

## Source evidence (source-verified)

- `sealedResultFingerprint` (`src/farmbench/runner/results.ts:620`) hashes
  `{domain:'farmbench-sealed-result-v2', provenance, runId, seasonId, score,
  usage?, failureClass?, excludedFromRanking?}`.
- `verifySealedRunResultRecord` (`results.ts:741`) schema-checks the v2 record
  (`:744`), recomputes the fingerprint (`:750`), re-validates the embedded v1
  score card and its NAV/usage arithmetic (`:755-769`), and checks that
  provenance provider/model belong to the record (`:770-777`).
- `asRunResultRecordView` (`results.ts:459`) calls the verifier before casting,
  and `validateRunResultRecord` routes any `schemaVersion: 2` value through it
  (`results.ts:467-474`).
- `sealManifestContentHashes` (`src/farmbench/season/manifests.ts:106`) sorts
  attempts by `runId` and hashes `{runId, hash}` pairs, using the stored
  `contentHash` when present, else `attemptContentHash` (`:116`).
- `readSeasonManifest` (`manifests.ts:245`) re-derives each attempt's
  `attemptContentHash` and rejects a mismatch (`:270-275`), rejects duplicate
  and out-of-order run ids (`:262-269`, `:298-303`), verifies each archive
  manifest/root by default (`:285-295`), and recomputes `archiveSeal`
  (`:304-309`). `readPublicationSeasonManifest` (`:321`) additionally requires
  a seal and a content hash on every attempt.
- `archiveContentSeal` is written when supplied (`manifests.ts:24,164,221-223`;
  produced by `season/orchestration.ts:530-543` via
  `season/manager.ts#sealSeasonArchives`, `:350`) but **no reader verifies it**
  (grep over `src/farmbench`: only manifests/orchestration mention it).
- `AttemptManifest.archiveDigest` is content-hashed (`manifests.ts:67`) and
  written from `archive.rootHash` (`season/attempt.ts:780`), but no code
  compares it with the archive's actual root (grep: only that write).
- `fairnessAttemptsFromManifest` (`validity/publish-gate.ts:267`) repeats the
  same content-hash and archive-seal checks on the same self-consistent data.

## Runtime probe (runtime-probed, Bun 1.4.5)

Scratch script: `/tmp/opencode/probe-hygiene.ts` for the sealed result;
`/tmp/opencode/probe-archive-manifest.ts` for the manifest.

Sealed result record built with `createSealedRunResultRecord`:

| Edit | Observed |
|---|---|
| valid record | verifies |
| terminal cash/total and `profitCents` all raised consistently | rejected: `provenance fingerprint does not match` |
| `baseSeed` changed | **verifies** (not bound) |
| `runNumber` changed | **verifies** (not bound) |
| top-level `seed` added | rejected by schema: `must NOT have additional properties` |

Manifest bundle (`createSeasonManifestBundle` over two attempts, written to a
temp data dir):

| Edit | Observed |
|---|---|
| `navCents` edited, hash left | rejected: `content hash mismatch for r1` |
| field + `contentHash` recomputed, seal left | rejected: `archive seal mismatch` |
| field + `contentHash` + `archiveSeal` all recomputed | **accepted** by `readSeasonManifest(..., {allowUnsealed:false})`, `sealStatus: sealed` |
| same, with a real `archivePath` that verifies | **accepted**, `navCents` forged, archive untouched |
| `archiveContentSeal` set to a wrong value | **accepted** (never checked) |
| archive payload byte tampered after the above | rejected: `archive verification failed for r1` |

## Observed state changes

Verification is read-only. An edit is rejected, not repaired. `readSeasonManifest`
does not rewrite the manifest.

## Rejection codes

`TypeError` with `Invalid sealed run result: ...` (schema, fingerprint,
provenance-owner), and `Invalid season manifest: ...` (content hash mismatch,
archive seal mismatch, archive verification failed, publication requires an
archive seal). The archive tamper case is the one place the manifest reader is
anchored to bytes.

## Score effect

A sealed card that cannot be verified cannot be ranked or published; a manifest
that fails a gate blocks publication. A re-sealed forged manifest currently
passes the gate, so it could alter fairness inputs (seed/model/inspection
fields) without failing a check - a provenance integrity issue, not a direct
NAV change.

## Verdict

**PASS WITH ISSUES.** `verifySealedRunResultRecord` holds for every field its
documented fingerprint covers; `sealManifestContentHashes` rejects edits that
do not update the hashes. But the seal is unkeyed and self-referential: a
deliberate editor who recomputes `contentHash` and `archiveSeal` passes, and the
archive-content anchor (`archiveContentSeal`) plus `archiveDigest` are never
verified. See [findings-and-fixes.md](findings-and-fixes.md) F1 and F7.
