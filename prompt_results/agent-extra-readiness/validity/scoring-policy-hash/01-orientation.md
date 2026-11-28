# Stage 01: Orientation — does the agent see policy hash/version/haircuts?

Audit lens: scoring identity is bound into sealed result provenance and public artifacts must not disclose seeds. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`SCORING_POLICY_VERSION='farmbench-scoring-v3'` and `SCORING_POLICY_HASH=canonicalHash({version, forcedHaircuts, holdingHaircuts, outcomeBasis, qualityBasis})` are in `src/farmbench/engine/scoring.ts:829-849`; `FORCED_LIQUIDATION_HAIRCUTS` has 19 buckets (`:778-804`). Source read confirms both haircut tables and the version are bound into the 64-hex digest ([S]); probe confirms a stable value `41502674…` and 19 forced buckets ([R], `probe.json`).

## What is broken or missing for an AI agent

The digest is a module constant with no tool/observation surface: `buildObservation` and `input-schema-fallbacks.ts` expose no scoring policy field ([S]). An agent cannot read the effective policy hash through a tool call; it can only read source or a manifest's `scoringHash`. The hash is also not compared to the live constant by any verifier (see stage 5).

## How to fix it

Add `get_scoring_policy` as a read-only tool and a `scoringPolicy` block in `buildObservation` (version, hash, haircut table ids); have the publish gate compare manifest `scoringHash` against the live constant ([S]).

## Evidence

Source read of `scoring.ts:839-849` ([S]); `probe.json.scoringPolicy` shows hash/version/bucket count ([R]).

## Design references

- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — policy hash covers both haircut tables.
- `lat.md/provenance-integrity.md#Manifest and result sealing` (25-31) — seal verify + seed hygiene.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `lat.md/validity.md#Independent verifiers` (43-47) — gates should recompute, not trust.
- `README.md`.
