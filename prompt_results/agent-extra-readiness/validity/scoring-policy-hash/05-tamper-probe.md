# Stage 05: Tamper probe — does verification detect a tampered record?

Audit lens: scoring identity is bound into sealed result provenance and public artifacts must not disclose seeds. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`verifySealedRunResultRecord` recomputes `resultProvenanceFingerprint` and rejects mismatch, then rebuilds a v1 score record and checks provider/model binding ([S]: `results.ts:594-635`). Probe: mutating `provenance.bundleHash` without resealing throws `Invalid sealed run result: provenance fingerprint does not match`; mutating score totals throws an NAV/profit inconsistency ([R]).

## What is broken or missing for an AI agent

A tamperer who reseals after editing `scoringHash` is not detected because verification trusts the supplied fingerprint's policy value ([R]: old-policy reseal returned `scoringHash:'farmbench-scoring-v2-old'`). The gate has no V9-style recompute hook for scoring identity ([S]: `ValidityVerifiers` only V1/V3).

## How to fix it

Require the verifier input to include the expected current policy hash and compare it inside `verifySealedRunResultRecord`; add a production verifier that recomputes it from the engine constant ([S]).

## Evidence

Probe results: `sealed_valid` → runId; `sealed_provenanceTamper_throws` → fingerprint mismatch; `sealed_oldPolicy_validFingerprint` → accepted v2 hash ([R], `probe.json`).

## Design references

- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — policy hash covers both haircut tables.
- `lat.md/provenance-integrity.md#Manifest and result sealing` (25-31) — seal verify + seed hygiene.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `lat.md/validity.md#Independent verifiers` (43-47) — gates should recompute, not trust.
- `README.md`.
