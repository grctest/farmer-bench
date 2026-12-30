# 06 — Version binding: how a version change moves the sealed identity

## Contract

`SCORING_POLICY_VERSION` is an input to `SCORING_POLICY_HASH`; that hash is fed to `provenance.scoringHash` and the portable digest. [[lat.md/scoring.md#Rankability and validity gates]] says production verifiers recompute the policy identity so basis consistency is checked against the same policy the attempt scored under; V1 uses `recomputeCommittedScoringHash`.

## Runtime evidence (`probe-04-version-binding.seed1.ts`, seed 1, no source edits)

A simulated next version (`farmbench-scoring-v5`) yields:

- `liveHash` = `17d63881...`, `simulatedNextVersionHash` = `de649427...` (`nextVersionDiffers = true`)
- Same score/provenance with the next-version hash has a different sealed fingerprint (`fingerprintsDiffer = true`)
- **Caveat:** `verifySealedRunResultRecord` on the next-version card returns `passed`. The single-record check verifies internal consistency only; it does not compare `provenance.scoringHash` to the live `SCORING_POLICY_HASH`.
- The portable seal catches version drift: `portableProvenanceHash` always projects the live `SCORING_POLICY_HASH`, so a declared seal computed on the old build (`simulatedOldBuildDeclaredSeal`) does not match (`simulatedOldBuildDeclaredSealMatches = false`).
- V1 fails closed: with `committedScoringHash = v5` and the live verifier returning the v4 hash, V1 reports `scoringBound=false ... pass:false`; with the live v4 hash it passes.

## What works

- Version is genuinely bound into both provenance and portable seal identity.
- Publication gates (V1) and portable-seal verification reject a stale scoring identity.
- No runtime haircut knob was introduced; the hash is derived from constants.

## Gap

- `verifySealedRunResultRecord` accepts a well-formed card whose `provenance.scoringHash` is a stale version, because it only checks the fingerprint of the payload. A release built on v5 would accept an imported v4 card unless it also passes through V1 evidence or `verifyPortableSeal`.
- `probe-04`'s `nextBuildPortableHash` equals `livePortableHash` (`portableHashAlwaysUsesLiveScoringHash = true`) — by design the portable digest always uses the current build's hash, so it is the live-side recomputation that refuses old declarations, not the provenance's own `scoringHash`.

## Fix

- In `loadRunResultRecords` / `writeLeaderboard` / `evaluatePublicationGate` paths, add a live-policy check: `sealed.provenance.scoringHash === SCORING_POLICY_HASH`. This turns the version drift into an immediate, blocking rejection at card ingest rather than only at gate evidence time.

