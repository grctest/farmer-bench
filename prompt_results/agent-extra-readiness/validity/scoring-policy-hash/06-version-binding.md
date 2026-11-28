# Stage 06: Version binding — a version change without a runtime knob

Audit lens: scoring identity is bound into sealed result provenance and public artifacts must not disclose seeds. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`SCORING_POLICY_VERSION` is a literal inside the hashed object, so bumping the version changes `SCORING_POLICY_HASH` deterministically without any runtime haircut knob ([S]). `lat.md/provenance-integrity.md#Canonical hashing` documents exactly this invalidation behavior ([S]).

## What is broken or missing for an AI agent

Because no verifier compares the stored hash to the live hash (stage 5), a version bump invalidates future seals but does not invalidate already-published artifacts or force a rerun at publication time ([S]). The errata/rerun gate `evaluateRuleChangeRerun` (`scripts/release.ts:63-91`) is separate from the scoring-hash check and is not triggered by `SCORING_POLICY_HASH` drift ([S]).

## How to fix it

Feed `SCORING_POLICY_VERSION`/`SCORING_POLICY_HASH` into the rule-change rerun evidence and make publication fail closed when a sealed record's scoring identity is stale ([S]).

## Evidence

Source-verified composition and errata separation ([S]); runtime hash stability confirmed ([R]).

## Design references

- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — policy hash covers both haircut tables.
- `lat.md/provenance-integrity.md#Manifest and result sealing` (25-31) — seal verify + seed hygiene.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `lat.md/validity.md#Independent verifiers` (43-47) — gates should recompute, not trust.
- `README.md`.
