# Stage 07: Seed-disclosure probe — public artifacts and real seeds

Audit lens: scoring identity is bound into sealed result provenance and public artifacts must not disclose seeds. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`assertPublicArtifactDisclosesNoSeed` (`results.ts:669-685`) strips private keys (`seed`, `rawSeed`, `apiKey`, …) and rejects their presence even when no seed list is supplied ([S]). Probe: `{seed:'abc'}` throws 'public artifact contains private artifact fields' ([R]). `disclosure.ts#assertSeedDisclosure:38-60` verifies a commitment and scans artifacts with the real seed list ([S]/[R]).

## What is broken or missing for an AI agent

The publication write paths still call `assertPublicArtifactDisclosesNoSeed` with the default empty seed list: `season/reports.ts:296` and `runner/results.ts#writeLeaderboard` ([S]: caller grep). A seed placed under a benign key such as `note` is not detected by either write ([R]: default-list probe returned 'no throw'). `assertSeedDisclosure` and `promptParityGate` have no production caller ([S]).

## How to fix it

Read the committed seed set from the season manifest and pass it into both publication writes; invoke `assertSeedDisclosure` in `publish-gate.ts` when a season seed/commitment is supplied ([S]).

## Evidence

Probe: default seeds → no throw for `{note:'seed s3cr3t-seed-42'}`; explicit seed list → throws; private-key object → throws ([R], `probe.json`).

## Design references

- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — policy hash covers both haircut tables.
- `lat.md/provenance-integrity.md#Manifest and result sealing` (25-31) — seal verify + seed hygiene.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `lat.md/validity.md#Independent verifiers` (43-47) — gates should recompute, not trust.
- `README.md`.
