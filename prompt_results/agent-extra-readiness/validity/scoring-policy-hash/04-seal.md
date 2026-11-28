# Stage 04: Seal — does the sealed result carry scoring identity?

Audit lens: scoring identity is bound into sealed result provenance and public artifacts must not disclose seeds. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`buildResultProvenance` (`results.ts:550-584`) requires a non-empty `scoringHash` and `resultProvenanceFingerprint` (`:587-591`) canonical-hashes the whole provenance object, so the scoring identity travels inside the sealed fingerprint ([S]). `season/attempt.ts:348` supplies `SCORING_POLICY_HASH` as that value; `verifySealedRunResultRecord` (`:594-635`) recomputes the fingerprint and checks provider/model ownership ([S]).

## What is broken or missing for an AI agent

`ResultProvenanceSchema` (`results.ts:178+`) types `scoringHash` as any non-empty string; the fingerprint proves self-consistency, not that the hash matches the current policy ([S]). Probe: a record resealed with `scoringHash='farmbench-scoring-v2-old'` and a recomputed fingerprint verifies successfully ([R], `probe.json`).

## How to fix it

Tighten `scoringHash` to the current constant (or pass the expected value into `verifySealedRunResultRecord` and fail on mismatch), and persist the policy version alongside the hash ([S]).

## Evidence

Sealed valid record verified; tampered provenance field threw 'fingerprint does not match'; old-policy reseal passed ([R], `probe.json`).

## Design references

- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — policy hash covers both haircut tables.
- `lat.md/provenance-integrity.md#Manifest and result sealing` (25-31) — seal verify + seed hygiene.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `lat.md/validity.md#Independent verifiers` (43-47) — gates should recompute, not trust.
- `README.md`.
