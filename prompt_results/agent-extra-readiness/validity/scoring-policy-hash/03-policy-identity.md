# Stage 03: Policy identity — binding is already correct; probe is verification, not editing

Audit lens: scoring identity is bound into sealed result provenance and public artifacts must not disclose seeds. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

The suspected seam ('hash already includes both haircut tables, so editing a constant is not the test') is confirmed as intended: `SCORING_POLICY_HASH` includes `forcedHaircuts`, `holdingHaircuts`, `outcomeBasis` and `qualityBasis` plus the version ([S], `scoring.ts:839-849`). No constant was edited in this audit, per prompt instruction.

## What is broken or missing for an AI agent

Binding correctness does not imply verification: no production gate compares a sealed record's `scoringHash` to the live `SCORING_POLICY_HASH`, so a result sealed under an older policy can still verify (stage 5) ([S]/[R]).

## How to fix it

Add `assertCurrentScoringPolicy(record, SCORING_POLICY_HASH)` to `publish-gate.ts#evaluatePublicationGate` and to `validity-gates.ts#runCollection`, failing closed on mismatch ([S]).

## Evidence

Source-verified hash composition ([S]); probe shows stable hash and that recomputing from private constants is impossible externally (they are module-private) ([R]).

## Design references

- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — policy hash covers both haircut tables.
- `lat.md/provenance-integrity.md#Manifest and result sealing` (25-31) — seal verify + seed hygiene.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `lat.md/validity.md#Independent verifiers` (43-47) — gates should recompute, not trust.
- `README.md`.
