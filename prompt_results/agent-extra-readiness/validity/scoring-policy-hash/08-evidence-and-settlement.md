# Stage 08: Evidence and settlement — is the hash cosmetic?

Audit lens: scoring identity is bound into sealed result provenance and public artifacts must not disclose seeds. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

Observable effects: sealed fingerprint tampering is rejected ([R]); private-key fields in a public artifact are rejected ([R]); the policy hash is stable across imports and covers both haircuts ([S]/[R]). These are real checks on the result-sealing path.

## What is broken or missing for an AI agent

For a *publication* decision, the scoring identity is not re-checked against the live policy ([R]: old-policy reseal accepted), a benign-key seed leak is not rejected by the publication writes ([R]), and `dist/release.json` records no scoring-identity or disclosure evidence ([A]/[S]). The hash is therefore partially cosmetic at the release seam.

## How to fix it

Persist `scoringHash`, `SCORING_POLICY_VERSION`, verifier verdict and disclosure scan result in the publication gate result and in `dist/release.json`; make all three blocking ([S]).

## Evidence

Probe + artifact/caller evidence as cited above ([R]/[A]/[S]).

## Design references

- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — policy hash covers both haircut tables.
- `lat.md/provenance-integrity.md#Manifest and result sealing` (25-31) — seal verify + seed hygiene.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `lat.md/validity.md#Independent verifiers` (43-47) — gates should recompute, not trust.
- `README.md`.
