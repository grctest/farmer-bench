# Seal recomputation

## Scope

`verifySealedRunResultRecord` and `sealManifestContentHashes` must reject an
edited result or manifest rather than trusting a declared seal.

## Docs and source

- `lat.md/provenance-integrity.md#Manifest and result sealing` — v2 card
  fingerprint, sorted `archiveSeal` over per-attempt content hashes, and
  recompute-on-read.
- `lat.md/provenance-integrity.md#Canonical hashing` — hash chain from state to
  result.
- `src/farmbench/runner/results.ts#verifySealedRunResultRecord` (`:753`),
  `#createSealedRunResultRecord` (`:926`)
- `src/farmbench/season/manifests.ts#sealManifestContentHashes` (`:111`),
  `#attemptContentHash` (`:104`), `#createSeasonManifestBundle` (`:127`),
  `#writeSeasonManifest` (`:189`), `#readSeasonManifest` (`:354`),
  `#SCORED_ATTEMPT_FIELDS` (`:32`)

## Runtime probe (seed 1)

Sealed result card:

- `createSealedRunResultRecord` produced `schemaVersion: 2`, `sealVersion: 2`
  and a 64-character provenance fingerprint; `verifySealedRunResultRecord`
  accepted it.
- Editing `score.profitCents` → threw
  `Invalid sealed run result: provenance fingerprint does not match`.
- Editing `provenance.modelKey` → threw
  `Invalid sealed run result: provenance fingerprint does not match`.
- A legacy v1 card with `sealVersion` removed → threw
  `Invalid sealed run result: / must have required property 'sealVersion'`.

Manifest seal:

- `createSeasonManifestBundle` produced a 64-character `archiveSeal` equal to
  `sealManifestContentHashes(attempts)`.
- Changing an attempt's `navCents` changed `attemptContentHash`, and
  `sealManifestContentHashes` over the edited attempts no longer matched the
  bundle seal.
- On-disk manifest, three tamper shapes:
  - edited scored payload with `contentHash` left stale → `readSeasonManifest`
    threw `Invalid season manifest: content hash mismatch for run-1`;
  - edited payload plus recomputed per-attempt `contentHash` → threw
    `Invalid season manifest: archive seal mismatch`;
  - restored payload with only `archiveSeal` edited → threw
    `Invalid season manifest: archive seal mismatch`.

## Observed state / score effects

None. Verification is pure and runs before any score is accepted; rejected
records never reach a leaderboard or season report.

## Verdict

**Pass.** Seals are recomputed from canonical content, not trusted: edited
results, edited manifests and legacy unsealed cards fail closed.

Evidence class: `runtime-probed`.
